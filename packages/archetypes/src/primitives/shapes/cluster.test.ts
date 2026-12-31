import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePart, IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { AutoMovieArchetypePart } from "../assembly";
import { AutoMovieArchetypeCluster } from "./AutoMovieArchetypeCluster";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import type { IPartProducts } from "../../internal/test/part-changes/IPartProducts";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";

const compiler = new AutoMovieCompiler();
afterAll((): void => {
  compiler.close();
});

const MATTER = { material: "wood", weight: { type: "density", kgPerM3: 1 } } as const;

function compile(part: IAutoMoviePart | IAutoMoviePartUse, label: string): IPartProducts {
  const result = readPartProducts(compiler, part);
  assert.deepEqual(result.errors, [], label);
  return result;
}

function rotated(part: IAutoMoviePart): IAutoMoviePart {
  return AutoMovieArchetypePart.assemble({
    base: "rig",
    uses: {
      rig: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
        mount: {
          frame: {
            type: "turns",
            xyz: [0, 0, 0],
            turns: [{ axis: "z", degrees: 90 }],
          },
          accepts: "both",
        },
      })),
      part: AutoMovieArchetypePart.use(part),
    },
    joins: { mount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "mount"), AutoMovieArchetypePart.ref("part", "base")) },
  });
}

test("cluster grid binds symbolic cell and pitch inputs", (): void => {
  const part = AutoMovieArchetypeCluster.grid({
    matter: MATTER,
    element: {
      type: "box",
      width: { dimension: "cell" },
      height: { dimension: "cell" },
      depth: { dimension: "cell" },
    },
    rule: {
      step: { x: { dimension: "pitch" }, y: 0, z: 0 },
      row: { x: 0, y: { dimension: "pitch" }, z: 0 },
      fill: { columns: 2, rows: 2 },
    },
  });
  const result = compile(
    AutoMovieArchetypePart.use(part, {
      draw: {
        family: "cluster-grid-symbolic",
        units: { cell: "m", pitch: "m" },
        fixed: { cell: 0.02, pitch: 0.05 },
      },
    }),
    "cluster grid symbolic",
  );
  assertNear(result.weight!.mass, 4 * 0.02 * 0.02 * 0.02, "four grid copies of one box");
  assert.ok(result.bounds !== null);
  assertNear(result.bounds.size.x, 0.07, "grid width spans pitch plus cell");
  assertNear(result.bounds.size.y, 0.07, "grid height spans pitch plus cell");
});

test("cluster grid compiles in mirrored and rotated occurrences", (): void => {
  const part = AutoMovieArchetypeCluster.grid({
    matter: MATTER,
    element: { type: "box", width: 0.02, height: 0.02, depth: 0.02 },
    rule: {
      step: { x: 0.05, y: 0, z: 0 },
      row: { x: 0, y: 0.05, z: 0 },
      fill: { columns: 2, rows: 1 },
    },
  });
  const base = compile(part, "cluster base");
  const mirror = compile(AutoMovieArchetypePart.use(part, { mirror: "x" }), "cluster mirror");
  assertNear(mirror.weight!.mass, base.weight!.mass, "mirror keeps cluster mass");
  const turn = compile(rotated(part), "cluster rotated");
  assert.ok(turn.bounds !== null);
  assertNear(turn.bounds.size.x, 0.02, "rotated grid height along X");
  assertNear(turn.bounds.size.y, 0.07, "rotated grid width along Y");
});

test("cluster branching and loose compile symbolic elements", (): void => {
  const element = {
    type: "box" as const,
    width: { dimension: "size" as const },
    height: { dimension: "size" as const },
    depth: { dimension: "size" as const },
  };
  const branching = AutoMovieArchetypeCluster.branching({
    matter: MATTER,
    element,
    rule: {
      seed: 7,
      first: "stem",
      radius: 0.02,
      rounds: 1,
      limbs: {
        stem: { length: { dimension: "length" }, taper: 0, gnarl: 0, twist: 0, sections: 1 },
      },
    },
  });
  const grown = compile(
    AutoMovieArchetypePart.use(branching, {
      draw: {
        family: "cluster-branching",
        units: { size: "m", length: "m" },
        fixed: { size: 0.02, length: 0.1 },
      },
    }),
    "cluster branching",
  );
  assert.ok(grown.weight!.mass > 0);
  const loose = AutoMovieArchetypeCluster.loose({
    matter: { material: "fabric", weight: { type: "drawing" } },
    element,
    rule: {
      seed: 3,
      place: {
        type: "rosette",
        at: { part: null },
        count: 2,
        divergence: 180,
        radius: { inner: { dimension: "reach" }, outer: { dimension: "reach" } },
        pitch: { inner: 0, outer: 0 },
      },
    },
  });
  const shape = loose.element.shape;
  assert.ok(shape.type === "pattern" && "element" in shape);
  assert.ok(shape.rule.type === "scatter");
  assert.equal(shape.rule.seed, 3);
  assert.deepEqual(shape.element, element);
  assert.deepEqual(shape.rule.place, {
    type: "rosette",
    at: { part: null },
    count: 2,
    divergence: 180,
    radius: { inner: { dimension: "reach" }, outer: { dimension: "reach" } },
    pitch: { inner: 0, outer: 0 },
  });
  const scattered = compile(
    AutoMovieArchetypePart.use(loose, {
      draw: {
        family: "cluster-loose",
        units: { size: "m", reach: "m" },
        fixed: { size: 0.02, reach: 0.05 },
      },
    }),
    "cluster loose staged",
  );
  assert.ok(scattered.bounds !== null);
  assertNear(scattered.bounds.size.x, 0.02, "loose copy size along X");
  assertNear(scattered.bounds.size.y, 0.02, "loose copy size along Y");
  assertNear(scattered.bounds.size.z, 0.12, "two loose copies span Z");
  assert.equal(scattered.weight, null);
  assert.equal(Object.keys(scattered.solids ?? {}).length, 0);
  assert.equal(Object.keys(scattered.masses ?? {}).length, 0);
});

test("cluster faulty element passes unchanged for ordered findings", (): void => {
  const part = AutoMovieArchetypeCluster.grid({
    matter: MATTER,
    element: { type: "box", width: -0.02, height: 0.02, depth: 0.02 },
    rule: {
      step: { x: 0.05, y: 0, z: 0 },
      row: { x: 0, y: 0.05, z: 0 },
      fill: { columns: 2, rows: 1 },
    },
  });
  const shape = part.element.shape;
  assert.ok(shape.type === "pattern" && "element" in shape);
  assert.ok(shape.element.type === "box");
  assert.equal(shape.element.width, -0.02);
  const result = readPartProducts(compiler, part);
  assert.ok(result.errors.length > 0);
  assert.ok(result.errors.some(({ path }) => path.includes("width")), JSON.stringify(result.errors));
  assert.deepEqual(compile(
    AutoMovieArchetypeCluster.grid({
      matter: MATTER,
      element: { type: "box", width: 0.02, height: 0.02, depth: 0.02 },
      rule: {
        step: { x: 0.05, y: 0, z: 0 },
        row: { x: 0, y: 0.05, z: 0 },
        fill: { columns: 2, rows: 1 },
      },
    }),
    "cluster healthy sibling",
  ).errors, []);
});
