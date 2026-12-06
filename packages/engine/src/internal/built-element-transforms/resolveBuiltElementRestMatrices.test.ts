import type {
  IAutoMovieBuiltElement,
  IAutoMovieBuiltEnvironment,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { resolveBuiltElementRestMatrices } from "./resolveBuiltElementRestMatrices";

const element = (
  id: string,
  parent: string | null,
  translation: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 },
  scale: IAutoMovieVector3 = { x: 1, y: 1, z: 1 },
): IAutoMovieBuiltElement => ({
  id,
  kind: "wall",
  parent,
  transform: { translation, rotation, scale },
  model: null,
  space: null,
});
const environment = (elements: IAutoMovieBuiltElement[]): IAutoMovieBuiltEnvironment =>
  ({ id: "house", elements }) as unknown as IAutoMovieBuiltEnvironment;
const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

void test("composes a child in its first-declared parent's rotated world frame", (): void => {
  const root = element(
    "base",
    null,
    { x: 3, y: 1, z: 0 },
    { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 },
    { x: 2, y: 2, z: 2 },
  );
  const leaf = element("door", "base", { x: 1, y: 2, z: -0.5 }, undefined, { x: 0.5, y: 1, z: 0.25 });
  const duplicate = element("base", null, { x: 99, y: 99, z: 99 });
  const [world] = resolveBuiltElementRestMatrices(environment([leaf, root, duplicate]), ["door"]);
  assert.ok(world);
  const expected: number[] = [0, 1, 0, 0, -2, 0, 0, 0, 0, 0, 0.5, 0, -1, 3, -1, 1];
  for (const [index, value] of expected.entries())
    assert.ok(Math.abs(world[index]! - value) < 1e-12, "column-major entry " + index);
});

void test("answers in request order and shares one array for a repeated id", (): void => {
  const [panel, root, again] = resolveBuiltElementRestMatrices(
    environment([element("root", null, ORIGIN), element("panel", "root", { x: 0, y: 0, z: 2 })]),
    ["panel", "root", "panel"],
  );
  assert.deepEqual(panel?.slice(12, 16), [0, 0, 2, 1]);
  assert.deepEqual(root?.slice(12, 16), [0, 0, 0, 1]);
  assert.strictEqual(again, panel);
});

void test("resolves each broken ancestry to null without contaminating a valid one", (): void => {
  const resolved = resolveBuiltElementRestMatrices(
    environment([
      element("cross", "beam", ORIGIN),
      element("beam", "cross", ORIGIN),
      element("floating", "absent", ORIGIN),
      element("root", null, ORIGIN),
      element("panel", "root", { x: 0, y: 0, z: 2 }),
    ]),
    ["cross", "absent", "floating", "beam", "panel"],
  );
  assert.deepEqual(resolved.slice(0, 4), [null, null, null, null]);
  assert.deepEqual(resolved[4]?.slice(12, 16), [0, 0, 2, 1]);
});
