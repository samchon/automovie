import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelJointTravel,
  IAutoMovieModelSite,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { requireArchetypeFixture } from "../test/archetypes/requireArchetypeFixture";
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

test("a handle touches along its length with half its thickness about it", (): void => {
  const grip = { id: "grip", symmetry: "none", at, length: 0.12 } as const;
  assert.deepEqual(touched({ ...grip, aperture: 0.04 }).surface, { type: "span", length: 0.12, radius: { operator: "*", left: 0.5, right: 0.04 } });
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
    frame: { position: { x: 0, y: 0, z: { operator: "*", left: -0.5, right: 0.3 } }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  });
});

test("an opening stands on its lower edge, square to its way through", (): void => {
  const { surface } = touched({ id: "way", at, width: 1, height: 2 });
  assert.ok(surface?.type === "rectangle" && surface.frame !== undefined);
  assert.deepEqual([surface.width, surface.depth, surface.frame.position], [1, 2, { x: 0, y: { operator: "*", left: 0.5, right: 2 }, z: 0 }]);
  // The outward normal, +Y of the surface, runs along the way through, +Z of the opening.
  const { x, y, z, w } = surface.frame.rotation;
  assert.ok(typeof x === "number" && typeof y === "number" && typeof z === "number" && typeof w === "number");
  assert.ok(Math.abs(2 * (y * z + w * x) - 1) <= 1e-15);
});

test("a radius alone is a round face, and a rim takes its aperture as its thickness", (): void => {
  assert.deepEqual(touched({ id: "bore", at, radius: 0.03 }).surface, { type: "round", radius: 0.03 });
  assert.deepEqual(
    pressed({ ...moves, id: "rim", kind: "hinge", at, radius: 0.2, aperture: 0.03 }).surface,
    { type: "round", radius: 0.2, thickness: 0.03 },
  );
});

test("a tread is a rectangle, and a joint without a size is taken at a point", (): void => {
  assert.deepEqual(
    pressed({ ...moves, id: "foot", kind: "slider", at, width: 0.1, depth: 0.2 }).surface,
    { type: "rectangle", width: 0.1, depth: 0.2 },
  );
  assert.equal(pressed({ ...moves, id: "knob", kind: "hinge", at, radius: 0.2 }).surface, undefined);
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

test("the compiled contacts retain the handle radius, opening centre and both seat offsets", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const { model } = requireArchetypeFixture(compiler.model.compile({
      type: "model", id: "fixture", name: "fixture",
      draw: { family: "fixture", units: {} },
      parts: [{ id: "body", shape: { type: "box", width: 1, height: 2, depth: 0.3 }, surface: "wood" }],
      connections: [{ parent: at, child: { part: "body" } }],
      sites: touching<readonly Site[]>([
        { id: "grip", at, symmetry: "none", length: 0.12, aperture: 0.04 },
        { id: "way", at, width: 1, height: 2 },
        sitting({ id: "short", at, width: 0.4, depth: 0.2 }),
        sitting({ id: "deep", at, width: 0.4, depth: 0.3 }),
      ]),
      physics: null,
    }));
    const surface = (id: string) => model.affordances.find((site) => site.id === id)?.surface;
    const grip = surface("grip");
    assert.ok(grip?.type === "line");
    assert.equal(grip.radius, 0.02);
    for (const [id, y, z] of [["way", 1, 0], ["short", 0, -0.1], ["deep", 0, -0.15]] as const) {
      const patch = surface(id);
      assert.ok(patch?.type === "patch", id);
      assert.deepEqual(patch.frame?.position, { x: 0, y, z }, id);
    }
  } finally {
    compiler.close();
  }
});
