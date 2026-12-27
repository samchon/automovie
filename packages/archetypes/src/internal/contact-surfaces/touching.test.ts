import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelJointTravel,
  IAutoMovieModelSite,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { sitting } from "./sitting";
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
  return surface.outline.map(({ x, z }) => Math.hypot(worth(x), worth(z)));
}

/** What a place on a circle is worth, which its author states by an angle in degrees. */
function worth(value: IAutoMovieModelDeclaration.IBind<number, string>): number {
  if (typeof value === "number") return value;
  if ("operator" in value && value.operator === "*") return worth(value.left) * worth(value.right);
  assert.ok("function" in value && (value.function === "cos" || value.function === "sin"));
  return Math[value.function]((worth(value.of) * Math.PI) / 180);
}

test("a handle touches along its length with half its thickness about it", (): void => {
  const grip = { id: "grip", symmetry: "none", at, length: 0.12 } as const;
  assert.deepEqual(touched({ ...grip, aperture: 0.04 }).surface, { type: "span", length: 0.12, radius: 0.02 });
  assert.deepEqual(touched(grip).surface, { type: "span", length: 0.12 });
});

test("a part gives its own thickness, and two ends give the length", (): void => {
  const to = { part: "far" } as const;
  assert.deepEqual(
    touched({ id: "string", symmetry: "round", at, to, aperture: { part: "string" } }).surface,
    { type: "span", length: { between: [at, to] }, radius: { part: "string" } },
  );
});

test("a face lies about its anchor and a seat behind its front edge", (): void => {
  const face = { id: "face", at, width: 0.4, depth: 0.2 } as const;
  assert.deepEqual(touched(face).surface, { type: "rectangle", width: 0.4, depth: 0.2 });
  assert.deepEqual(sitting(face).surface.frame.position.z, -0.1);
});

test("a seat keeps its surface where its author lists it", (): void => {
  const width = { part: "bench" } as const;
  const { surface } = touched(sitting({ id: "bench", at, width, depth: 0.3 }));
  assert.deepEqual(surface, {
    type: "rectangle", width, depth: 0.3,
    frame: { position: { x: 0, y: 0, z: -0.15 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  });
});

test("an opening stands on its lower edge, square to its way through", (): void => {
  const { surface } = touched({ id: "way", at, width: 1, height: 2 });
  assert.ok(surface?.type === "rectangle" && surface.frame !== undefined);
  assert.deepEqual([surface.width, surface.depth, surface.frame.position], [1, 2, { x: 0, y: 1, z: 0 }]);
  // The outward normal, +Y of the surface, runs along the way through, +Z of the opening.
  const { x, y, z, w } = surface.frame.rotation;
  assert.ok(typeof x === "number" && typeof y === "number" && typeof z === "number" && typeof w === "number");
  assert.ok(Math.abs(2 * (y * z + w * x) - 1) <= 1e-15);
});

test("a round face keeps its radius at every corner and a rim with a thickness is closed", (): void => {
  const corners = reaches(touched({ id: "bore", at, radius: 0.03 }).surface);
  assert.ok(corners.length > 2);
  for (const corner of corners) assert.ok(Math.abs(corner - 0.03) <= 1e-15);
  const { surface } = pressed({ ...moves, id: "rim", kind: "hinge", at, radius: 0.2, aperture: 0.03 });
  assert.ok(surface?.type === "line");
  assert.equal(surface.closed, true);
  assert.equal(surface.radius, 0.015);
});

test("a tread is a rectangle about its middle", (): void => {
  assert.deepEqual(pressed({ ...moves, id: "foot", kind: "slider", at, width: 0.1, depth: 0.2 }).surface, {
    type: "patch",
    outline: [{ x: -0.05, z: -0.1 }, { x: 0.05, z: -0.1 }, { x: 0.05, z: 0.1 }, { x: -0.05, z: 0.1 }],
  });
});

test("a size that depends on a dimension stays an expression of it", (): void => {
  const length = { dimension: "span" } as const;
  const radius = { dimension: "round" } as const;
  assert.deepEqual(
    touched({ id: "grip", symmetry: "round", at, length, radius }).surface,
    { type: "span", length, radius },
  );
});

test("only a round contact leaves a turn open", (): void => {
  const bar = { id: "bar", at, length: 1, aperture: 0.03 } as const;
  assert.deepEqual(touched({ ...bar, symmetry: "round" }).holds, { turnX: { type: "open" } });
  assert.equal(touched({ ...bar, symmetry: "half" }).holds, undefined);
  assert.equal(touched({ ...bar, symmetry: "none" }).holds, undefined);
  assert.deepEqual(
    touched({ id: "top", symmetry: "round", at, width: 1, depth: 1 }).holds,
    { turnY: { type: "open" } },
  );
});

test("what an author states stays, and stating it twice changes nothing", (): void => {
  const own: Site = {
    id: "own", symmetry: "round", at, length: 1, surface: { type: "point" },
  };
  assert.deepEqual(touched(own), own);
  const bar: Site = { id: "bar", symmetry: "round", at, length: 1, aperture: 0.03 };
  assert.deepEqual(touched(touched(bar)), touched(bar));
});

test("a size that only the compiler measures leaves the surface unstated", (): void => {
  const sites: readonly Site[] = [
    { id: "point", at },
    { id: "face", at, outline: "face", width: 1, depth: 1 },
    { id: "wall", symmetry: "none", at, length: 1, aperture: { through: "rail" } },
  ];
  for (const site of touching(sites)) assert.equal(site.surface, undefined, site.id);
  const plain: Joint = { ...moves, id: "press", kind: "slider", at };
  assert.deepEqual(pressed(plain), plain);
});
