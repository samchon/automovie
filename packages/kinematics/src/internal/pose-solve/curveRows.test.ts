import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieRig, IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { moveFrameColumns } from "../statement-measuring/moveFrameColumns";
import { acceptStaged } from "../test/acceptStaged";
import { askPose } from "../test/askPose";
import { drawChain } from "../test/drawChain";
import { stateBodies } from "../test/stateBodies";
import { onBody } from "../test/trial/onBody";
import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseState } from "./IPoseState";
import { curveRows } from "./curveRows";
import { movePose } from "./movePose";
import { readState } from "./readState";
import { rowError } from "./rowError";
import { stateProblem } from "./stateProblem";

/** An arm of three bars whose shoulder turns about two axes. None of its turns goes about its own length. */
const armOf = (id: string): IAutoMovieRig => drawChain(id, [
  {
    length: 0.3,
    motion: {
      type: "axes",
      axes: ([["roll", 0, 0, 1], ["pitch", 1, 0, 0]] as const).map(([name, x, y, z]) =>
        ({ id: name, motion: "turn", direction: { x, y, z }, range: { least: -170, most: 170 }, rest: 0 })),
    },
  },
  { length: 0.2 }, { length: 0.4 },
]);

// The shoulder of an angled arm hardly holds a pull across the way to the tip, and the elbow beside it does.
test("no turn is held by more than what pulls at the tip", (): void => {
  const open = { type: "open" } as const;
  const stated: stateBodies.IStated = stateBodies({
    bodies: [{ rig: drawChain("angled", [{ length: 0.3 }, { length: 0.4 }, { length: 0.4 }]), fixed: true, values: [{ of: "joint-2", value: 90 }] }],
    statements: [{
      type: "relation", id: "held", meet: "frames", during: { type: "interval", from: { type: "instant", id: "start" }, to: null },
      a: { type: "world" }, b: onBody("angled", "tip"), hold: { turnX: open, turnY: open, turnZ: open },
    }],
  });
  const problem: IPoseProblem = stateProblem(askPose(stated));
  const here: IPoseState = readState(problem, problem.props.near);
  const rows = here.rows[problem.ranks.findIndex(({ phase }) => phase === 1)]!.filter(({ part }) => part === "y" || part === "z");
  assert.equal(rows.length, 2);
  // The shoulder is the first one that moves the tip both up and ahead. Its way of the tip goes across the arm.
  const shoulder: number = problem.freedoms.findIndex((_, unknown) => rows.every(({ change }) => Math.abs(change[unknown]!) > 1));
  assert.ok(shoulder >= 0);
  const [up, ahead] = rows.map(({ change }) => change[shoulder]!) as [number, number];
  for (const along of [1e-5, -1e-5]) {
    const pulls: readonly number[] = [up + along * ahead, ahead - along * up];
    const curves: readonly Float64Array[] = curveRows(problem, here, rows.map((row, index) => [row, pulls[index]!] as const));
    assert.ok(curves.length > 0);
    const most: number = (Math.sqrt(pulls[0]! * pulls[0]! + pulls[1]! * pulls[1]!) / rows[0]!.tolerance) * 1.1 * problem.freedoms.length;
    for (const unknown of problem.freedoms.keys())
      assert.ok(curves.reduce((sum, row) => sum + row[unknown]! * row[unknown]!, 0) <= most, `${unknown} at ${along}`);
  }
});

