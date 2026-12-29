import type {
  IAutoMovieRig,
  IAutoMovieStaging,
} from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCompiler } from "../../AutoMovieCompiler";
import { atMoment } from "../test/trial/atMoment";
import { baseOf } from "../test/trial/baseOf";
import { createTrialReader } from "../test/trial/createTrialReader";
import { goalOnHeight } from "../test/trial/goalOnHeight";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";

/** Metres from the joint to the tip. */
const LENGTH: number = 0.5;

/** An arm on a post that swings about the upright and then lifts. Its rest is straight ahead. */
const crane: IAutoMovieRig = {
  type: "rig", id: "crane",
  links: [{ id: "post", mass: null, solids: [] }, { id: "arm", mass: null, solids: [] }],
  joints: [{
    id: "hinge", parent: "post", child: "arm", frame: TRIAL_ORIGIN,
    motion: {
      type: "axes",
      axes: [
        { id: "swing", motion: "turn", direction: { x: 0, y: 1, z: 0 }, range: { least: -90, most: 90 }, rest: 0 },
        { id: "lift", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: -80, most: 80 }, rest: 0 },
      ],
    },
  }],
  sites: [{
    id: "tip", on: { type: "link", id: "arm", frame: { position: { x: 0, y: 0, z: LENGTH }, rotation: TRIAL_ORIGIN.rotation } },
    surface: { type: "point" },
  }],
};

/** The base swings the arm to a side until 1 s, and at 2 s the tip shall be at half its length above the joint. */
const stage = (swing: number): IAutoMovieStaging => ({
  ...TRIAL_SETTING, id: "crane-keeps", end: atMoment("end"),
  bodies: [placeBody("crane", crane, {}, true)],
  statements: [
    momentAt("begin", 0), momentAt("half", 1), momentAt("reached", 2), momentAt("end", 3),
    baseOf("turns", "crane", spanOf(atMoment("begin"), atMoment("half")), [
      { at: atMoment("begin"), values: [{ of: "hinge", axis: "swing", value: 0 }] },
      { at: atMoment("half"), values: [{ of: "hinge", axis: "swing", value: swing }] },
    ]),
    goalOnHeight("lifts", atMoment("reached"), onBody("crane", "tip"), LENGTH / 2),
  ],
});

/** The same arm with a flag at its tip that a gear lifts by twice the angle, or by which the arm is lifted. */
const geared = (isLed: boolean): IAutoMovieRig => {
  const [lift, flag] = [{ of: "hinge", axis: "lift" }, { of: "pin", axis: "lift" }];
  const [leader, follower] = isLed ? [lift, flag] : [flag, lift];
  const [slow, fast] = isLed ? [80, 160] : [160, 80];
  return {
    ...crane, id: "geared",
    links: [...crane.links, { id: "flag", mass: null, solids: [] }],
    joints: [...crane.joints!, {
      id: "pin", parent: "arm", child: "flag", frame: { position: { x: 0, y: 0, z: LENGTH }, rotation: TRIAL_ORIGIN.rotation },
      motion: { type: "axes", axes: [{ id: "lift", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: -160, most: 160 }, rest: 0 }] },
    }],
    couplings: [{ type: "table", id: "gear", leader: leader!, follower: follower!, rows: [{ leader: -slow!, follower: -fast! }, { leader: slow!, follower: fast! }] }],
  };
};

describe("A joint that leads others or follows them", (): void => {
  for (const isLed of [true, false])
    test(`the arm reaches the height while it ${isLed ? "leads" : "follows"} the flag behind its tip`, (): void => {
      const reader = createTrialReader({
        ...stage(20), id: "geared", bodies: [placeBody("crane", geared(isLed), {}, true)],
      });
      near(reader.frame("crane", "tip", 2).position.y, LENGTH / 2, TRIAL_SETTING.tolerance.distance, "height of the tip");
      near(reader.value("crane", "hinge.lift", 2), -30, 1, "lift");
      near(reader.value("crane", "pin.lift", 2), 2 * reader.value("crane", "hinge.lift", 2), 0.1, "the flag keeps to the gear");
    });
});

