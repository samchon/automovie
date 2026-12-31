import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  IAutoMovieRigSite,
  IAutoMovieRigSolid,
  IAutoMovieRigSurface,
  IAutoMovieRigidTransform,
  IAutoMovieSurfacePlace,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { placeOnSurface } from "./placeOnSurface";

const still = { x: 0, y: 0, z: 0, w: 1 } as const;
/** A box of 1 × 0.2 × 0.6 m whose centre lies 0.2 m from the link along `+X`. */
const box: IAutoMovieRigSolid = {
  kind: "box", id: "one", material: "steel", halfExtents: { x: 0.5, y: 0.1, z: 0.3 },
  transform: { position: { x: 0.2, y: 0, z: 0 }, rotation: still },
};
const layout = {
  rig: { links: [{ solids: [box] }] },
  names: { solids: new Map([["one", { link: 0, index: 0 }]]) },
} as unknown as AutoMovieGeometryRigReadingOperations.IRigLayout;

/** Place on a surface of a site that stands on top of the box. */
function place(surface: IAutoMovieRigSurface, stated: IAutoMovieSurfacePlace) {
  const report = AutoMovieGeometryRigReadingOperations.openReport();
  const site: IAutoMovieRigSite = { id: "grip", on: { type: "link", id: "link", frame: { position: { x: 0, y: 0.1, z: 0 }, rotation: still } }, surface };
  const found: IAutoMovieRigidTransform | null = placeOnSurface(layout, report, ["at"], site, stated);
  return { found, errors: report.errors.map(({ kind, reason }) => ({ kind, reason })) };
}

function reaches(surface: IAutoMovieRigSurface, stated: IAutoMovieSurfacePlace, x: number, z: number): void {
  const { found, errors } = place(surface, stated);
  assert.deepEqual(errors, []);
  assert.ok(found !== null);
  assert.ok(Math.abs(found.position.x - x) < 1e-12 && Math.abs(found.position.z - z) < 1e-12, `${found.position.x}, ${found.position.z}`);
}

const line: IAutoMovieRigSurface = { type: "line", closed: false, radius: 0, points: [{ x: -0.2, y: 0, z: 0 }, { x: 0.6, y: 0, z: 0 }] };
const patch: IAutoMovieRigSurface = { type: "patch", outline: [{ x: -0.1, z: -0.2 }, { x: 0.3, z: -0.2 }, { x: 0.3, z: 0.5 }, { x: -0.1, z: 0.5 }] };

describe("A place on a surface that is stated as shares of it", (): void => {
  test("is taken along a line, a patch and a face in metres that the surface gives", (): void => {
    // Half of the 0.6 m that lie ahead of the site on the line.
    reaches(line, { along: 0.5, unit: "share" }, 0.3, 0);
    // Half of the 0.3 m and of the 0.5 m to the edges of the outline.
    reaches(patch, { along: 0.5, across: 0.5, unit: "share" }, 0.15, 0.25);
    // The face ends 0.7 m ahead of the site, not the 0.5 m of half the box.
    reaches({ type: "solid", solid: "one" }, { along: 0.5, unit: "share" }, 0.35, 0);
  });

  test("lies beyond the surface where the share is more than one", (): void => {
    const { found, errors } = place({ type: "solid", solid: "one" }, { along: 1.5, unit: "share" });
    assert.equal(found, null);
    assert.deepEqual(errors.map(({ kind }) => kind), ["range"]);
  });

  test("is refused where the surface gives no end that way", (): void => {
    const { found, errors } = place({ ...line, closed: true }, { along: 0.5, unit: "share" });
    assert.equal(found, null);
    assert.deepEqual(errors, [{ kind: "unsupported", reason: `The surface of "grip" gives no end that way, so it has no share.` }]);
    // A single point has no share and no room for metres either.
    assert.deepEqual(place({ type: "point" }, { along: 0.5, unit: "share" }).errors, [{ kind: "unsupported", reason: `"grip" is a single point.` }]);
  });

  test("is the site itself at shares of zero on every surface", (): void => {
    for (const surface of [line, patch, { type: "point" } as const])
      assert.equal(place(surface, { along: 0, unit: "share" }).found, AutoMovieGeometryRigReadingOperations.IDENTITY);
  });
});
