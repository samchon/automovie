import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieRig, IAutoMovieStagingGoal } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsMotionPlaying } from "../../services/AutoMovieKinematicsMotionPlaying";
import { compileStagingMotion } from "../staging-playing/compileStagingMotion";
import { reportPlayed } from "../staging-playing/reportPlayed";
import { bindPasses } from "../test/bindPasses";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createReachRig } from "../test/trial/createReachRig";
import { momentAt } from "../test/trial/momentAt";
import { offsetFrom } from "../test/trial/offsetFrom";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";

test.each(["world", "body", "competing"])("a child keeps its aim through a later turn of its parent, target %s", (kind): void => {
  const competing = kind === "competing";
  const axis = { x: 0, y: 0, z: 1 };
  const aim = (index: number, from: string, most: number, weaker = false): IAutoMovieStagingGoal => {
    const frame = onBody("mount", `h${index}Link`);
    return {
      type: "goal", id: `${weaker ? "weak" : "aim"}${index}`, ...(competing && { rank: weaker ? 1200 : 900 }), when: spanOf(atMoment(from), atMoment("end")),
      by: (index === 1 ? [0, 1] : [index]).flatMap((i) =>
        ["turn", "pitch"].map((axis) => ({ body: "mount", of: `h${i}`, axis }))),
      approach: { from: atMoment("begin"), ...(competing && !weaker && { pace: { type: "eased", peak: 0.4 } }) },
      aim: { type: "measure", within: { least: 0, most }, measure: {
        type: "angle", a: frame, axisA: axis, axisB: axis,
        b: { type: "aimed", from: frame, axis, toward: weaker ? offsetFrom({ type: "world" }, { x: -3, y: 0, z: 0 }) : kind === "body" ? onBody("mark") : { type: "world" } },
      } },
    };
  };
  const limits = competing ? { speed: 1080, acceleration: 10800 } : {};
  const origin = competing ? { x: -1.5, y: -0.2, z: -1 } : { x: -1, y: -0.2, z: -2 };
  const base = createReachRig("mount", ["y", "y", "y", "y"], 0.08, 0);
  const rig: IAutoMovieRig = { ...base, joints: base.joints!.map((joint, i) => ({
    ...joint, ...(i < 2 ? {} : {
      parent: "h1Link", frame: { ...TRIAL_ORIGIN, position: { x: i === 2 ? -0.03 : 0.03, y: 0.05, z: 0.08 } },
    }),
    motion: { type: "axes", axes: [
      { id: "turn", motion: "turn", direction: { x: 0, y: 1, z: 0 }, range: { least: -45, most: 45 }, rest: 0, ...limits },
      { id: "pitch", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: -45, most: 45 }, rest: 0, ...limits },
    ] },
  })) };
  const passes = bindPasses();
  // A search that runs out of rounds ends elsewhere at each knot, and the joints between them jerk.
  let unsettled = 0;
  let solves = 0;
  const played = compileStagingMotion({
    passes: { ...passes, solvePose: (unit, props) => {
      ++solves;
      const solved = passes.solvePose(unit, props);
      if (solved.success && solved.value.stopped === "rounds") ++unsettled;
      return solved;
    } }, continues: null,
    rig: () => assert.fail("inline rig"),
    staging: {
      ...TRIAL_SETTING, id: "pointing", tolerance: { distance: 0.001, time: 0.001, angle: 0.5 }, gravity: { x: 0, y: 0, z: 0 }, end: atMoment("end"),
      bodies: [placeBody("mount", rig,
        { place: { ...TRIAL_ORIGIN, position: origin } }, true),
        placeBody("mark", { type: "rig", id: "mark", links: [{ id: "base", solids: [], mass: null }] },
          { place: TRIAL_ORIGIN }, true)],
      statements: [
        momentAt("begin", 0), momentAt("first", competing ? 0.25 : 0.425), momentAt("follow", competing ? 0.5 : 0.7), momentAt("end", 1.2),
        ...(competing ? [aim(2, "first", 1, true), aim(3, "first", 1, true), aim(1, "follow", 15, true)] : []),
        aim(2, "first", 1), aim(3, "first", 1), aim(1, "follow", 15),
      ],
    },
  });
  if (!played.success) assert.fail(JSON.stringify(played.errors));
  const { report, findings } = reportPlayed(passes, played.value);
  assert.equal(unsettled, 0);
  assert.deepEqual(report.limits, []);
  const prepared = solves;
  for (const second of competing ? [0.25, 0.375, 0.5, 1.2] : [0.7, 0.55, 0.425, 1.2]) {
    const state = AutoMovieKinematicsMotionPlaying.state({
      motion: played.value.motion, second, side: "left",
    });
    assert.ok(state.success);
    const sample = state.value.bodies[0]!.sample;
    assert.equal(sample.type, "present");
    if (competing && second < 1.2) {
      const other = AutoMovieKinematicsMotionPlaying.state({
        motion: played.value.motion, second, side: "right",
      });
      assert.ok(other.success);
      const after = other.value.bodies[0]!.sample;
      assert.equal(after.type, "present");
      for (const [index, angle] of sample.values.entries())
        assert.ok(Math.abs(after.values[index]! - angle) < 1e-9, "a change of aim keeps the displayed angle");
    }
    const parent = sample.values[0]! + sample.values[2]!;
    if (second >= 0.7) assert.ok(parent > 10);
    let position = origin;
    let rotation = TRIAL_ORIGIN.rotation;
    for (const [index, joint] of rig.joints!.entries()) {
      const at = AutoMovieGeometryVector3.add(position, AutoMovieGeometryQuaternion.rotateVector(rotation, joint.frame.position));
      const yaw = AutoMovieGeometryQuaternion.fromAxisAngleVector({ x: 0, y: sample.values[2 * index]! * Math.PI / 180, z: 0 });
      const pitch = AutoMovieGeometryQuaternion.fromAxisAngleVector({ x: sample.values[2 * index + 1]! * Math.PI / 180, y: 0, z: 0 });
      const attitude = AutoMovieGeometryQuaternion.multiply(AutoMovieGeometryQuaternion.multiply(rotation, yaw), pitch);
      if (index < 2) {
        position = at;
        rotation = attitude;
      } else {
        const direction = AutoMovieGeometryQuaternion.rotateVector(attitude, axis);
        const angle = Math.acos(-AutoMovieGeometryVector3.dot(at, direction) / AutoMovieGeometryVector3.length(at)) * 180 / Math.PI;
        assert.ok(angle <= 1.5, JSON.stringify({ second, index, angle, parent }));
      }
    }
  }
  assert.equal(solves, prepared);
  if (!competing) assert.ok(!findings.some(({ kind }) => kind === "missed"));
});

