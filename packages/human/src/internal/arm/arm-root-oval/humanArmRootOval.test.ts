import assert from "node:assert/strict";
import { test } from "vitest";

import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanArmRootArc,
  IAutoMovieHumanArmRootOval,
  IAutoMovieHumanDeltoidCap,
  IAutoMovieHumanShoulderCap,
  IAutoMovieHumanShoulderOutline,
  IAutoMovieHumanTrunkSection,
  IAutoMovieHumanTrunkSolve,
} from "@automovie/interface";

import { AutoMovieHumanShoulderCap } from "../../../generation/arm/shoulder/AutoMovieHumanShoulderCap";
import { AutoMovieHumanArmRootArc } from "../../../generation/attachment/AutoMovieHumanArmRootArc";
import { AutoMovieHumanArmRootOval } from "../../../generation/attachment/AutoMovieHumanArmRootOval";

test("a forward humerus leaves lateral support fixed and lengthens only the forward radius", (): void => {
  const humerus: AutoMovieVector3Tuple = [3, -4, 0];
  const edge: IAutoMovieHumanShoulderCap.IEdge = { y: 80, z: 120, radius: 20, humerus };
  const cap: IAutoMovieHumanShoulderOutline = AutoMovieHumanShoulderCap.create(
    { value: 130, slope: -1, curvature: 0 },
    115,
    edge,
  );
  const glenohumeral: AutoMovieVector3Tuple = [5, 80, 120];
  const input: IAutoMovieHumanArmRootOval.IInput = { glenohumeral, radius: 20, cap, humerus };
  const oval: IAutoMovieHumanDeltoidCap.IOval | null = AutoMovieHumanArmRootOval.at(input, 60);
  assert.ok(oval);
  assert.equal(oval.rx, 25);
  assert.equal(oval.rz, 20);
  assert.equal(oval.x, 20);
  assert.equal(oval.z, 120);
  assert.equal(AutoMovieHumanShoulderCap.extreme(edge), 140);
  assert.equal(AutoMovieHumanArmRootOval.outline(input, 60).value, 140);
  assert.equal(cap.at(80).slope, 0);
});

test("a horizontal or upward arm has no descending elliptical root", (): void => {
  for (const humerus of [[3, 0, 2], [0, 0, 0], [0, 1, 0], [NaN, -1, 0]] as const) {
    const edge: IAutoMovieHumanShoulderCap.IEdge = { y: 20, z: 80, radius: 10, humerus };
    assert.throws((): number => AutoMovieHumanShoulderCap.extreme(edge), RangeError);
  }
});

test("a prepared shoulder retains both endpoint jets when the source controls are edited", (): void => {
  const humerus: AutoMovieVector3Tuple = [0, -4, 3];
  const edge: IAutoMovieHumanShoulderCap.IEdge = { y: 80, z: 120, radius: 20, humerus };
  const line: IAutoMovieHumanTrunkSolve.IJet = { value: 115, slope: -0.75, curvature: 0 };
  const cap: IAutoMovieHumanShoulderOutline =
    AutoMovieHumanShoulderCap.create(line, 120, edge);
  edge.y = 90;
  line.value = 125;
  line.slope = -1;
  // The oblique cut stretches 20 mm to 25 mm. Both original jets
  // lie on the same straight line through (80,145) and (120,115),
  // which quintic Hermite interpolation must reproduce everywhere.
  for (const y of [80, 90, 100, 110, 120]) {
    const jet: IAutoMovieHumanTrunkSolve.IJet = cap.at(y);
    near(jet.value, 145 - 0.75 * (y - 80));
    near(jet.slope, -0.75);
    near(jet.curvature, 0);
  }
  assert.throws(() => cap.at(NaN), RangeError);
});

