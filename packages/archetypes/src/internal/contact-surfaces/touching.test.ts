import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelJointTravel,
  IAutoMovieModelSite,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { touching } from "./touching";

type Site = IAutoMovieModelDeclaration.INode<IAutoMovieModelSite, string>;
type Joint = IAutoMovieModelDeclaration.INode<IAutoMovieModelJointTravel, string>;

const at = { part: null } as const;

/** The one site of a model that lists nothing else. */
function touched(site: Site): Site {
  const [only] = touching<readonly Site[]>([site]);
  assert.ok(only !== undefined);
  return only;
}

/** How far the corners of a patch lie from its middle, or `null` for a line. */
function reaches(site: Site): readonly number[] | null {
  const surface = site.surface;
  assert.ok(surface !== undefined && "type" in surface);
  if (surface.type !== "patch") return null;
  return surface.outline.map(({ x, z }) => {
    assert.ok(typeof x === "number" && typeof z === "number");
    return Math.hypot(x, z);
  });
}

test("a handle touches along its length with its own thickness", (): void => {
  const { surface } = touched({
    id: "grip", kind: "handle", symmetry: "none", at, length: 0.12, aperture: 0.04,
  });
  assert.deepEqual(surface, {
    type: "line",
    points: [{ x: -0.06, y: 0, z: 0 }, { x: 0.06, y: 0, z: 0 }],
    closed: false,
    radius: 0.02,
  });
});

test("a face lies about its anchor and a seat behind its front edge", (): void => {
  const face = { id: "face", at, width: 0.4, depth: 0.2 } as const;
  assert.deepEqual(touched({ ...face, kind: "surface" }).surface, {
    type: "patch",
    outline: [{ x: -0.2, z: -0.1 }, { x: 0.2, z: -0.1 }, { x: 0.2, z: 0.1 }, { x: -0.2, z: 0.1 }],
  });
  assert.deepEqual(touched({ ...face, kind: "seat" }).surface, {
    type: "patch",
    outline: [{ x: -0.2, z: -0.2 }, { x: 0.2, z: -0.2 }, { x: 0.2, z: 0 }, { x: -0.2, z: 0 }],
  });
});

test("a round face keeps its radius at every corner and a wheel closes its rim", (): void => {
  const corners = reaches(touched({ id: "bore", kind: "socket", at, radius: 0.03 }));
  assert.ok(corners !== null && corners.length > 2);
  for (const corner of corners) assert.ok(Math.abs(corner - 0.03) <= 1e-15);
  const [wheel] = touching<readonly Joint[]>([
    { id: "rim", kind: "wheel", at, radius: 0.2, aperture: 0.03, travel: 90, carries: ["rim"], rides: null },
  ]);
  const surface = wheel?.surface;
  assert.ok(surface !== undefined && "type" in surface && surface.type === "line");
  assert.equal(surface.closed, true);
  assert.equal(surface.radius, 0.015);
});

test("a size that depends on a dimension stays an expression of it", (): void => {
  const { surface } = touched({
    id: "grip", kind: "bar", symmetry: "round", at, length: { dimension: "span" }, radius: { dimension: "round" },
  });
  assert.ok(surface !== undefined && "type" in surface && surface.type === "line");
  assert.deepEqual(surface.radius, { dimension: "round" });
  assert.ok(JSON.stringify(surface.points).includes('"span"'));
});

test("only a round contact leaves a turn open", (): void => {
  const bar = { id: "bar", kind: "bar", at, length: 1, aperture: 0.03 } as const;
  assert.deepEqual(touched({ ...bar, symmetry: "round" }).holds, { turnX: { type: "open" } });
  assert.equal(touched({ ...bar, symmetry: "half" }).holds, undefined);
  assert.equal(touched({ ...bar, symmetry: "none" }).holds, undefined);
  assert.deepEqual(
    touched({ id: "top", kind: "surface", symmetry: "round", at, width: 1, depth: 1 }).holds,
    { turnY: { type: "open" } },
  );
});

test("what an author states stays, and stating it twice changes nothing", (): void => {
  const own: Site = {
    id: "own", kind: "bar", symmetry: "round", at, length: 1, surface: { type: "point" },
  };
  assert.deepEqual(touched(own), own);
  const bar: Site = { id: "bar", kind: "bar", symmetry: "round", at, length: 1, aperture: 0.03 };
  assert.deepEqual(touched(touched(bar)), touched(bar));
});

test("a size that only the compiler reads leaves the surface unstated", (): void => {
  const sites: readonly Site[] = [
    { id: "point", kind: "surface", at },
    { id: "part", kind: "surface", at, width: { part: "top" }, depth: 0.1 },
    { id: "face", kind: "surface", at, outline: "face", width: 1, depth: 1 },
    { id: "thick", kind: "handle", at, length: 1, aperture: { through: "rail" } },
    { id: "way", kind: "aperture", at, width: 1, height: 2 },
  ];
  for (const site of touching(sites)) assert.equal(site.surface, undefined, site.id);
});

test("a joint states the face that is pressed and stays as it is without one", (): void => {
  const joint = { id: "press", travel: 0.01, carries: ["key"], at: { part: "key" }, rides: null } as const;
  const [plain, sized] = touching<readonly Joint[]>([
    { ...joint, kind: "button", symmetry: "round" },
    { ...joint, kind: "button", radius: 0.01 },
  ]);
  assert.deepEqual(plain, { ...joint, kind: "button", symmetry: "round" });
  assert.equal(sized?.surface !== undefined && "type" in sized.surface && sized.surface.type, "patch");
});