/**
 * Shared slide `r` carrying two independent child slides `u` and `v` (#7890 counterexample):
 *   site U is at x = r + u
 *   site V is at x = r + v (with v capped at 0.1 m)
 */
function createTandemSlideRig(lockU: boolean): IAutoMovieRig {
  return {
    type: "rig",
    id: lockU ? "tandem-locked-u" : "tandem-free-u",
    materials: [{ id: "m" }],
    links: [
      { id: "base", mass: null, solids: [] },
      { id: "carriage", mass: null, solids: [] },
      { id: "branchU", mass: null, solids: [] },
      { id: "branchV", mass: null, solids: [] },
    ],
    joints: [
      {
        id: "r",
        parent: "base",
        child: "carriage",
        frame: TRIAL_ORIGIN,
        motion: {
          type: "axes",
          axes: [{ id: "x", motion: "slide", direction: { x: 1, y: 0, z: 0 }, range: { least: -1, most: 1 }, rest: 0 }],
        },
      },
      {
        id: "u",
        parent: "carriage",
        child: "branchU",
        frame: TRIAL_ORIGIN,
        motion: {
          type: "axes",
          axes: [{
            id: "x",
            motion: "slide",
            direction: { x: 1, y: 0, z: 0 },
            range: lockU ? { least: 0, most: 0 } : { least: -1, most: 1 },
            rest: 0,
          }],
        },
      },
      {
        id: "v",
        parent: "carriage",
        child: "branchV",
        frame: TRIAL_ORIGIN,
        motion: {
          type: "axes",
          axes: [{ id: "x", motion: "slide", direction: { x: 1, y: 0, z: 0 }, range: { least: -0.1, most: 0.1 }, rest: 0 }],
        },
      },
    ],
    sites: [
      { id: "siteU", on: { type: "link", id: "branchU", frame: TRIAL_ORIGIN }, surface: { type: "point" } },
      { id: "siteV", on: { type: "link", id: "branchV", frame: TRIAL_ORIGIN }, surface: { type: "point" } },
    ],
  };
}

