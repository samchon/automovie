import { AutoMovieGeometryRigidTransform, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieStagedSample,
  IAutoMovieStagedSamplePresent,
  IAutoMovieStaging,
  IAutoMovieStagingValue,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCompilerStaging } from "../AutoMovieCompilerStaging";
import { TRIAL_ORIGIN } from "../internal/test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../internal/test/trial/TRIAL_SETTING";
import { atMoment } from "../internal/test/trial/atMoment";
import { createBlockRig } from "../internal/test/trial/createBlockRig";
import { createReachRig } from "../internal/test/trial/createReachRig";
import { momentAt } from "../internal/test/trial/momentAt";
import { onBody } from "../internal/test/trial/onBody";
import { placeBody } from "../internal/test/trial/placeBody";
import { spanOf } from "../internal/test/trial/spanOf";
import { turnBy } from "../internal/test/trial/turnBy";

// The two tips trace circles in parallel planes. The tool turns about the line
// between them. Its centre and both mounts would miss a twist about that line.
const ARM = 0.5;
const HALF = { x: 0.04, y: 0.08, z: 0.12 };
const MOUNTS = [{ id: "left", y: HALF.y }, { id: "right", y: -HALF.y }] as const;
const MARKS: readonly IAutoMovieVector3[] = [
  TRIAL_ORIGIN.position, { x: HALF.x, y: 0, z: 0 }, { x: 0, y: 0, z: HALF.z },
];
const TIMES = ["begin", "join", "leave", "end"] as const;
const frameAt = (y: number, z: number): IAutoMovieRigidTransform =>
  ({ ...TRIAL_ORIGIN, position: { x: 0, y, z } });

function transfer(giver: string, rate: number): IAutoMovieStaging {
  const hinge = (id: string, at: number): IAutoMovieStagingValue => ({
    of: "h0", axis: "turn", rate,
    // Only the two central keys are shared. The other tip starts or ends clear.
    value: rate * (at + (id === giver && at === 3 ? 1 : id !== giver && at === 0 ? -1 : 0)),
  });
  return {
    ...TRIAL_SETTING, id: "transfer", end: atMoment("end"),
    bodies: [
      ...MOUNTS.map(({ id, y }) => placeBody(id, createReachRig(id, ["y"], ARM, 0), {
        place: frameAt(y, 0), values: [hinge(id, 0)],
      }, true)),
      placeBody("tool", createBlockRig({
        id: "tool", mass: 0.25, half: HALF,
        sites: MOUNTS.map(({ id, y }) => ({ id, frame: frameAt(y, 0) })),
      }), {
        place: frameAt(0, ARM),
        velocity: { linear: { x: ARM * rate * Math.PI / 180, y: 0, z: 0 }, angular: { x: 0, y: rate, z: 0 } },
      }),
    ],
    statements: [
      ...TIMES.map((id, second) => momentAt(id, second)),
      ...MOUNTS.map(({ id }) => ({
        type: "keys" as const, id: `move-${id}`, body: id, pace: { type: "keyed" as const },
        keys: TIMES.map((name, second) => ({ at: atMoment(name), values: [hinge(id, second)] })),
      })),
      ...MOUNTS.map(({ id }) => ({
        type: "relation" as const, meet: "frames" as const, id,
        during: id === giver ? spanOf(atMoment("begin"), atMoment("leave")) : spanOf(atMoment("join"), atMoment("end")),
        a: onBody(id, "tip"), b: onBody("tool", id),
      })),
    ],
  };
}

function present(sample: IAutoMovieStagedSample, index: number): IAutoMovieStagedSamplePresent {
  const state = sample.bodies[index];
  assert.ok(state?.type === "present");
  return state;
}

function frame({ frames }: IAutoMovieStagedSamplePresent, link: number): IAutoMovieRigidTransform {
  const i = 7 * link;
  return {
    position: { x: frames[i]!, y: frames[i + 1]!, z: frames[i + 2]! },
    rotation: { x: frames[i + 3]!, y: frames[i + 4]!, z: frames[i + 5]!, w: frames[i + 6]! },
  };
}

