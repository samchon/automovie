import {
  AutoMovieGeometryMatrix4,
  AutoMovieGeometryQuaternion,
} from "@automovie/geometry";
import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { ISplitNodeMatrix } from "./ISplitNodeMatrix";
import { splitNodeMatrix } from "./splitNodeMatrix";

function near(actual: object, wanted: object): void {
  for (const [key, value] of Object.entries(wanted))
    assert.ok(Math.abs((actual as Record<string, number>)[key]! - value) < 1e-6, key);
}

describe("splitNodeMatrix", (): void => {
  const at: IAutoMovieVector3 = { x: 1, y: 2, z: 3 };
  const turn: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(30);

  test("gives back the parts of a composed matrix stored as float", (): void => {
    const scale: IAutoMovieVector3 = { x: 2, y: 2, z: 2 };
    const split: ISplitNodeMatrix = splitNodeMatrix(
      AutoMovieGeometryMatrix4.compose(at, turn, scale).map(Math.fround),
    );
    assert.equal(split.exact, true);
    near(split.transform.translation, at);
    near(split.transform.rotation, turn);
    near(split.transform.scale, scale);
  });

  test("states a mirror as a negative X scale that rebuilds the matrix", (): void => {
    // A mirror in Y equals a mirror in X with a half turn about Z.
    const matrix: number[] = AutoMovieGeometryMatrix4.compose(at, turn, { x: 2, y: -3, z: 4 });
    const { transform, exact }: ISplitNodeMatrix = splitNodeMatrix(matrix);
    assert.equal(exact, true);
    near(transform.scale, { x: -2, y: 3, z: 4 });
    const rebuilt: number[] = AutoMovieGeometryMatrix4.compose(transform.translation, transform.rotation, transform.scale);
    for (const [place, value] of matrix.entries()) assert.ok(Math.abs(rebuilt[place]! - value) < 1e-12);
  });

  test("reads a flattened axis as a zero scale", (): void => {
    const { transform, exact }: ISplitNodeMatrix = splitNodeMatrix(
      AutoMovieGeometryMatrix4.compose(at, turn, { x: 2, y: 0, z: 4 }),
    );
    assert.equal(exact, true);
    near(transform.scale, { x: 2, y: 0, z: 4 });
  });

  test("reports a shear and a projective row as inexact", (): void => {
    const identity: number[] = AutoMovieGeometryMatrix4.identity();
    const sheared: number[] = [...identity];
    sheared[4] = 0.5;
    assert.equal(splitNodeMatrix(sheared).exact, false);
    const projective: number[] = [...identity];
    projective[3] = 0.5;
    assert.equal(splitNodeMatrix(projective).exact, false);
    assert.equal(splitNodeMatrix(identity).exact, true);
  });
});
