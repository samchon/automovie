import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieResolvedPart, IAutoMovieRig, IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { ITimed } from "../leg-solving/ITimed";
import { layBase } from "../root-carrying/layBase";
import { acceptStaged } from "../test/acceptStaged";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { createReachRig } from "../test/trial/createReachRig";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import { poseTarget } from "./poseTarget";

/** Greatest gap that a segment may leave to what it closes on, and how deep it may press into it. */
const GAP: number = 0.015;
const DEPTH: number = 0.002;

// At the middle the first hinge has to go back, so that the last segment comes round. One share for two hinges would leave it off.
test.each([
  { name: "a finger on a bar at its middle", length: 0.03, bar: { x: 0.6, z: 1 } },
  { name: "a finger on a bar at its root", length: 0.03, bar: { x: 0.75, z: 0.4 } },
  { name: "the claw of a machine on a pipe at its middle", length: 0.3, bar: { x: 0.6, z: 1 } },
])("$name closes with each of its segments", ({ length, bar }): void => {
  const pad = 0.25 * length;
  const round = 0.4 * length;
  const middle: IAutoMovieRigidTransform = { ...TRIAL_ORIGIN, position: { x: 0, y: 0, z: length / 2 } };
  const reach: IAutoMovieRig = createReachRig("digit", ["y", "y", "y"], length, 0);
  const digit: IAutoMovieRig = {
    ...reach,
    links: reach.links.map((link, index) => (index < 2 ? link : { ...link, solids: [{ kind: "sphere", id: `pad${index}`, material: "steel", radius: pad, transform: middle }] })),
    joints: reach.joints!.map((joint) => (joint.motion.type !== "axes" ? joint : {
      ...joint, motion: { ...joint.motion, axes: joint.motion.axes.map((axis) => ({ ...axis, range: { least: -10, most: 100 } })) },
    })),
  };
  const block: IAutoMovieRig = createBlockRig({ id: "bar", half: { x: round, y: round, z: round }, mass: null, sites: [] });
  const centre: IAutoMovieVector3 = { x: bar.x * length, y: 0, z: bar.z * length };
  const timed: ITimed = timeStaging({
    ...TRIAL_SETTING, id: "closes", tolerance: { distance: 0.001, angle: 0.5, time: 0.001 }, end: atMoment("end"),
    bodies: [
      placeBody("digit", digit, {}, true),
      placeBody("bar", { ...block, links: block.links.map((link) => ({ ...link, solids: [{ kind: "sphere", id: "round", material: "surface", radius: round, transform: TRIAL_ORIGIN }] })) }, { place: { ...TRIAL_ORIGIN, position: centre } }, true),
    ],
    statements: [
      momentAt("begin", 0), momentAt("closed", 1), momentAt("end", 2),
      { type: "meeting", id: "solid", during: spanOf(atMoment("begin")), a: { bodies: ["digit"] }, b: { bodies: ["bar"] }, law: { type: "solid", depth: DEPTH } },
      ...[1, 2].map((segment) => ({
        type: "goal" as const, id: `closes${segment}`, when: spanOf(atMoment("closed")), roots: [],
        by: [{ body: "digit", of: `h${segment - 1}` }, { body: "digit", of: `h${segment}` }],
        aim: {
          type: "measure" as const, within: { most: 0 }, tolerance: GAP,
          measure: { type: "clearance" as const, a: { bodies: ["digit"], only: [{ body: "digit", part: `h${segment}Link` }] }, b: { bodies: ["bar"] } },
        },
      })),
    ],
  });
  const statements: readonly number[] = ["closes1", "closes2"].map((id) => timed.staging.statements.findIndex(({ statement }) => statement.id === id));
  const open: readonly IAutoMovieResolvedPart.IUnknown[] = [{ body: 0, root: false, coordinates: Int32Array.of(0, 1, 2) }];
  const target = acceptStaged(poseTarget(timed, acceptStaged(layBase(timed)), { second: 1, statements, open, roots: [] }, [], [], []));
  assert.ok(target);
  const values = target.knot.pose.bodies.find(({ body }) => body === 0)!.values;
  let [x, z, turn] = [0, 0, 0];
  const gaps: number[] = [];
  for (const [index, value] of values.entries()) {
    turn += (value * Math.PI) / 180;
    if (index > 0) gaps.push(AutoMovieGeometryMath.hypot(x + (length / 2) * AutoMovieGeometryMath.sin(turn) - centre.x, z + (length / 2) * AutoMovieGeometryMath.cos(turn) - centre.z) - pad - round);
    x += length * AutoMovieGeometryMath.sin(turn);
    z += length * AutoMovieGeometryMath.cos(turn);
  }
  assert.ok(gaps.every((gap) => gap >= -DEPTH - 0.001 && gap <= GAP + 0.001), `gaps ${gaps.join(", ")}`);
});
