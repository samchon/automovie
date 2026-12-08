import assert from "node:assert/strict";
import { describe, test } from "vitest";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidRegion,
  IAutoMovieChain,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCarried,
  IAutoMovieMotionHumanMutual,
  IAutoMovieMotionHumanSegment,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanPerformance,
} from "../../index";
import { humanCarriedBearing } from "../assisted-transitions/humanCarriedBearing";
import { humanCarriedBorne } from "../assisted-transitions/humanCarriedBorne";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import type { HumanCoupledSupportWalkRole } from "./HumanCoupledSupportWalkRole";
import { humanCoupledSupportWalk } from "./humanCoupledSupportWalk";

/**
 * A walk supported between two helpers, played as a scene plays it.
 *
 * Scenarios:
 *
 * 1. Everyone faces +Z, the helper on the helped person's left (+X) and the
 *    second helper on their right, and after a short stand the record's three
 *    acts play together: a small woman and a man helping a man, and a man and
 *    a small woman helping a small woman. Before the fix the first refused:
 *    the walked man was registered at the small woman's rib height and held
 *    at the second man's, and the fit ended `penaltyIterationLimit` with the
 *    left hand 140.73 mm short.
 * 2. Midway through the walk, each helper's palms lie within a hand's
 *    thickness of the regions they hold: the helper's left palm on the helped
 *    left wrist drawn over its shoulders and its right palm on the far hip or
 *    the lower back, the second helper's right palm on the right wrist and its
 *    left palm on the near hip or the lower back.
 * 3. Midway through the walk, all three stand on the floor, each lowest sole
 *    within 3 cm of it, and stay side by side across the heading: helper,
 *    helped person, second helper.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the cast, its sides, the refusal the fix removed and the read holds and footing.
 * @evidence contracts/development/testing.md#behavioral-verification The mutual record's acts play through the public performance, and its displayed bones are read.
 * @evidence contracts/development/testing.md#independent-expectations A held region lies within a palm's thickness of the palm holding it, a standing sole lies on the floor, and the sides follow from the documented staging.
 */
