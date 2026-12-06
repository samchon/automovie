import type { AutoMovieVector3Tuple, IAutoMovieHumanJointTransition } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { HUMAN_JOINT_TRANSITION_SECTORS } from "./HUMAN_JOINT_TRANSITION_SECTORS";
import { humanJointTransitionEvaluate } from "./humanJointTransitionEvaluate";
import { humanJointTransitionMeasure } from "./humanJointTransitionMeasure";

const TOLERANCE: number = 1e-12;

describe("humanJointTransitionMeasure", () => {
  test("charts the joint's plane with an orthonormal (u, v) square to the normal", () => {
    const normals: AutoMovieVector3Tuple[] = [[0, 1, 0], [1, 0, 0], [0.6, 0.8, 0]];
    for (const normal of normals) {
      const { u, v } = humanJointTransitionMeasure(measure(ring(0.1), normal, 0.001, 1));
      const dot = (a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): number =>
        a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
      near(dot(u, u), 1);
      near(dot(v, v), 1);
      near(dot(u, v), 0);
      near(dot(u, normal), 0);
      near(dot(v, normal), 0);
    }
  });

  test("gives a round joint a constant half width that grows in proportion to its radius", () => {
    const small = humanJointTransitionMeasure(measure(ring(0.05), [0, 1, 0], 1e-6, 1));
    const large = humanJointTransitionMeasure(measure(ring(0.1), [0, 1, 0], 1e-6, 1));
    for (let k: number = 0; k < 36; k++) {
      const phi: number = (2 * Math.PI * k) / 36;
      near(humanJointTransitionEvaluate(small.terms, phi), small.terms[0]);
    }
    near(large.terms[0], 2 * small.terms[0]);
    near(small.most, small.terms[0]);
  });

  test("covers every sector's need with the two-harmonic profile", () => {
    // A lopsided section: one sector reaches four times farther.
    const points: number[] = [...ring(0.05)];
    points.push(0.2, 0, 0);
    const sectors = humanJointTransitionMeasure(measure(Float64Array.from(points), [0, 1, 0], 1e-6, 1));
    const far: number = humanJointTransitionMeasure(measure(Float64Array.from([0.2, 0, 0]), [0, 1, 0], 1e-6, 1)).terms[0];
    // The farthest sector's half is reached somewhere on its arc.
    let peak: number = 0;
    for (let k: number = 0; k < 360; k++)
      peak = Math.max(peak, humanJointTransitionEvaluate(sectors.terms, (2 * Math.PI * k) / 360));
    assert.ok(peak >= far - 1e-9, `${peak} vs ${far}`);
  });

  test("falls back to the least half without held skin and caps it at the most", () => {
    const empty = humanJointTransitionMeasure({ ...measure(ring(0.1), [0, 1, 0], 0.002, 1), held: () => false });
    for (const harmonic of empty.terms.slice(1)) near(harmonic, 0);
    near(empty.terms[0], 0.002);
    near(empty.most, 0.002);
    const capped = humanJointTransitionMeasure(measure(ring(10), [0, 1, 0], 0.001, 0.004));
    near(capped.most, 0.004);
    near(capped.terms[0], 0.004);
  });
});

function ring(radius: number): Float64Array {
  const out: number[] = [];
  for (let k: number = 0; k < 4 * HUMAN_JOINT_TRANSITION_SECTORS; k++) {
    const phi: number = (2 * Math.PI * (k + 0.5)) / (4 * HUMAN_JOINT_TRANSITION_SECTORS);
    out.push(radius * Math.cos(phi), 0, radius * Math.sin(phi));
  }
  return Float64Array.from(out);
}

function measure(
  points: Float64Array,
  normal: AutoMovieVector3Tuple,
  least: number,
  most: number,
): IAutoMovieHumanJointTransition.IMeasure {
  return { points, held: () => true, at: [0, 0, 0], normal, turn: Math.PI / 2, least, most };
}

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) <= TOLERANCE * Math.max(1, Math.abs(expected)), `${actual} vs ${expected}`);
}
