import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineKinematics,
  AutoMovieEngineMath,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBalance,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanHandFrame,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { strict as assert } from "node:assert";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * Verify the grounded brace at its set key and during the hold.
 *
 * Scenarios:
 * 1. At 0.8 s the rear foot lands and broadens the support polygon.
 * 2. After landing, the centre of mass stays over the widened support.
 * 3. A single pad cannot supply two palm bearings.
 *
 */
export async function test_motions_authoring_base_brace(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "prepare", length: 0.8, fixed: true, event: false },
      { name: "hold", length: 0.7, fixed: true, event: false },
    ],
  });
  const base = AutoMovieMotionHumanBase.brace(context, {
    phases,
    time: "hold",
  });
  const motion = AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base,
    parts: [],
  });
  assert.equal(motion.events.find(({ name }) => name === "set")?.time, 0.8);
  assert.ok(motion.contacts.some(({ kind, start, end }) =>
    kind === "plant" && nclose(start * motion.end, 0.8) && end === 1,
  ));

  const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
  const support = AutoMovieMotionHumanBalance.prepareSupport(context);
  const centre = AutoMovieMotionHumanBalance.prepareCentre(context);
  const hull = AutoMovieEngineMath.prepareConvexHull2D();
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const initial: number = width(support({ posture: entry }).points);
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  const sternum = body.surfaces.regions.sternum;
  const point = AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
    sternum,
  );
  const palms = (["left", "right"] as const).map((side) =>
    AutoMovieMotionHumanHandFrame.prepareOfPose(body, side, "palm", "flat"),
  );
  const advance: number = 0.55 * (body.measure.upperArm + body.measure.forearm);
  // The isolated evaluator uses a half-open interval for its tracks.
  for (const t of [0.8, 1.15, motion.end - 1e-6]) {
    const posture: IAutoMovieMotionHumanPosture = read(t, [], undefined, entry);
    const points: readonly IAutoMovieVector3[] = support({ posture }).points;
    assert.ok(posture.root.y < entry.root.y, `pelvis lowers at ${t} s`);
    assert.ok(width(points) > initial);
    assert.ok(
      AutoMovieEngineMath.preparePointInHull(hull(points))(
        centre({ posture }).centre,
      ),
    );
    const pose = display(posture);
    const chest = point(
      body.poseResolution.resolveMap(pose)[AutoMovieEngineBoneIndex[sternum.bone]]!,
    );
    for (const palm of palms)
      assert.ok(nclose(palm(pose).point.z - chest.z, advance, AutoMovieEngineFilmTolerance.SITE));
  }

  const refusal = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanBase.brace(context, {
      phases,
      time: "hold",
      palms: {
        left: { prop: "wall", site: "pad" },
        right: { prop: "wall", site: "pad" },
      },
    }),
  );
  assert.equal(refusal?.kind, "parameter");
  assert.equal(refusal?.axis, "palms");

  function width(points: readonly IAutoMovieVector3[]): number {
    const across: number[] = points.map(({ x }) => x);
    return Math.max(...across) - Math.min(...across);
  }
}