describe("The value of a coordinate behind its base", (): void => {
  for (const swing of [20, -15])
    test(`a swing of ${swing} degrees stays while the arm lifts`, (): void => {
      const reader = createTrialReader(stage(swing));
      for (const second of [1, 1.25, 1.5, 2, 3]) near(reader.value("crane", "hinge.swing", second), swing, 0.05, `swing at ${second} s`);
      // A turn by a positive angle about X takes the tip down.
      near(reader.value("crane", "hinge.lift", 2), -30, 1, "lift");
      near(reader.frame("crane", "tip", 2).position.y, LENGTH / 2, TRIAL_SETTING.tolerance.distance, "height of the tip");
    });
});

test("AST-UT-02 · Distinguish a satisfied frame goal from a necessary correction (#8558)", (): void => {
  const stageWithHeight = (height: number): IAutoMovieStaging => ({
    ...TRIAL_SETTING,
    id: "crane-ast-ut-02",
    end: atMoment("end"),
    bodies: [placeBody("crane", crane, {}, true)],
    statements: [
      momentAt("begin", 0),
      momentAt("half", 1),
      momentAt("reached", 2),
      momentAt("end", 3),
      baseOf("turns", "crane", spanOf(atMoment("begin"), atMoment("half")), [
        { at: atMoment("begin"), values: [{ of: "hinge", axis: "swing", value: 0 }] },
        { at: atMoment("half"), values: [{ of: "hinge", axis: "swing", value: 20 }] },
      ]),
      {
        ...goalOnHeight("lifts", atMoment("reached"), onBody("crane", "tip"), height),
        by: [{ body: "crane", of: "hinge", axis: "lift" }],
        roots: [],
      },
    ],
  });

  const sampleCrane = (
    motion: NonNullable<ReturnType<AutoMovieCompiler["staging"]["motion"]>["value"]>,
    second: number,
  ) => {
    const played = AutoMovieKinematicsMotionPlaying.prepare({ motion });
    assert.ok(played.success);
    const sample = played.value.read({ second, side: "right", rates: false });
    const body = sample.bodies[0];
    assert.ok(body?.type === "present");
    const rig = motion.bodies[0]!.rig;
    const swingIdx = rig.coordinates.findIndex(({ of, axis }) => `${of}.${axis}` === "hinge.swing");
    const liftIdx = rig.coordinates.findIndex(({ of, axis }) => `${of}.${axis}` === "hinge.lift");
    const armIdx = rig.links.findIndex((l) => l.id === "arm");
    const armFrame = body.frames.subarray(7 * armIdx, 7 * armIdx + 7);
    const qx = armFrame[3]!;
    const qy = armFrame[4]!;
    const qz = armFrame[5]!;
    const qw = armFrame[6]!;
    // Rotate local tip (0, 0, LENGTH) by arm quaternion and add arm translation y.
    const tipY = armFrame[1]! + 2 * (qy * qz - qw * qx) * LENGTH;
    return {
      swing: body.values[swingIdx]!,
      lift: body.values[liftIdx]!,
      tipY,
    };
  };

  const runFresh = (height: number, observe: boolean) => {
    const events: { readonly type: string; readonly name: string }[] = [];
    const compiler = observe
      ? new AutoMovieCompiler({ observe: (event) => { events.push({ type: event.type, name: event.name }); } })
      : new AutoMovieCompiler();
    try {
      assert.ok(compiler.replace([stageWithHeight(height)]).success);
      const result = compiler.staging.motion({ staging: "crane-ast-ut-02" });
      assert.ok(result.success);
      const at1 = sampleCrane(result.value, 1);
      const at2 = sampleCrane(result.value, 2);
      const poseRuns = events.filter(
        (e) => (e.type === "execute" || e.type === "service") && e.name === "stagingCompilation.pose",
      ).length;
      return {
        poseRuns,
        at1,
        at2,
        motion: result.value,
      };
    } finally {
      compiler.close();
    }
  };

  const met = runFresh(0, true);
  const metPlain = runFresh(0, false);
  // Satisfied goal: base witness proves exact zero residual with zero pose solves.
  assert.equal(met.poseRuns, 0);
  near(met.at1.swing, 20, 0.05, "met swing at 1 s");
  near(met.at1.lift, 0, 0.05, "met lift at 1 s");
  near(met.at1.tipY, 0, TRIAL_SETTING.tolerance.distance, "met tip height at 1 s");
  near(met.at2.swing, 20, 0.05, "met swing at 2 s");
  near(met.at2.lift, 0, 0.05, "met lift at 2 s");
  near(met.at2.tipY, 0, TRIAL_SETTING.tolerance.distance, "met tip height at 2 s");
  assert.deepEqual(met.at1, metPlain.at1);
  assert.deepEqual(met.at2, metPlain.at2);

  const corrected = runFresh(LENGTH / 2, true);
  const correctedPlain = runFresh(LENGTH / 2, false);
  // Necessary correction: arm lifts to -30 deg to reach y = 0.25 m while preserving 20 deg swing.
  assert.ok(corrected.poseRuns >= 1, `expected pose runs >= 1, got ${corrected.poseRuns}`);
  near(corrected.at1.swing, 20, 0.05, "corrected swing at 1 s");
  near(corrected.at2.swing, 20, 0.05, "corrected swing at 2 s");
  near(corrected.at2.lift, -30, 1, "corrected lift at 2 s");
  near(corrected.at2.tipY, LENGTH / 2, TRIAL_SETTING.tolerance.distance, "corrected tip height at 2 s");
  assert.deepEqual(corrected.at1, correctedPlain.at1);
  assert.deepEqual(corrected.at2, correctedPlain.at2);

  // Warm replay, relevant edit, unrelated edit and undo in one session.
  const seen: { readonly type: string; readonly name: string }[] = [];
  const session = new AutoMovieCompiler({ observe: (event) => { seen.push({ type: event.type, name: event.name }); } });
  try {
    const poseCount = (): number =>
      seen.filter((e) => (e.type === "execute" || e.type === "service") && e.name === "stagingCompilation.pose").length;
    const playedCount = (): number =>
      seen.filter((e) => e.type === "execute" && e.name === "stagingCompilation.playedContent").length;

    assert.ok(session.replace([stageWithHeight(0)]).success);
    seen.length = 0;
    const first = session.staging.motion({ staging: "crane-ast-ut-02" });
    assert.ok(first.success);
    assert.equal(poseCount(), 0);

    // Warm replay executes nothing.
    seen.length = 0;
    const warm = session.staging.motion({ staging: "crane-ast-ut-02" });
    assert.ok(warm.success);
    assert.equal(poseCount(), 0);
    assert.equal(playedCount(), 0);

    // Unrelated sibling declaration edit executes nothing on crane-ast-ut-02.
    assert.ok(session.replace([stageWithHeight(0), { ...stageWithHeight(0), id: "unrelated-sibling" }]).success);
    seen.length = 0;
    const afterUnrelated = session.staging.motion({ staging: "crane-ast-ut-02" });
    assert.ok(afterUnrelated.success);
    assert.equal(poseCount(), 0);
    assert.equal(playedCount(), 0);

    // Relevant edit (0 -> 0.25) computes correction; undo (0.25 -> 0) reuses retained playback with 0 pose/played runs.
    assert.ok(session.update(stageWithHeight(LENGTH / 2)).success);
    seen.length = 0;
    const edited = session.staging.motion({ staging: "crane-ast-ut-02" });
    assert.ok(edited.success);
    assert.ok(poseCount() >= 1);
    near(sampleCrane(edited.value, 2).tipY, LENGTH / 2, TRIAL_SETTING.tolerance.distance, "edited tip height");

    assert.ok(session.update(stageWithHeight(0)).success);
    seen.length = 0;
    const undone = session.staging.motion({ staging: "crane-ast-ut-02" });
    assert.ok(undone.success);
    assert.equal(poseCount(), 0);
    assert.deepEqual(sampleCrane(undone.value, 2), met.at2);
  } finally {
    session.close();
  }
});
