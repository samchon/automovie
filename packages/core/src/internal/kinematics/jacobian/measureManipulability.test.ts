import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCoreQuaternion } from "../../../math/algebra/AutoMovieCoreQuaternion";
import { AutoMovieCoreVector3 } from "../../../math/algebra/AutoMovieCoreVector3";
import type { IJacobianVariable } from "./IJacobianVariable";
import { measureManipulability } from "./measureManipulability";

const X: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const Y: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const Z: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

interface ILimb {
  variables: IJacobianVariable[];
  tip: IAutoMovieVector3;
}

describe("measureManipulability", () => {
  test("one joint scores the length of its weighted column", () => {
    // A lever of 2 m and a turn that counts 0.15 m: sqrt(4 + 0.0225).
    const score = measureManipulability(
      [{ axis: Z, origin: { x: 0, y: 0, z: 0 } }],
      { x: 2, y: 0, z: 0 },
    );
    near(score, Math.sqrt(4.0225), 1e-12);
  });

  test("a straight limb is singular and a bent one is not", () => {
    const straight = limb(0);
    const bent = limb(90);
    assert.ok(measureManipulability(straight.variables, straight.tip) < 1e-9);
    assert.ok(measureManipulability(bent.variables, bent.tip) > 1e-5);
  });

  test("moving and turning the whole limb changes nothing", () => {
    const { variables, tip } = limb(70);
    const turn: IAutoMovieQuaternion = AutoMovieCoreQuaternion.prepareAxisAngle(
      { x: 1, y: 2, z: -0.5 },
    )(47);
    const shift: IAutoMovieVector3 = { x: 3, y: -1, z: 0.4 };
    const carry = (point: IAutoMovieVector3): IAutoMovieVector3 =>
      AutoMovieCoreVector3.add(
        AutoMovieCoreQuaternion.rotateVector(turn, point),
        shift,
      );
    const there = measureManipulability(
      variables.map(({ axis, origin }) => ({
        axis: AutoMovieCoreQuaternion.rotateVector(turn, axis),
        origin: carry(origin),
      })),
      carry(tip),
    );
    const here = measureManipulability(variables, tip);
    near(there / here, 1, 1e-9);
  });
});

/** A shoulder at the origin, an elbow 0.3 m along x and a wrist 0.25 m on. */
function limb(flexion: number): ILimb {
  const bend: IAutoMovieQuaternion = AutoMovieCoreQuaternion.prepareAxisAngle(Z)(flexion);
  const fore: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(bend, X);
  const across: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(bend, Y);
  const shoulder: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const elbow: IAutoMovieVector3 = { x: 0.3, y: 0, z: 0 };
  const wrist: IAutoMovieVector3 = AutoMovieCoreVector3.addScaled(elbow, fore, 0.25);
  return {
    variables: [
      { axis: X, origin: shoulder },
      { axis: Y, origin: shoulder },
      { axis: Z, origin: shoulder },
      { axis: Z, origin: elbow },
      { axis: fore, origin: wrist },
      { axis: across, origin: wrist },
      { axis: Z, origin: wrist },
    ],
    tip: wrist,
  };
}

function near(actual: number, expected: number, tolerance: number): void {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} is not ${expected}`);
}
