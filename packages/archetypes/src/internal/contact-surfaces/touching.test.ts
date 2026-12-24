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
const moves = { travel: 1, carries: ["key"], rides: null } as const;

/** The one site of a model that lists nothing else. */
function touched(site: Site): Site {
  const [only] = touching<readonly Site[]>([site]);
  assert.ok(only !== undefined);
  return only;
}

/** The one joint of a model that lists nothing else. */
function pressed(joint: Joint): Joint {
  const [only] = touching<readonly Joint[]>([joint]);
  assert.ok(only !== undefined);
  return only;
}

/** How far each corner of a flat face lies from the origin of its contact. */
function reaches(surface: Site["surface"] | Joint["surface"]): readonly number[] {
  assert.ok(surface?.type === "patch");
  return surface.outline.map(({ x, z }) => {
    assert.ok(typeof x === "number" && typeof z === "number");
    return Math.hypot(x, z);
  });
}

test("a handle touches along its length with half its thickness about it", (): void => {
  const grip = { id: "grip", kind: "handle", symmetry: "none", at, length: 0.12 } as const;
  assert.deepEqual(touched({ ...grip, aperture: 0.04 }).surface, { type: "span", length: 0.12, radius: 0.02 });
  assert.deepEqual(touched(grip).surface, { type: "span", length: 0.12 });
});

test("a part gives its own thickness, and two ends give the length", (): void => {
  const to = { part: "far" } as const;
  assert.deepEqual(
    touched({ id: "string", kind: "bar", symmetry: "round", at, to, aperture: { part: "string" } }).surface,
    { type: "span", length: { between: [at, to] }, radius: { part: "string" } },
  );
});

test("a face lies about its anchor and a seat behind its front edge", (): void => {
  const face = { id: "face", at, width: 0.4, depth: 0.2 } as const;
  assert.deepEqual(touched({ ...face, kind: "surface" }).surface, { type: "rectangle", width: 0.4, depth: 0.2 });
  assert.deepEqual(touched({ ...face, kind: "seat" }).surface, {
    type: "patch",
    outline: [{ x: -0.2, z: -0.2 }, { x: 0.2, z: -0.2 }, { x: 0.2, z: 0 }, { x: -0.2, z: 0 }],
  });
});

test("a seat whose width a part gives lies behind its front edge too", (): void => {
  const width = { part: "bench" } as const;
  const { surface, surfaceFrame } = touched({ id: "bench", kind: "seat", at, width, depth: 0.3 });
  assert.deepEqual(surface, { type: "rectangle", width, depth: 0.3 });
  assert.deepEqual(surfaceFrame, {
    position: { x: 0, y: 0, z: -0.15 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  });
});

test("an opening stands on its lower edge, square to its way through", (): void => {
  const { surface, surfaceFrame } = touched({ id: "way", kind: "aperture", at, width: 1, height: 2 });
  assert.deepEqual(surface, { type: "rectangle", width: 1, depth: 2 });
  assert.deepEqual(surfaceFrame?.position, { x: 0, y: 1, z: 0 });
  // The outward normal, +Y of the surface, runs along the way through, +Z of the opening.
  assert.ok(surfaceFrame !== undefined);
  const { x, y, z, w } = surfaceFrame.rotation;
  assert.ok(typeof x === "number" && typeof y === "number" && typeof z === "number" && typeof w === "number");
  assert.ok(Math.abs(2 * (y * z + w * x) - 1) <= 1e-15);
});

test("a round face keeps its radius at every corner and a wheel closes its rim", (): void => {
  const faces = [
    touched({ id: "bore", kind: "socket", at, radius: 0.03 }).surface,
    pressed({ ...moves, id: "press", kind: "button", at, radius: 0.03 }).surface,
  ];
  for (const face of faces) {
    const corners = reaches(face);
    assert.ok(corners.length > 2);
    for (const corner of corners) assert.ok(Math.abs(corner - 0.03) <= 1e-15);
  }
  const { surface } = pressed({ ...moves, id: "rim", kind: "wheel", at, radius: 0.2, aperture: 0.03 });
  assert.ok(surface?.type === "line");
  assert.equal(surface.closed, true);
  assert.equal(surface.radius, 0.015);
});

test("a pedal is a rectangle about its middle", (): void => {
  assert.deepEqual(pressed({ ...moves, id: "foot", kind: "pedal", at, width: 0.1, depth: 0.2 }).surface, {
    type: "patch",
    outline: [{ x: -0.05, z: -0.1 }, { x: 0.05, z: -0.1 }, { x: 0.05, z: 0.1 }, { x: -0.05, z: 0.1 }],
  });
});

test("a size that depends on a dimension stays an expression of it", (): void => {
  const length = { dimension: "span" } as const;
  const radius = { dimension: "round" } as const;
  assert.deepEqual(
    touched({ id: "grip", kind: "bar", symmetry: "round", at, length, radius }).surface,
    { type: "span", length, radius },
  );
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

test("a size that only the compiler measures leaves the surface unstated", (): void => {
  const sites: readonly Site[] = [
    { id: "point", kind: "surface", at },
    { id: "face", kind: "surface", at, outline: "face", width: 1, depth: 1 },
    { id: "wall", kind: "handle", symmetry: "none", at, length: 1, aperture: { through: "rail" } },
    { id: "bench", kind: "seat", at, width: 0.4, depth: { part: "bench" } },
  ];
  for (const site of touching(sites)) assert.equal(site.surface, undefined, site.id);
  const plain: Joint = { ...moves, id: "press", kind: "button", at };
  assert.deepEqual(pressed(plain), plain);
});