describe("Satisfied-site ancestor guard in tandem constraints (#7890)", (): void => {
  test("retains satisfied r+u=0 while reaching r+v=0.2 with v<=0.1 via (r,u,v)=(0.1,-0.1,0.1)", (): void => {
    const passes = bindPasses();
    const played = compileStagingMotion({
      passes,
      continues: null,
      rig: () => assert.fail("inline rig"),
      staging: {
        ...TRIAL_SETTING,
        id: "tandem-feasible",
        gravity: { x: 0, y: 0, z: 0 },
        end: atMoment("end"),
        bodies: [placeBody("rig", createTandemSlideRig(false), { place: TRIAL_ORIGIN }, true)],
        statements: [
          momentAt("begin", 0),
          momentAt("end", 1),
          // Already satisfied at start (r=0, u=0): siteU stays at world x = 0
          {
            type: "goal",
            id: "keepU",
            when: { type: "moment", at: atMoment("end") },
            aim: {
              type: "frame",
              frame: onBody("rig", "siteU"),
              in: { type: "world" },
              hold: { x: { type: "held", value: 0 } },
            },
          },
          // Requires r + v = 0.2 while v <= 0.1 -> forces r = 0.1, v = 0.1, u = -0.1!
          {
            type: "goal",
            id: "reachV",
            when: { type: "moment", at: atMoment("end") },
            aim: {
              type: "frame",
              frame: onBody("rig", "siteV"),
              in: { type: "world" },
              hold: { x: { type: "held", value: 0.2 } },
            },
          },
        ],
      },
    });
    if (!played.success) assert.fail(JSON.stringify(played.errors));
    const state = AutoMovieKinematicsMotionPlaying.state({
      motion: played.value.motion,
      second: 1,
      side: "left",
    });
    assert.ok(state.success);
    const sample = state.value.bodies[0]!.sample;
    assert.equal(sample.type, "present");
    const [r, u, v] = [sample.values[0]!, sample.values[1]!, sample.values[2]!];
    assert.ok(Math.abs(r + u) <= 1e-3, `r+u must stay 0, got r=${r}, u=${u}`);
    assert.ok(Math.abs(r + v - 0.2) <= 1e-3, `r+v must reach 0.2, got r=${r}, v=${v}`);
    assert.ok(v <= 0.1 + 1e-4, `v must respect cap 0.1, got ${v}`);
  });

  test("fixing u=0 makes r+u=0 and r+v=0.2 (v<=0.1) contradictory and reports a miss", (): void => {
    const passes = bindPasses();
    const played = compileStagingMotion({
      passes,
      continues: null,
      rig: () => assert.fail("inline rig"),
      staging: {
        ...TRIAL_SETTING,
        id: "tandem-contradiction",
        gravity: { x: 0, y: 0, z: 0 },
        end: atMoment("end"),
        bodies: [placeBody("rig", createTandemSlideRig(true), { place: TRIAL_ORIGIN }, true)],
        statements: [
          momentAt("begin", 0),
          momentAt("end", 1),
          {
            type: "goal",
            id: "keepU",
            when: { type: "moment", at: atMoment("end") },
            aim: {
              type: "frame",
              frame: onBody("rig", "siteU"),
              in: { type: "world" },
              hold: { x: { type: "held", value: 0 } },
            },
          },
          {
            type: "goal",
            id: "reachV",
            when: { type: "moment", at: atMoment("end") },
            aim: {
              type: "frame",
              frame: onBody("rig", "siteV"),
              in: { type: "world" },
              hold: { x: { type: "held", value: 0.2 } },
            },
          },
        ],
      },
    });
    assert.ok(played.success);
    const { findings } = reportPlayed(passes, played.value);
    assert.ok(
      findings.some(({ kind }) => kind === "missed"),
      `expected contradiction miss when u=0 is fixed, got ${JSON.stringify(findings)}`,
    );
  });
});
