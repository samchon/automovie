import assert from "node:assert/strict";
import { describe, test } from "vitest";
import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreKinematics,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanoidRegion,
  IAutoMovieChain,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCoupled,
  IAutoMovieMotionHumanMutual,
  IAutoMovieMotionHumanSegment,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanSocial,
} from "../../index";
import { prepareEncodeHumanArm } from "../arm-placement/prepareEncodeHumanArm";
import { prepareHumanArmAnglesAngles } from "../arm-placement/prepareHumanArmAnglesAngles";
import { prepareHumanArmSetup } from "../arm-trajectory/kinematics/prepareHumanArmSetup";
import { HUMAN_ARM_COORDINATE_RATES } from "../arm-trajectory/timing/HUMAN_ARM_COORDINATE_RATES";
import { HUMAN_ARM_COORDINATE_ACCELERATIONS } from "../arm-trajectory/timing/HUMAN_ARM_COORDINATE_ACCELERATIONS";
import { stepLocomoteGroundChecks } from "../test/motions/authoring/stepLocomoteGroundChecks";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { prepareHumanArmObstacles } from "../arm-clearance/HumanArmClearance";
import { prepareHumanArmOvershoot } from "../arm-trajectory/kinematics/prepareHumanArmOvershoot";
import { motionActionContext } from "../test/motions/motionActionContext";
import { maximumSupportHeightExcess } from "../test/motions/maximumSupportHeightExcess";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { measureSupportRoute } from "./measureSupportRoute";
import type { HumanCoupledSupportWalkRole } from "./HumanCoupledSupportWalkRole";
import { humanCoupledSupportWalk } from "./humanCoupledSupportWalk";

