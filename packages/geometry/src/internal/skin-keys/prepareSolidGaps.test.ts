import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { buildRayHierarchy } from "../spatial-search/buildRayHierarchy";
import { prepareNearestSurfaceSearch } from "../surface-tree/prepareNearestSurfaceSearch";
import { prepareSolidGaps } from "./prepareSolidGaps";

/** Four faces round the middle of a square of 2 m, which faces up. */
const FAN = {
  places: [-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0, 0, 0, 0],
  faces: [0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4],
};
/** A roof along `y` that falls by 45 degrees to both sides and faces up. */
const ROOF = {
  places: [-1, -1, -1, 0, -1, 0, 1, -1, -1, -1, 1, -1, 0, 1, 0, 1, 1, -1],
  faces: [0, 1, 4, 0, 4, 3, 1, 2, 5, 1, 5, 4],
};
/** A height of the solid over the cloth, metres. */
const HIGH: number = 0.02;

/** Prepare one face over some cloth. The answer takes the settled places of both. */
function prepare(
  { places, faces }: { readonly places: readonly number[]; readonly faces: readonly number[] },
  solid: readonly number[],
): (cloth: readonly number[], moved?: readonly number[]) => number {
  const positions: number[] = [...places, ...solid];
  const first: number = places.length / 3;
  const measure = prepareSolidGaps(
    positions, faces, prepareNearestSurfaceSearch(buildRayHierarchy(positions, faces)),
  )([first, first + 1, first + 2]);
  return (cloth, moved = solid): number => measure(Float64Array.from([...cloth, ...moved]));
}

function close(actual: number, expected: number, reason?: string): void {
  assert.ok(Math.abs(actual - expected) < 1e-12, `${reason ?? "gap"}: ${actual} against ${expected}`);
}

/** Turn by the triangle 3, 4, 5 about `x` and by the one of 5, 12, 13 about `z`, then move. */
function carry(places: readonly number[]): number[] {
  const out: number[] = [];
  for (let at: number = 0; at < places.length; at += 3) {
    const [x, y, z]: readonly number[] = places.slice(at, at + 3);
    const across: number = 0.8 * y! - 0.6 * z!;
    out.push((5 * x! - 12 * across) / 13 + 2, (12 * x! + 5 * across) / 13 - 3, 0.6 * y! + 0.8 * z! + 1);
  }
  return out;
}