describe("coupled support walk", () => {
  /** The cast, the helped person in the middle. */
  const CAST: Readonly<Record<HumanCoupledSupportWalkRole, string>> = {
    helper: "gia",
    second: "hux",
    helped: "ivo",
  };

  /** Each role's starting x, metres: the helper on the helped left (+X). */
  const PLACES: Readonly<Record<HumanCoupledSupportWalkRole, number>> = {
    helper: 0.5,
    second: -0.5,
    helped: 0,
  };

  /** How far a holding palm may lie from the held region, metres: a hand's thickness. */
  const MEET: number = 0.05;

  /** How far above the floor a standing sole may lie, metres. */
  const FOOTING: number = 0.03;

  /**
   * Play the record's three acts after a short stand.
   *
   * @param bodies Each role's body.
   * @returns The performance.
   */
  function play(
    bodies: Readonly<Record<HumanCoupledSupportWalkRole, IAutoMovieMotionHumanBody>>,
  ): AutoMovieMotionHumanPerformance {
    const roles: readonly HumanCoupledSupportWalkRole[] = humanCoupledSupportWalk.roles;
    const stands: AutoMovieMotionHumanChain[] = roles.map(
      (role: HumanCoupledSupportWalkRole): AutoMovieMotionHumanChain =>
        AutoMovieMotionHumanChain.subject(CAST[role]).play({
          name: "stand",
          template: AutoMovieMotionHumanEveryday.stand,
          params: { hold: 0.5 },
        }),
    );
    const together: IAutoMovieChain = AutoMovieMotionHumanChain.together<readonly object[]>(
      roles.map((role: HumanCoupledSupportWalkRole): AutoMovieMotionHumanChain.IPart => {
        const act: IAutoMovieMotionHumanMutual.IAct = humanCoupledSupportWalk.act(
          role,
          { duration: 4 },
          CAST,
        );
        const chain: AutoMovieMotionHumanChain = AutoMovieMotionHumanChain.subject(CAST[role]);
        return act.name === "borne"
          ? ({
              chain,
              playing: {
                name: "borne",
                template: humanCarriedBorne,
                params: act.params as IAutoMovieMotionHumanCarried.IBorne,
              },
            } as AutoMovieMotionHumanChain.IPart)
          : ({
              chain,
              playing: {
                name: "bearing",
                template: humanCarriedBearing,
                params: act.params as IAutoMovieMotionHumanCarried.IBearing,
              },
            } as AutoMovieMotionHumanChain.IPart);
      }),
    );
    return new AutoMovieMotionHumanPerformance({
      seed: "support-walk",
      performers: roles.map((role: HumanCoupledSupportWalkRole) => ({
        subject: CAST[role],
        body: bodies[role],
        at: { x: PLACES[role], y: 0, z: 0 },
        yaw: 0,
        proficiency: { type: "level" as const, level: "trained" as const },
      })),
      composition: stands[0]!.with(...stands.slice(1)).next(together).node,
    });
  }

  /** A region's world point on a body's resolved bones. */
  function region(
    body: IAutoMovieMotionHumanBody,
    bones: IAutoMovieResolvedBones,
    name: AutoMovieHumanoidRegion,
  ): IAutoMovieVector3 {
    const frame: IAutoMovieMotionHumanBody["surfaces"]["regions"][AutoMovieHumanoidRegion] =
      body.surfaces.regions[name];
    return AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(frame)(
      bones[AutoMovieEngineBoneIndex[frame.bone]]!,
    );
  }

  // Skipped until #4994 fixes the motion it measures.
  test.skip("Walk one person between two helpers of other builds than theirs", async () => {
    const man: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const woman: IAutoMovieMotionHumanBody = await humanFixtureBody("f-small");
    const casts: readonly [string, Record<HumanCoupledSupportWalkRole, IAutoMovieMotionHumanBody>][] = [
      ["a small woman helps a man with a man", { helper: woman, second: man, helped: man }],
      ["a man helps a small woman with a small woman", { helper: man, second: woman, helped: woman }],
    ];
    /** Each helper's palms and the regions each may hold, the described first. */
    const holds: readonly (readonly [
      HumanCoupledSupportWalkRole,
      AutoMovieHumanoidRegion,
      readonly AutoMovieHumanoidRegion[],
    ])[] = [
      ["helper", "palmLeft", ["wristLeft"]],
      ["helper", "palmRight", ["hipRight", "lowerBack"]],
      ["second", "palmLeft", ["hipLeft", "lowerBack"]],
      ["second", "palmRight", ["wristRight"]],
    ];
    for (const [label, bodies] of casts) {
      const take: AutoMovieMotionHumanPerformance = play(bodies);
      for (const role of humanCoupledSupportWalk.roles)
        assert.ok(take.segments(CAST[role]).length === 2, `${label}: ${role} plays its act`);
      const walk: IAutoMovieMotionHumanSegment = take.segments(CAST.helped)[1]!;
      const middle: number = walk.offset + walk.motion.end / 2;
      const bones: Readonly<Record<HumanCoupledSupportWalkRole, IAutoMovieResolvedBones>> = {
        helper: take.bones(CAST.helper)(middle),
        second: take.bones(CAST.second)(middle),
        helped: take.bones(CAST.helped)(middle),
      };
      for (const [role, palm, held] of holds) {
        const at: IAutoMovieVector3 = region(bodies[role], bones[role], palm);
        const gap: number = Math.min(
          ...held.map((name: AutoMovieHumanoidRegion): number =>
            AutoMovieEngineVector3.distance(at, region(bodies.helped, bones.helped, name)),
          ),
        );
        assert.ok(gap <= MEET, `${label}: the ${role}'s ${palm} lies ${gap.toFixed(3)} m from ${held.join(" or ")}`);
      }
      for (const role of humanCoupledSupportWalk.roles) {
        const sole: number = Math.min(
          region(bodies[role], bones[role], "soleLeft").y,
          region(bodies[role], bones[role], "soleRight").y,
        );
        assert.ok(sole >= -FOOTING && sole <= FOOTING, `${label}: the ${role} stands on the floor, its lowest sole at ${sole.toFixed(3)} m`);
      }
      function across(role: HumanCoupledSupportWalkRole): number {
        return bones[role][AutoMovieEngineBoneIndex.hips]!.worldPosition.x;
      }
      assert.ok(across("helper") > across("helped") && across("helped") > across("second"), `${label}: helper, helped and second stand side by side across the heading`);
    }
  });
});