test("the curve of what two hands miss of each other is the change of its slope", (): void => {
  const open = { type: "open" } as const;
  const stated: stateBodies.IStated = stateBodies({
    bodies: [
      { rig: armOf("one"), fixed: true },
      { rig: armOf("other"), fixed: true, place: { position: { x: 0, y: 2.4, z: 0 }, rotation: { x: 0, y: 0, z: 1, w: 0 } } },
    ],
    statements: [{
      type: "relation", id: "held", meet: "frames",
      during: { type: "interval", from: { type: "instant", id: "start" }, to: null },
      a: onBody("one", "tip"), b: onBody("other", "tip"), hold: { turnX: open, turnY: open, turnZ: open },
    }],
  });
  // Both arms point toward each other, a little bent, and every turn is another one.
  const asked = askPose(stated);
  const bent = { bodies: asked.near.bodies.map((one, body) => ({ ...one, values: Float64Array.of(4, 7, 11, -15).map((value) => (body === 0 ? value : 0.7 * value)) })) };
  const problem: IPoseProblem = { ...stateProblem({ ...asked, near: bent }), beyond: new Map([[stated.numbers.get("held")!, null]]) };
  const rank: number = problem.ranks.findIndex(({ phase }) => phase === 1);
  const size: number = problem.freedoms.length;
  const here: IPoseState = readState(problem, bent);
  const pulls: readonly number[] = here.rows[rank]!.map((row) => row.weight * rowError(row));
  const slopeAt = (unknown: number, way: number): Float64Array => {
    const step: Float64Array = new Float64Array(size);
    step[unknown] = way;
    const { rows } = readState(problem, movePose(problem, bent, step));
    return Float64Array.from(step, (_, other) => rows[rank]!.reduce((sum, { change }, row) => sum + pulls[row]! * change[other]!, 0));
  };
  const curves: readonly Float64Array[] = curveRows(problem, here, here.rows[rank]!.map((row, index) => [row, pulls[index]!] as const));
  assert.ok(curves.length > 0);
  // The slope of a pull that stays, beside this pose. The length of an arm gives its size.
  const [far, scale] = [1e-4, Math.max(...pulls.map(Math.abs)) / stated.staging.staging.tolerance.distance];
  const half: number = size / 2;
  // The hand of the first arm carries the point that the place of the second one meets, and is pulled the other way.
  const held = problem.ground.asks.get(stated.numbers.get("held")!)![0]!;
  assert.ok(held.type === "hold");
  const handAt = (step: Float64Array): IAutoMovieRigidTransform => acceptStaged(moveFrameColumns(readState(problem, movePose(problem, bent, step)).scene, held.a)).at;
  const [hand, tip] = [held.a, held.b].map((frame) => acceptStaged(moveFrameColumns(here.scene, frame)).at) as [IAutoMovieRigidTransform, IAutoMovieRigidTransform];
  const point: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(AutoMovieGeometryQuaternion.inverse(hand.rotation), AutoMovieGeometryVector3.subtract(tip.position, hand.position));
  const [x, y, z] = (["x", "y", "z"] as const).map((part) => pulls[here.rows[rank]!.findIndex((row) => row.part === part)]!) as [number, number, number];
  const back: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(AutoMovieGeometryQuaternion.rotateVector(hand.rotation, { x, y, z }), -1 / stated.staging.staging.tolerance.distance);
  const carried = (one: number, way: number, other: number, on: number): number => {
    const step: Float64Array = new Float64Array(size);
    step[one] = way;
    step[other] = step[other]! + on;
    const { position, rotation } = handAt(step);
    return AutoMovieGeometryVector3.dot(back, AutoMovieGeometryVector3.add(position, AutoMovieGeometryQuaternion.rotateVector(rotation, point)));
  };
  for (let unknown: number = 0; unknown < size; ++unknown) {
    const [behind, ahead] = [slopeAt(unknown, -far), slopeAt(unknown, far)];
    for (let other: number = 0; other < size; ++other) {
      const told: number = curves.reduce((sum, row) => sum + row[unknown]! * row[other]!, 0);
      // Where the hands have met, no turn of one arm changes how the other one bends.
      if (unknown < half !== other < half) {
        assert.ok(Math.abs(told) <= 1e-9 * scale, `${unknown} and ${other}: ${told}`);
        continue;
      }
      const wanted: number = unknown < half
        ? (carried(unknown, far, other, far) - carried(unknown, far, other, -far) - carried(unknown, -far, other, far) + carried(unknown, -far, other, -far)) / (4 * far * far)
        : (ahead[other]! - behind[other]!) / (2 * far);
      assert.ok(Math.abs(told - wanted) <= 1e-5 * scale, `${unknown} and ${other}: ${told} in place of ${wanted}`);
    }
  }
});
