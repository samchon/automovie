import type { IAutoMovieMesh, IAutoMovieWallOpening } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { buildWall } from "./buildWall";

// Signed volume; positive when every triangle winds counter-clockwise from outside.
function signedVolume(mesh: IAutoMovieMesh): number {
  const p = (i: number): number[] => mesh.positions.slice(3 * i, 3 * i + 3);
  let six: number = 0;
  for (let t: number = 0; t < mesh.indices!.length; t += 3) {
    const [a, b, c] = [p(mesh.indices![t]!), p(mesh.indices![t + 1]!), p(mesh.indices![t + 2]!)];
    six += a[0]! * (b[1]! * c[2]! - b[2]! * c[1]!) - a[1]! * (b[0]! * c[2]! - b[2]! * c[0]!) + a[2]! * (b[0]! * c[1]! - b[1]! * c[0]!);
  }
  return six / 6;
}

const opening = (id: string, x: number, y: number, width: number, height: number): IAutoMovieWallOpening => ({ id, x, y, width, height });

describe("buildWall", (): void => {
  test("builds a solid wall as one centred outward box", (): void => {
    const mesh: IAutoMovieMesh = buildWall({ width: 4, height: 3, depth: 0.2, openings: [] });
    assert.equal(mesh.positions.length, 24 * 3);
    assert.equal(mesh.indices!.length, 36);
    assert.ok(Math.abs(signedVolume(mesh) - 2.4) < 1e-12, `volume ${signedVolume(mesh)}`);
    const xs: number[] = mesh.positions.filter((_: number, at: number): boolean => at % 3 === 0);
    assert.deepEqual([Math.min(...xs), Math.max(...xs)], [-2, 2]);
    assert.equal(mesh.uvs, null);
  });

  test("cuts a window into eight standing cells with reveal faces only around the hole", (): void => {
    const mesh: IAutoMovieMesh = buildWall({ width: 4, height: 3, depth: 0.2, openings: [opening("window", 1, 1, 2, 1)] });
    // 8 cells x 2 depth faces, 12 outer edge faces and 4 reveal faces.
    assert.equal(mesh.indices!.length, (16 + 12 + 4) * 6);
    assert.ok(Math.abs(signedVolume(mesh) - 2) < 1e-12, `volume ${signedVolume(mesh)}`);
  });

  test("refuses bad dimensions, repeated ids, escaping, overlapping, total and pinching openings", (): void => {
    const wall = (openings: IAutoMovieWallOpening[]) => (): IAutoMovieMesh => buildWall({ width: 3, height: 3, depth: 0.2, openings });
    assert.throws(() => buildWall({ width: 0, height: 3, depth: 0.2, openings: [] }), /^Error: wall width must be > 0$/);
    assert.throws(wall([opening("a", 0, 0, 0, 1)]), /^Error: wall opening\[0\] width must be > 0$/);
    assert.throws(wall([opening("a", 0, 0, 1, 1), opening("a", 2, 2, 1, 1)]), /^Error: wall opening id "a" must be unique$/);
    assert.throws(wall([opening("a", 2.5, 0, 1, 1)]), /^Error: wall opening "a" must stay inside the wall$/);
    assert.throws(wall([opening("a", 0, 0, 2, 2), opening("b", 1, 1, 2, 2)]), /^Error: wall openings "a" and "b" overlap$/);
    assert.throws(wall([opening("a", 0, 0, 3, 3)]), /^Error: wall openings remove the entire wall$/);
    assert.throws(wall([opening("a", 0, 0, 1, 1), opening("b", 1, 1, 1, 1)]), /^Error: wall openings meet at \(1, 1\) and pinch the wall to a line$/);
  });

  test("lets openings share an edge", (): void => {
    const mesh: IAutoMovieMesh = buildWall({ width: 3, height: 3, depth: 1, openings: [opening("a", 0, 0, 1, 1), opening("b", 1, 0, 1, 1)] });
    assert.ok(Math.abs(signedVolume(mesh) - 7) < 1e-12, `volume ${signedVolume(mesh)}`);
  });
});
