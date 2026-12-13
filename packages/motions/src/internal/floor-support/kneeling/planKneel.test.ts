import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanKneel,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieMotionHumanPosture } from "../../../posture/AutoMovieMotionHumanPosture";
import { preparePose } from "../../collider-audit/auto-movie-motion-human-audit-tangle/preparePose";
import { prepareStandPosture } from "../../locomotion/prepareStandPosture";
import { requireMotionValue } from "../../test/motions/requireMotionValue";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import { placeHumanActionResult } from "../../action-preparation/placeHumanActionResult";
import { planKneel } from "./planKneel";

describe("planKneel", () => {
  for (const knee of ["left", "right"] as const)
    test(`releases the thigh into standing after entering with raised hands, ${knee} knee`, async (): Promise<void> => {
      const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
      const standing: IAutoMovieMotionHumanPosture =
        prepareStandPosture(body)({ x: 0, y: 0, z: 0 }, 0);
      const posture: IAutoMovieMotionHumanPosture = {
        ...standing,
        joints: {
          ...standing.joints,
          leftUpperArm: [70, 0, 0],
          rightUpperArm: [70, 0, 0],
        },
      };
      const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanKneel.IParams> =
        motionActionContext<IAutoMovieMotionHumanKneel.IParams>(
          body, { kind: "one", knee, hold: 0.5, rise: true }, { posture },
        );
      const plan: IAutoMovieMotionHumanActionPlan = requireMotionValue(planKneel(context));
      const display: ReturnType<typeof AutoMovieMotionHumanPosture.prepareDisplay> =
        AutoMovieMotionHumanPosture.prepareDisplay(body);
      const hand: number = AutoMovieEngineBoneIndex[knee === "right" ? "leftHand" : "rightHand"];
      function height(time: number): number {
        const bones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(display(plan.posture(time)));
        return bones[hand]!.worldPosition.y - bones[AutoMovieEngineBoneIndex.hips]!.worldPosition.y;
      }
      assert.ok(height(0) > 0);
      assert.ok(height(plan.end) < 0, "the returning hand should hang below the hip");
      assert.ok(Math.abs(height(plan.end) - height(plan.end - 0.001)) <= AutoMovieEngineFilmTolerance.REFINEMENT);
    });

  for (const name of ["m-average", "f-small"] as const)
    for (const knee of ["left", "right"] as const)
      test(`returns to a staggered stance without a terminal joint step, ${name} ${knee}`, async (): Promise<void> => {
        const body: IAutoMovieMotionHumanBody = await humanFixtureBody(name);
        const standing: IAutoMovieMotionHumanPosture =
          prepareStandPosture(body)({ x: 0, y: 0, z: 0 }, 0);
        // A bent stance leaves room for one foot to stand 15 cm ahead.
        const leg: IAutoMovieHumanLimbGoal = standing.limbs[`${knee}Leg`]!;
        const posture: IAutoMovieMotionHumanPosture = {
          ...standing,
          root: { ...standing.root, y: standing.root.y - 0.02 },
          limbs: {
            ...standing.limbs,
            [`${knee}Leg`]: {
              ...leg,
              point: { ...leg.point, z: leg.point.z + 0.15 },
            },
          },
        };
        const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanKneel.IParams> =
          motionActionContext<IAutoMovieMotionHumanKneel.IParams>(
            body, { kind: "one", knee, hold: 1.2, rise: true }, { posture },
          );
        const plan: IAutoMovieMotionHumanActionPlan =
          requireMotionValue(planKneel(context, "free"));
        const display: ReturnType<typeof AutoMovieMotionHumanPosture.prepareDisplay> =
          AutoMovieMotionHumanPosture.prepareDisplay(body);
        function shown(t: number): IAutoMovieResolvedBones {
          return body.poseResolution.resolveMap(display(plan.posture(t)));
        }
        const end: IAutoMovieResolvedBones = shown(plan.end);
        // Both one-sided velocity samples used for a cut must already be
        // at rest to film resolution. Also inspect the last phase boundary.
        for (const dt of [0.002, 0.001, 1e-8, 5e-9]) {
          const before: IAutoMovieResolvedBones = shown(plan.end - dt);
          for (const bone of ["hips", "leftLowerLeg", "rightLowerLeg", "leftFoot", "rightFoot"] as const) {
            const index: number = AutoMovieEngineBoneIndex[bone];
            const shift: number = AutoMovieEngineVector3.distance(
              before[index]!.worldPosition, end[index]!.worldPosition,
            );
            assert.ok(shift <= AutoMovieEngineFilmTolerance.REFINEMENT,
              `${bone} moved ${shift} m in the final ${dt} s`);
          }
        }
      });

  for (const name of ["m-average", "m-tall"] as const)
    test(`the opening hand clears the raised thigh during a half kneel, ${name}`, async () => {
      const body: IAutoMovieMotionHumanBody = await humanFixtureBody(name);
      const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanKneel.IParams> = motionActionContext<IAutoMovieMotionHumanKneel.IParams>(
        body,
        { kind: "one", hold: 0.5, rise: false },
      );
      const plan: IAutoMovieMotionHumanActionPlan = requireMotionValue(planKneel(context));
      const display: ReturnType<typeof AutoMovieMotionHumanPosture.prepareDisplay> =
        AutoMovieMotionHumanPosture.prepareDisplay(body);
      const overlap: ReturnType<typeof preparePose> = preparePose(body);
      const end: number = plan.events.find((event) => event.name === "kneeContact")!.time;
      // Include the half-frame offsets between 24 Hz samples and both contact boundaries.
      for (let i: number = 0; i <= Math.ceil(end * 48); ++i) {
        const t: number = Math.min(end, i / 48);
        const bones: IAutoMovieResolvedBones =
          body.poseResolution.resolveMap(display(plan.posture(t)));
        for (const { a, b, depth } of overlap(bones))
          assert.ok(depth <= AutoMovieEngineFilmTolerance.SELF, `${a} and ${b} overlap by ${depth} m at ${t} s`);
      }
    });

  async function seconds(params: IAutoMovieMotionHumanKneel.IParams): Promise<number> {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const context = motionActionContext(body, params, { seed: "plan-kneel" });
    return requireMotionValue(placeHumanActionResult(planKneel(context, "free"), context)).end;
  }

  test("lengthens the action by exactly the added hold, the held key taking no manner scaling", async () => {
    for (const kind of ["one", "both", "sitBack"] as const) {
      const short: number = await seconds({ kind, hold: 0.5, rise: false });
      const long: number = await seconds({ kind, hold: 1.25, rise: false });
      assert.ok(Math.abs(long - short - 0.75) <= 1e-9, `${kind}: ${long - short}`);
    }
  });

  test("adds the rise after the hold only when asked to rise", async () => {
    const stay: number = await seconds({ kind: "one", hold: 0.5, rise: false });
    const rise: number = await seconds({ kind: "one", hold: 0.5, rise: true });
    assert.ok(rise > stay);
  });

  test("admits a zero hold and refuses a negative one on the hold axis", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    assert.ok((await seconds({ hold: 0, rise: false })) > 0);
    const denied = planKneel(motionActionContext(body, { hold: -0.01 }), "free");
    assert.ok(!denied.success && denied.value === null);
    const refusal = denied.errors[0];
    assert.equal(refusal?.kind, "parameter");
    assert.equal(refusal?.axis, "hold");
  });

  test("rests only a free hand on its thigh: a hand holding a prop keeps its arm (#4987)", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const params: IAutoMovieMotionHumanKneel.IParams = { kind: "both", hold: 0.5, rise: false };
    const context = motionActionContext(
      body,
      params,
      { seed: "plan-kneel", holds: { right: "cup" } },
    );
    const plan = requireMotionValue(planKneel(context));
    const knelt = plan.posture(plan.end).joints;
    const entered = context.entry.posture.joints;
    for (const bone of ["rightUpperArm", "rightLowerArm"] as const)
      assert.deepEqual(knelt[bone], entered[bone], `the holding ${bone} keeps its entry articulation`);
    // The kneel opens a free hand flat on its thigh and leaves a holding one
    // unwritten, with the custody that holds the prop.
    assert.equal(knelt.rightHand, undefined, "the holding hand is not opened onto the thigh");
    assert.ok(knelt.leftHand !== undefined, "the free hand opens onto its thigh");
    assert.notDeepEqual(knelt.leftUpperArm, entered.leftUpperArm, "the free left arm lowers its hand to the thigh");
  });
});
