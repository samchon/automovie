import type {
  IAutoMovieQuaternion,
  IAutoMovieRigSolid,
  IAutoMovieRigSurface,
  IAutoMovieSurfacePlace,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { metresOfShare } from "./metresOfShare";

const HALF: number = Math.SQRT1_2;
const ORIGIN = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } as const;
/** A box, a cylinder or a capsule whose centre lies beside the site along `+X`. */
const moved = (x: number, rotation: IAutoMovieQuaternion = ORIGIN.rotation) => ({ position: { x, y: 0, z: 0 }, rotation });

const patch = (corners: readonly (readonly [number, number])[]): IAutoMovieRigSurface => ({ type: "patch", outline: corners.map(([x, z]) => ({ x, z })) });
const onSolid: IAutoMovieRigSurface = { type: "solid", solid: "one" };

/** Require the metres that the shares stand for, or none. */
function check(
  surface: IAutoMovieRigSurface,
  solid: IAutoMovieRigSolid | null,
  shares: readonly [along: number, across: number],
  metres: readonly [along: number, across: number] | null,
): void {
  const found: IAutoMovieSurfacePlace | null = metresOfShare(surface, solid, { along: shares[0], across: shares[1], unit: "share" });
  if (metres === null) return assert.equal(found, null, `${shares}`);
  assert.ok(found !== null, `${shares}`);
  assert.equal(found.unit, undefined);
  assert.ok(Math.abs(found.along - metres[0]) < 1e-12 && Math.abs(found.across! - metres[1]) < 1e-12, `${shares}: ${found.along}, ${found.across}`);
}

describe("The metres of a place whose numbers are shares of its surface", (): void => {
  test("leave a place in metres as it is", (): void => {
    for (const place of [{ along: 2 }, { along: 2, across: -3, unit: "metre" }] as const)
      assert.equal(metresOfShare({ type: "point" }, null, place), place);
  });

  test("count from the point of an open line nearest to the site to either end", (): void => {
    const line: IAutoMovieRigSurface = { type: "line", closed: false, radius: 0, points: [{ x: -0.2, y: 0, z: 0 }, { x: 0.6, y: 0, z: 0 }] };
    check(line, null, [1, 0], [0.6, 0]);
    check(line, null, [-1, 0], [-0.2, 0]);
    // Only the way along the line counts.
    check(line, null, [0.5, 1], [0.3, 0]);
    check({ ...line, closed: true }, null, [0.5, 0], null);
    check({ ...line, closed: true }, null, [0, 0], [0, 0]);
  });

  test("end where a ray from the site first leaves an outline, on each side of each axis", (): void => {
    const rectangle: IAutoMovieRigSurface = patch([[-0.1, -0.2], [0.3, -0.2], [0.3, 0.5], [-0.1, 0.5]]);
    check(rectangle, null, [1, 1], [0.3, 0.5]);
    check(rectangle, null, [-1, -0.5], [-0.1, -0.1]);
    // Beyond the notch of a U lies more surface, which the way does not reach without leaving.
    check(patch([[-0.1, -0.1], [0.5, -0.1], [0.5, 0.1], [0.4, 0.1], [0.4, -0.05], [0.2, -0.05], [0.2, 0.1], [-0.1, 0.1]]), null, [1, 0], [0.2, 0]);
  });

  test("end on the faces of a box as it is turned", (): void => {
    const box = (rotation: IAutoMovieQuaternion = ORIGIN.rotation): IAutoMovieRigSolid => ({ kind: "box", id: "one", material: "steel", halfExtents: { x: 0.5, y: 0.1, z: 0.3 }, transform: moved(0.2, rotation) });
    check(onSolid, box(), [1, 1], [0.7, 0.3]);
    check(onSolid, box(), [-1, -1], [-0.3, -0.3]);
    // A quarter turn about +Y lays the short side along X.
    check(onSolid, box({ x: 0, y: HALF, z: 0, w: HALF }), [1, 1], [0.5, 0.5]);
  });

  test("end at the rim of a flat end and at the ends of a round side, which goes on around", (): void => {
    const cylinder: IAutoMovieRigSolid = { kind: "cylinder", id: "one", material: "steel", radius: 0.5, halfLength: 0.1, transform: moved(0.2) };
    check(onSolid, cylinder, [1, 1], [0.7, Math.sqrt(0.5 * 0.5 - 0.2 * 0.2)]);
    check(onSolid, cylinder, [-1, 0], [-0.3, 0]);
    // A quarter turn about +Z lays the axis along X.
    const capsule: IAutoMovieRigSolid = { kind: "capsule", id: "one", material: "steel", radius: 0.05, halfLength: 0.4, transform: moved(0.1, { x: 0, y: 0, z: HALF, w: HALF }) };
    check(onSolid, capsule, [1, 0], [0.5, 0]);
    check(onSolid, capsule, [-1, 0], [-0.3, 0]);
    check(onSolid, capsule, [0, 1], null);
  });

  test("are none on a surface without an end that way", (): void => {
    check({ type: "point" }, null, [1, 0], null);
    check(onSolid, null, [1, 0], null);
    check(onSolid, { kind: "sphere", id: "one", material: "steel", radius: 0.5, transform: moved(0) }, [1, 0], null);
  });
});