/**
 * A walk supported between two helpers, played as a scene plays it.
 *
 * Scenarios:
 *
 * 1. Everyone faces +Z, the helper on the helped person's left (+X) and the
 *    second helper on their right, and after a short stand the record's three
 *    acts play together in the record's order, the helped person first: a
 *    small woman and a man helping a man, and a man and a small woman helping
 *    a small woman. Before the fix the first refused: the walked man was
 *    registered at the small woman's rib height and held at the second man's,
 *    and the fit ended `penaltyIterationLimit` with the left hand 140.73 mm
 *    short.
 * 2. Midway through the walk, each helper's palms lie within a hand's
 *    thickness of the regions they hold: the helper's left palm on the helped
 *    left wrist drawn over its shoulders and its right palm on the helped
 *    back's left side (`kidneyLeft`), the second helper's right palm on the
 *    right wrist and its left palm on the back's right side (`kidneyRight`).
 *    Before the fix each near palm reached for the far hip, which the second
 *    helper's arm, 601 mm long, could not reach 703 mm away.
 * 3. Midway through the walk, all three stand on the floor, each lowest sole
 *    within 3 cm of it, and stay side by side across the heading: helper,
 *    helped person, second helper.
 * 4. A walk of no seconds refuses on `duration`, as a walk of a positive
 *    length is admitted by the scenarios above.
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
    order?: readonly HumanCoupledSupportWalkRole[],
    mismatch: boolean = false,
    yaw: number = 0,
  ): AutoMovieMotionHumanPerformance {
    const record: IAutoMovieMotionHumanMutual<
      IAutoMovieMotionHumanCoupled.ISupportWalk,
      HumanCoupledSupportWalkRole
    > = humanCoupledSupportWalk();
    const roles: readonly HumanCoupledSupportWalkRole[] = order ?? record.roles;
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
        const act: IAutoMovieMotionHumanMutual.IAct = record.act(
          role,
          { duration: 4 },
          CAST,
        );
        const chain: AutoMovieMotionHumanChain = AutoMovieMotionHumanChain.subject(CAST[role]);
        return act.name === "supportedWalk"
          ? ({
              chain,
              playing: {
                name: "supportedWalk",
                template: AutoMovieMotionHumanSocial.supportedWalk,
                params: act.params as IAutoMovieMotionHumanCoupled.ISupportedWalk,
              },
            } as AutoMovieMotionHumanChain.IPart)
          : ({
              chain,
              playing: {
                name: "supportingWalk",
                template: AutoMovieMotionHumanSocial.supportingWalk,
                params: {
                  ...act.params as IAutoMovieMotionHumanCoupled.ISupportingWalk,
                  ...(mismatch && role === "helper" ? { side: "right" as const } : {}),
                },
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
        yaw: role === "second" ? yaw : 0,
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
    return AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(frame)(
      bones[AutoMovieCoreBoneIndex[frame.bone]]!,
    );
  }

  test("Walk one person between two helpers of other builds than theirs", { timeout: 600_000 }, async () => {
    const man: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const woman: IAutoMovieMotionHumanBody = await humanFixtureBody("f-small");
    const casts: readonly [string, Record<HumanCoupledSupportWalkRole, IAutoMovieMotionHumanBody>][] = [
      ["a small woman helps a man with a man", { helper: woman, second: man, helped: man }],
      ["a man helps a small woman with a small woman", { helper: man, second: woman, helped: woman }],
    ];
    /** Each helper's palms and the helped person's region each holds. */
    const holds: readonly (readonly [
      HumanCoupledSupportWalkRole,
      AutoMovieHumanoidRegion,
      AutoMovieHumanoidRegion,
    ])[] = [
      ["helper", "palmLeft", "wristLeft"],
      ["helper", "palmRight", "kidneyLeft"],
      ["second", "palmLeft", "kidneyRight"],
      ["second", "palmRight", "wristRight"],
    ];
    const angled = play(casts[0]![1], undefined, false, 5);
    assert.ok(angled.errors.some((error) => error.kind === "participant" && error.axis === "roles"));
    const invalid = play(casts[0]![1], undefined, true);
    assert.ok(invalid.errors.some((error) => error.kind === "participant" && error.axis === "roles"));
    for (const [label, bodies] of casts) {
      const take: AutoMovieMotionHumanPerformance = play(bodies);
      assert.deepEqual(take.errors, [], label);
      for (const role of humanCoupledSupportWalk().roles)
        assert.ok(take.segments(CAST[role]).length === 2, `${label}: ${role} plays its act`);
      const walk: IAutoMovieMotionHumanSegment = take.segments(CAST.helped)[1]!;
      const arrival = walk.motion.events.find(({ name }) => name === "walk");
      assert.ok(arrival);
      const first: number = walk.offset + arrival.time;
      const last: number = walk.offset + walk.motion.end;
      for (const role of humanCoupledSupportWalk().roles)
        checkHeight(take.segments(CAST[role])[1]!, arrival.time);
      for (const role of ["helper", "second"] as const) {
        const read = take.bones(CAST[role]);
        const before = read(first - 1e-7);
        const after = read(first);
        for (const side of ["left", "right"] as const) {
          for (const joint of ["LowerArm", "Hand"] as const) {
            const bone = AutoMovieCoreBoneIndex[`${side}${joint}`];
            const jump = AutoMovieCoreVector3.distance(
              before[bone]!.worldPosition,
              after[bone]!.worldPosition,
            );
            assert.ok(jump <= 1e-6, `${label}: ${role} ${side}${joint} jumps ${jump} m into the hold`);
          }
        }
      }
      // Changing who enters first cannot change the negotiated clock or
      // which prepared pose is read on a backward seek.
      for (const order of [["second", "helper", "helped"], ["helper", "helped", "second"]] as const) {
        const other = play(bodies, order);
        assert.deepEqual(other.errors, []);
        for (const role of order) {
          const subject = CAST[role];
          assert.deepEqual(other.segments(subject)[1]!.motion.events, take.segments(subject)[1]!.motion.events);
          for (const time of [last, first, (first + last) / 2, first])
            assert.deepEqual(other.pose(subject)(time), take.pose(subject)(time));
        }
      }
      for (const role of humanCoupledSupportWalk().roles) {
        const segment = take.segments(CAST[role])[1]!;
        const read = take.bones(CAST[role]);
        stepLocomoteGroundChecks.assertPlantedFeet(bodies[role], segment.motion,
          (time) => read(segment.offset + time), () => 0);
      }
      // Differences of the displayed coordinates are interval averages.
      // Include the transition to the moving hold on this independent clock.
      for (const [role, palm] of holds) {
        const side = palm.endsWith("Left") ? "left" : "right";
        const encode = prepareEncodeHumanArm(prepareHumanArmSetup(bodies[role], side));
        const angles = prepareHumanArmAnglesAngles(side);
        const pose = take.pose(CAST[role]);
        const count = Math.ceil((last - walk.offset) * 240);
        const step = (last - walk.offset) / count;
        let previous: readonly number[] | undefined;
        let earlier: readonly number[] | undefined;
        for (let i = 0; i <= count; ++i) {
          const time = i === count ? last : walk.offset + i * step;
          const current = encode(angles(pose(time)));
          for (const [k, value] of current.entries()) {
            if (previous)
              assert.ok(Math.abs(value - previous[k]!) <= step * HUMAN_ARM_COORDINATE_RATES[k]!,
                `${label} ${role} ${side} coordinate ${k} too fast at ${time}`);
            if (previous && earlier)
              assert.ok(Math.abs(value - 2 * previous[k]! + earlier[k]!) <= step ** 2 * HUMAN_ARM_COORDINATE_ACCELERATIONS[k]!,
                `${label} ${role} ${side} coordinate ${k} accelerates too fast at ${time}`);
          }
          earlier = previous;
          previous = current;
        }
      }
      const checks = holds.map(([role, palm, held]) => {
        const hand = bodies[role];
        const side = palm.endsWith("Left") ? "left" : "right";
        const grip = held === "wristLeft" ? hand.surfaces.sockets.gripLeft
          : held === "wristRight" ? hand.surfaces.sockets.gripRight
          : hand.surfaces.regions[palm];
        const resolve = AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(grip);
        const obstacles = prepareHumanArmObstacles(hand, []);
        const room = prepareHumanArmOvershoot(hand, side);
        return (time: number, helped: IAutoMovieResolvedBones): void => {
          const bones = take.bones(CAST[role])(time);
          const elbow = bones[AutoMovieCoreBoneIndex[`${side}LowerArm`]]!.worldPosition;
          const wrist = bones[AutoMovieCoreBoneIndex[`${side}Hand`]]!.worldPosition;
          const point = resolve(bones[AutoMovieCoreBoneIndex[grip.bone]]!);
          const gap = AutoMovieCoreVector3.distance(point, region(bodies.helped, helped, held));
          assert.ok(gap <= AutoMovieCoreFilmTolerance.REFINEMENT,
            `${label}: ${role} misses ${held} by ${gap} m at ${time} s`);
          assert.equal(room(obstacles(bones), undefined, elbow)(elbow, wrist), 0,
            `${label}: ${role}'s ${side} forearm penetrates its body at ${time} s`);
        };
      });
      // Probe the displayed hold on a separate clock, including both exact
      // boundaries. Subtracting the duration from last can land before first.
      for (let i: number = 257; i >= 0; --i) {
        const time: number = i === 257 ? last : first + (last - first) * i / 257;
        const helped = take.bones(CAST.helped)(time);
        for (const check of checks) check(time, helped);
      }
      for (const role of ["helper", "second"] as const) {
        const helper: IAutoMovieMotionHumanSegment = take.segments(CAST[role])[1]!;
        const start = helper.motion.events.find(({ name }) => name === "walk");
        assert.ok(start);
        assert.ok(Math.abs(helper.offset + start.time - first) <= 1e-12, `${label}: ${role} starts together`);
        assert.ok(Math.abs(helper.offset + helper.motion.end - last) <= 1e-12, `${label}: ${role} finishes together`);
      }
      // Seek backwards across the join after reading a moving hand.
      for (const time of [first, (first + last) / 2, last, (first + 3 * last) / 4, first]) {
        const helped = take.bones(CAST.helped)(time);
        for (const [role, palm, held] of holds) {
          const helper = take.bones(CAST[role])(time);
          const hand = bodies[role];
          const grip = held === "wristLeft" ? hand.surfaces.sockets.gripLeft
            : held === "wristRight" ? hand.surfaces.sockets.gripRight
            : hand.surfaces.regions[palm];
          const point = AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(grip)(
            helper[AutoMovieCoreBoneIndex[grip.bone]]!,
          );
          const gap = AutoMovieCoreVector3.distance(point, region(bodies.helped, helped, held));
          assert.ok(gap <= (time === first || time === last ? 1e-6 : MEET),
            `${label}: ${role} misses ${held} by ${gap} m at ${time} s`);
        }
      }
      const middle: number = walk.offset + walk.motion.end / 2;
      const bones: Readonly<Record<HumanCoupledSupportWalkRole, IAutoMovieResolvedBones>> = {
        helper: take.bones(CAST.helper)(middle),
        second: take.bones(CAST.second)(middle),
        helped: take.bones(CAST.helped)(middle),
      };
      for (const [role, palm, held] of holds) {
        const gap: number = AutoMovieCoreVector3.distance(
          region(bodies[role], bones[role], palm),
          region(bodies.helped, bones.helped, held),
        );
        assert.ok(gap <= MEET, `${label}: the ${role}'s ${palm} lies ${gap.toFixed(3)} m from ${held}`);
      }
      for (const role of humanCoupledSupportWalk().roles) {
        const sole: number = Math.min(
          region(bodies[role], bones[role], "soleLeft").y,
          region(bodies[role], bones[role], "soleRight").y,
        );
        assert.ok(sole >= -FOOTING && sole <= FOOTING, `${label}: the ${role} stands on the floor, its lowest sole at ${sole.toFixed(3)} m`);
      }
      function across(role: HumanCoupledSupportWalkRole): number {
        return bones[role][AutoMovieCoreBoneIndex.hips]!.worldPosition.x;
      }
      assert.ok(across("helper") > across("helped") && across("helped") > across("second"), `${label}: helper, helped and second stand side by side across the heading`);
    }
  });

  function checkHeight(segment: IAutoMovieMotionHumanSegment, arrival: number): void {
    // Compare the actual prepared track with this actor's own reach limit
    // on the nominal clock. Reconstruct the latter without settlement caches.
    const { handover: _handover, timing: _timing, ...entry } = segment.context;
    const context = { ...entry, params: segment.params as IAutoMovieMotionHumanCoupled.ISupportWalk };
    const route = measureSupportRoute(context);
    assert.ok(route.success);
    const plan = route.value.walk;
    assert.ok(plan.success);
    const clock = AutoMovieMotionHumanPhases.sequenceResult(context, {
      phases: [
        { name: "drape", length: arrival, fixed: true },
        { name: "walk", length: plan.value.end, fixed: true },
      ],
    });
    assert.ok(clock.success);
    const solo = route.value.place({ phases: clock.value, start: "walk", end: "end" });
    assert.ok(solo.success);
    const shown = segment.motion.tracks.filter((track) => track.type === "root").at(-1)!.position;
    const limit = solo.value.tracks.filter((track) => track.type === "root").at(-1)!.position;
    const excess = maximumSupportHeightExcess(shown, limit);
    assert.ok(excess <= 1e-12, `${segment.context.subject} exceeds its pelvis limit by ${excess} m`);
  }

  test("refuses a supported walk of no seconds", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const result = AutoMovieMotionHumanSocial.supportingWalk(
      motionActionContext<IAutoMovieMotionHumanCoupled.ISupportingWalk>(body, {
        duration: 0,
        of: CAST.helped,
        beside: CAST.second,
        side: "left",
      }),
    );
    assert.ok(!result.success && result.value === null);
    assert.equal(result.errors[0]?.kind, "parameter");
    assert.equal(result.errors[0]?.axis, "duration", "a walk of 0 s refuses on its duration");
  });
});
