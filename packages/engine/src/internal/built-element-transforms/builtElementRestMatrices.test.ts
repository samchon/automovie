import type {
  IAutoMovieBuiltElement,
  IAutoMovieBuiltEnvironment,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { builtElementRestMatrices } from "./builtElementRestMatrices";

/** Create an authored element with an explicit parent and local translation. */
function element(
  id: string,
  parent: string | null,
  translation: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 },
  scale: IAutoMovieVector3 = { x: 1, y: 1, z: 1 },
): IAutoMovieBuiltElement {
  return { id, kind: "wall", parent, transform: { translation, rotation, scale }, model: null, space: null };
}

/** Give the rest lookup only the authored records it needs to inspect. */
function environment(elements: IAutoMovieBuiltElement[]): IAutoMovieBuiltEnvironment {
  return {
    id: "house", version: 1, units: "meter", elements, buildings: [],
    models: [], modelReferences: [], spaces: [], boundaries: [], openings: [],
    connectors: [], surfaces: [], walkable: [],
  };
}

void test("uses the first parent declaration and composes a child in its rotated world frame", () => {
  const root = element(
    "base", null, { x: 3, y: 1, z: 0 },
    { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 },
    { x: 2, y: 2, z: 2 },
  );
  const leaf = element(
    "door", root.id, { x: 1, y: 2, z: -0.5 }, undefined,
    { x: 0.5, y: 1, z: 0.25 },
  );
  const duplicate = element(root.id, null, { x: 99, y: 99, z: 99 });
  const read = builtElementRestMatrices(environment([leaf, root, duplicate]));
  const world = read("door");
  assert.ok(world);
  assert.equal(world.length, 16);
  const expected = [0, 1, 0, 0, -2, 0, 0, 0, 0, 0, 0.5, 0, -1, 3, -1, 1];
  for (const [index, value] of expected.entries())
    assert.ok(Math.abs(world[index]! - value) < 1e-12, "column-major entry " + index);
  assert.strictEqual(read("door"), world);
  assert.deepEqual(leaf.transform.translation, { x: 1, y: 2, z: -0.5 });
});

void test("reports each broken ancestry without contaminating a valid sibling lookup", () => {
  const origin = { x: 0, y: 0, z: 0 };
  const read = builtElementRestMatrices(environment([
    element("cross", "beam", origin), element("beam", "cross", origin),
    element("floating", "absent", origin), element("root", null, origin),
    element("panel", "root", { x: 0, y: 0, z: 2 }),
  ]));
  for (const name of ["cross", "absent", "floating", "beam", "cross"])
    assert.equal(read(name), null, name);
  assert.deepEqual(read("panel")?.slice(12, 16), [0, 0, 2, 1]);
});
