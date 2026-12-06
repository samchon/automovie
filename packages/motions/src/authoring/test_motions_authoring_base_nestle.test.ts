import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineKinematics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { strict as assert } from "node:assert";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Pin a lying body's gap to a posed partner.
 *
 * Scenarios:
 * 1. The root slides in the support plane and keeps the entry joint angles.
 * 2. The same gap is displayed at closure and through the partner's later turn.
 * 3. A partner whose region is too high makes the horizontal slide infeasible.
 */
export async function test_motions_authoring_base_nestle(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  const entry: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: 0, z: 0.4 },
    yaw: 0,
    pitch: 0,
    roll: 90,
    joints: {},
    limbs: {},
  };
  const sternum = body.surfaces.regions.sternum;
  const posed = body.poseResolution.prepareBones([sternum.bone]);
  const readRegion = AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePointNormal(
    sternum,
  );
  const region = (posture: IAutoMovieMotionHumanPosture) =>
    readRegion(
      posed.map(display(posture))[AutoMovieEngineBoneIndex[sternum.bone]]!,
    );
  const options = (height: number): motionActionContext.IOptions => ({
    posture: entry,
    base: { kind: "lying" },
    supports: [{ part: "back", kind: "lie", support: { kind: "ground" } }],
    partners: [
      {
        subject: "partner",
        body,
        plan: { end: 3, events: [], contacts: [], posture: partner(height) },
      },
    ],
  });
  const context = motionActionContext(body, {}, options(0));
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "approach", length: 1, fixed: true, event: false },
      { name: "hold", length: 1, fixed: true, event: false },
    ],
  });
  const props = {
    phases,
    partner: "partner",
    region: "sternum",
    partnerRegion: "sternum",
    gap: 0.04,
    start: "approach",
    end: "hold",
  } as const;
  const motion = AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.nestle(context, props),
    parts: [],
  });
  const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
  const live = motion.inputs.map((input) =>
    AutoMovieMotionHumanFrame.prepareSample(context, input),
  );
  const readPartner = partner(0);
  const midway = read(0.5, [], undefined, entry);
  assert.ok(nclose(midway.root.y, entry.root.y, 1e-9));
  assert.ok(!nclose(midway.root.z, entry.root.z, 1e-3));
  for (const t of [1.75, 1, 1.25, 1.75]) {
    const theirs = region(readPartner(t));
    const target: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
      theirs.point,
      theirs.normal,
      props.gap,
    );
    const posture = read(
      t,
      live.map((frame) => frame(t)),
      undefined,
      entry,
    );
    assert.ok(
      vclose(region(posture).point, target, AutoMovieEngineFilmTolerance.SITE),
      `gap at ${t} s`,
    );
  }
  assert.equal(
    motion.contacts.find(({ support }) => support.kind === "person")?.start,
    0.5,
  );
  const refused = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanBase.nestle(
      motionActionContext(body, {}, options(0.25)),
      props,
    ),
  );
  assert.equal(refused?.kind, "reach");
  assert.equal(refused?.axis, "region");

  function partner(height: number): (t: number) => IAutoMovieMotionHumanPosture {
    return (t: number): IAutoMovieMotionHumanPosture => ({
      ...entry,
      root: { x: 0.2 * Math.max(0, t - 1), y: height, z: 0 },
      yaw: 180 + 12 * Math.max(0, t - 1),
    });
  }
}