test.each([0, 10, -10])("matching rates survive either order of the two holders at %d deg/s", (rate) => {
  const staging = transfer("left", rate);
  const failures: string[] = [];
  const relations = staging.statements.filter((one) => one.type === "relation");
  const rest = staging.statements.filter((one) => one.type !== "relation");
  for (const order of [relations, [...relations].reverse()]) {
    const session = new AutoMovieCompilerStaging();
    try {
      const answer = session.compile({ staging: { ...staging, statements: [...rest, ...order] } });
      if (!answer.success) failures.push(...answer.errors.map((one) => one.reason));
      assert.ok(answer.value);
      const player = AutoMovieKinematicsMotionPlaying.prepare({ motion: answer.value.motion });
      assert.ok(player.success);
      for (const second of [1, 2])
        for (const side of ["left", "right"] as const) {
          const sample = player.value.read({ second, side, rates: true });
          const tool = present(sample, 2);
          const a = present(sample, 0);
          const b = present(sample, 1);
          const title = [order[0]!.id, second, side].join(" ");
          for (const moving of [a, b]) {
            if (!(Math.abs(moving.values[0]! - rate * second) <= staging.tolerance.angle))
              failures.push(title + " angle " + moving.values[0]);
            if (!(Math.abs(moving.rates![0]! - rate) <= 1e-6))
              failures.push(title + " joint rate " + moving.rates![0]);
          }
          if (!(Math.abs(tool.velocities![4]! - rate) <= 1e-6))
            failures.push(title + " tool rate " + tool.velocities![4]);
        }
    } finally {
      session.close();
    }
  }
  assert.deepEqual(failures, []);
});

test.each(MOUNTS)("an asymmetric tool passes from $id through two grips without twisting or changing speed", ({ id, y }) => {
  const rate = y > 0 ? 20 : -20;
  const staging = transfer(id, rate);
  const session = new AutoMovieCompilerStaging();
  try {
    const answer = session.compile({ staging });
    assert.ok(answer.success, JSON.stringify(answer.success ? [] : answer.errors));
    const { motion } = answer.value;
    const player = AutoMovieKinematicsMotionPlaying.prepare({ motion });
    assert.ok(player.success);
    const receiver = MOUNTS.find((mount) => mount.id !== id)!.id;
    for (const second of [1, 2]) {
      const [before, after] = (["left", "right"] as const).map((side) =>
        present(player.value.read({ second, side, rates: true }), 2),
      );
      assert.ok(before?.velocities && after?.velocities);
      const left = AutoMovieGeometryRigidTransform.preparePoint(frame(before, 0));
      const right = AutoMovieGeometryRigidTransform.preparePoint(frame(after, 0));
      // Use the trial's jump check on all three points and on both parts of the twist.
      for (const mark of MARKS)
        assert.ok(AutoMovieGeometryVector3.distance(left(mark), right(mark)) <= 1e-6, `jump at ${second}`);
      for (const [index, speed] of before.velocities.entries())
        assert.ok(Math.abs(speed - after.velocities[index]!) <= 1e-6, `speed ${index} jumps at ${second}`);
    }
    for (const second of [0.5, 1, 1.5, 2, 2.5])
      for (const side of ["left", "right"] as const) {
        const sample = player.value.read({ second, side, rates: true });
        const where = `${id} at ${second} on the ${side}`;
        const grips = Array.from(sample.relations, (i) => motion.relations[i]!.statement.path.at(-1)).sort();
        const alone = second < 1 || (second === 1 && side === "left");
        const away = second > 2 || (second === 2 && side === "right");
        assert.deepEqual(grips, alone ? [id] : away ? [receiver] : ["left", "right"], where);
        const tool = present(sample, 2);
        const actual = AutoMovieGeometryRigidTransform.preparePoint(frame(tool, 0));
        const turn = AutoMovieGeometryRigidTransform.prepareDirection({ ...TRIAL_ORIGIN, rotation: turnBy("y", second * rate) });
        for (const mark of MARKS) {
          const expected = turn({ ...mark, z: ARM + mark.z });
          assert.ok(AutoMovieGeometryVector3.distance(actual(mark), expected) <= staging.tolerance.distance, where);
          for (const [i, mount] of MOUNTS.entries()) {
            if (!grips.includes(mount.id)) continue;
            const onArm = AutoMovieGeometryRigidTransform.prepareLocalPoint(frame(present(sample, i), 1));
            const local = { ...mark, y: mark.y - mount.y, z: ARM + mark.z };
            assert.ok(AutoMovieGeometryVector3.distance(onArm(actual(mark)), local) <= staging.tolerance.distance, where);
          }
        }
        const velocity = turn({ x: ARM * rate * Math.PI / 180, y: 0, z: 0 });
        assert.ok(tool.velocities);
        // Both one-second spans prescribe the same derivative. Compare in
        // metres/s and degrees/s against the one-second staging allowances.
        for (const [i, value] of [velocity.x, 0, velocity.z, 0, rate, 0].entries())
          assert.ok(Math.abs(tool.velocities[i]! - value) <= (i < 3 ? staging.tolerance.distance : staging.tolerance.angle), `${where} speed ${i}: ${tool.velocities[i]} vs ${value}`);
      }
  } finally {
    session.close();
  }
});