describe("prepareSolidGaps", () => {
  test("cloth that rises under the middle of one large face is measured there", (): void => {
    const solid: number[] = [-0.6, -0.4, HIGH, 0.6, -0.4, HIGH, 0, 0.6, HIGH];
    const gap = prepare(FAN, solid);
    assert.equal(gap(FAN.places), 0);
    for (const rise of [0.01, -0.01]) {
      const cloth: number[] = [...FAN.places];
      cloth[14] = rise;
      // Each face now climbs by `rise` over 1 m. The corners of the solid see less than half of it.
      close(gap(cloth), Math.abs((HIGH - rise) / Math.sqrt(1 + rise * rise) - HIGH), `${rise}`);
    }
  });

  test("a solid across a fold is measured on both sides of it, over and under it", (): void => {
    // Its corners lie 4 mm beside the fold and 20 mm over or under it. Over the fold no
    // perpendicular from the solid meets either face.
    const solid = (z: number): number[] => [-0.004, -0.3, z, 0.004, -0.3, z, 0.004, 0.3, z];
    const flat: number[] = ROOF.places.map((value, at) => at % 3 === 2 ? 0 : value);
    // `x` beside the fold the height over the plane is `(z + x) / sqrt(2)`, and then `z`. So the
    // change is greatest at the fold for a solid over it, and at a corner for one under it.
    close(prepare(ROOF, solid(HIGH))(flat), HIGH - 0.02 / Math.SQRT2, "over");
    close(prepare(ROOF, solid(-HIGH))(flat), 0.02 - 0.016 / Math.SQRT2, "under");
  });

  test("copies of the cloth's vertices along a seam change nothing", (): void => {
    const apart = (places: readonly number[]): number[] =>
      ROOF.faces.flatMap((vertex) => places.slice(3 * vertex, 3 * vertex + 3));
    const solid: number[] = [-0.004, -0.3, HIGH, 0.004, -0.3, HIGH, 0.004, 0.3, HIGH];
    const flat: number[] = ROOF.places.map((value, at) => at % 3 === 2 ? 0 : value);
    const seamed = { places: apart(ROOF.places), faces: ROOF.faces.map((_, corner) => corner) };
    close(prepare(seamed, solid)(apart(flat)), HIGH - 0.02 / Math.SQRT2);
  });

  test("a solid that leaves the cloth is off by its way", (): void => {
    const solid: number[] = [-0.6, -0.4, HIGH, 0.6, -0.4, HIGH, 0, 0.6, HIGH];
    const gap = prepare(FAN, solid);
    for (const way of [-0.05, -0.001, 0.000999, 0.001, 0.001001])
      close(gap(FAN.places, solid.map((value, at) => at % 3 === 2 ? value + way : value)), Math.abs(way), `${way}`);
  });

  test("cloth that stretches in its plane and a common motion keep every distance", (): void => {
    const solid: number[] = [-0.6, -0.4, HIGH, 0.6, -0.4, HIGH, 0, 0.6, HIGH];
    close(prepare(FAN, solid)(FAN.places.map((value, at) => at % 3 === 0 ? 2 * value : value)), 0, "stretch");
    close(prepare(ROOF, solid)(carry(ROOF.places), carry(solid)), 0, "motion");
  });

  test("cloth on the far side of a body is not read", (): void => {
    // A tube along `y` with four sides that face outwards. Only the bottom goes down.
    const ring: readonly (readonly [number, number])[] = [[-1, 0], [1, 0], [1, -1], [-1, -1]];
    const tube = (bottom: number): number[] => [-1, 1].flatMap((y) =>
      ring.flatMap(([x, z]) => [x, y, z < 0 ? bottom : z]));
    const faces: number[] = ring.flatMap((_, from) => {
      const to: number = (from + 1) % 4;
      return [from, to, to + 4, from, to + 4, from + 4];
    });
    const gap = prepare({ places: tube(-1), faces }, [-0.4, -0.4, HIGH, 0.4, -0.4, HIGH, 0, 0.4, HIGH]);
    close(gap(tube(-1.5)), 0);
  });

  test("a part of the solid beyond the border of the cloth is left out", (): void => {
    const solid: number[] = [0.9, -0.2, HIGH, 1.5, 0, HIGH, 0.9, 0.2, HIGH];
    // The far corner rises by 30 mm. At the border, a sixth of the way there, that makes 5 mm.
    const moved: number[] = solid.map((value, at) => at === 5 ? value + 0.03 : value);
    close(prepare(FAN, solid)(FAN.places, moved), 0.005);
  });

  test("cloth that a pose presses to a line is off by no less than the solid is from it", (): void => {
    const solid: number[] = [-0.4, -0.4, HIGH, 0.4, -0.4, HIGH, 0, 0.4, HIGH];
    const gap = prepare(FAN, solid);
    const press = (share: number): number[] => FAN.places.map((value, at) => at % 3 === 1 ? share * value : value);
    // As long as the cloth has an area it keeps its plane, and with it the distance.
    close(gap(press(1e-3)), 0, "narrow");
    // Then it is the line `y = z = 0`, and the solid reaches 0.4 m beside it.
    const change: number = gap(press(0));
    assert.ok(change >= Math.hypot(0.4, HIGH) - HIGH, `${change}`);
    // No two places lie farther apart than the ends of the cloth and the solid.
    assert.ok(change <= Math.hypot(1.4, 0.4, HIGH) + HIGH, `${change}`);
  });

  test("a face without area at rest is passed over to its neighbours", (): void => {
    // Lines from the corners to the middle, listed first and right under the corners of the solid.
    const cloth = { places: FAN.places, faces: [0, 4, 4, 1, 4, 4, 2, 4, 4, ...FAN.faces] };
    const gap = prepare(cloth, [-0.4, -0.4, HIGH, 0.4, -0.4, HIGH, 0.4, 0.4, HIGH]);
    const risen: number[] = [...FAN.places];
    risen[14] = 0.01;
    close(gap(risen), HIGH - 0.01 / Math.sqrt(1.0001));
  });
});