test("the cut stays one radius from the axis under scale, tilt and reflection", (): void => {
  for (const humerus of [[3, -4, 3], [-3, -4, 3], [3, -4, -3], [0, -4, 3], [0, -1, 0]] as const)
    for (const radius of [10, 40]) {
      const input: IAutoMovieHumanArmRootOval.IInput = root(humerus, radius);
      const oval: IAutoMovieHumanDeltoidCap.IOval | null = AutoMovieHumanArmRootOval.at(input, 50);
      assert.ok(oval);
      const [dx, dy, dz] = humerus;
      const norm: number = Math.hypot(dx, dy, dz);
      for (let i: number = 0; i < 64; ++i) {
        const t: number = i * Math.PI / 32;
        const x: number = oval.x + oval.halfChord * Math.cos(t) + oval.skew * Math.sin(t) - input.glenohumeral[0];
        const y: number = 50 - input.glenohumeral[1];
        const z: number = oval.z + oval.rz * Math.sin(t) - input.glenohumeral[2];
        const distance: number = Math.hypot(y * dz - z * dy, z * dx - x * dz, x * dy - y * dx) / norm;
        near(distance, radius);
      }
      // A level cut projects onto the circular normal section by cosine.
      near(oval.halfChord * oval.rz * Math.abs(dy) / norm, radius * radius);
      near(Math.hypot(oval.halfChord, oval.skew), oval.rx);
      for (const sign of [-1, 1]) {
        const support: number = Math.hypot(oval.halfChord, oval.skew + sign * oval.rz);
        near(support, radius * Math.hypot(Math.SQRT2, (dx + sign * dz) / dy));
      }
    }
});

test("the outer arc touches the tilted cylinder with its own normal curvature", (): void => {
  const input: IAutoMovieHumanArmRootOval.IInput = root([3, -4, 3], 20);
  const oval: IAutoMovieHumanDeltoidCap.IOval | null = AutoMovieHumanArmRootOval.at(input, 80);
  assert.ok(oval);
  const section: IAutoMovieHumanTrunkSection = {
    y: 80, width: 105, middle: 0, front: 90, back: -90, squareFront: 2, squareBack: 2,
    anterior: 0.8, posterior: 0.8,
    foldFront: (): [number, number, number] => [0, 0, 0],
    foldBack: (): [number, number, number] => [0, 0, 0],
  };
  const arc: IAutoMovieHumanArmRootArc = AutoMovieHumanArmRootArc.create(
    section, oval, AutoMovieHumanArmRootOval.outline(input, 80).value, 0,
  );
  const [, lateral] = arc.guides;
  // Project +Z onto the plane normal to (3,-4,3). Its support
  // touches at a forward offset of 9 mm, with a 25 mm lateral span.
  near(lateral.point[0]!, input.glenohumeral[0] + 9);
  near(lateral.point[1]!, input.glenohumeral[2] + 25);
  assert.deepEqual(lateral.tangent, [-1, 0]);
  // The determinant of the radius-scaled support tensor is R⁴ / cos²(tilt).
  near(lateral.curvature[1]!, -25 * 25 * 25 * 16 / (20 * 20 * 20 * 20 * 34));
});

test("the cap continues the complete tilted ellipse with a common first derivative", (): void => {
  const input: IAutoMovieHumanArmRootOval.IInput = root([3, -4, 3], 20);
  const h: number = 0.001;
  const before: IAutoMovieHumanDeltoidCap.IOval | null = AutoMovieHumanArmRootOval.at(input, 80 - h);
  const join: IAutoMovieHumanDeltoidCap.IOval | null = AutoMovieHumanArmRootOval.at(input, 80);
  const after: IAutoMovieHumanDeltoidCap.IOval | null = AutoMovieHumanArmRootOval.at(input, 80 + h);
  assert.ok(before && join && after);
  for (const key of ["x", "z", "rx", "rz", "halfChord", "skew"] as const)
    near((after[key] - join[key]) / h, (join[key] - before[key]) / h, 1e-7);
  near(after.z + after.rz, input.cap.at(80 + h).value);
  assert.equal(AutoMovieHumanArmRootOval.at(input, input.cap.to), null);
});

function root(
  humerus: readonly [number, number, number],
  radius: number,
): IAutoMovieHumanArmRootOval.IInput {
  const glenohumeral: AutoMovieVector3Tuple = [5, 80, 120];
  const cap: IAutoMovieHumanShoulderOutline = AutoMovieHumanShoulderCap.create(
    { value: 130, slope: -1, curvature: 0 }, 115, { y: 80, z: 120, radius, humerus },
  );
  return { glenohumeral, radius, humerus, cap };
}

function near(actual: number, expected: number, tolerance: number = 1e-10): void {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} differs from ${expected}`);
}
