import assert from "node:assert/strict";
import { qclose, vclose } from "@automovie/config";
import type {
  IAutoMovieArchetypeError,
  IAutoMovieEnvironment,
  IAutoMovieEnvironmentItem,
  IAutoMovieEnvironmentObject,
  IAutoMovieEnvironmentRecipe,
  IAutoMovieModel,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { describe, test } from "vitest";

import { createArchetypeError } from "../seeded-parameters/createArchetypeError";
import { composeEnvironment } from "./composeEnvironment";

/** A quarter turn about +Y, which carries local +X to world -Z. */
const QUARTER: IAutoMovieQuaternion = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };

const MODEL: IAutoMovieModel = {
  id: "box",
  name: null,
  origin: "generated",
  parts: [
    {
      id: "body",
      name: null,
      material: null,
      attachedBone: null,
      geometry: {
        type: "primitive",
        shape: { type: "box", width: 1, height: 1, depth: 1 },
      },
      transform: null,
    },
  ],
  skeleton: null,
  body: null,
  materials: [],
  asset: null,
};

const CONTENT: IAutoMovieEnvironmentObject = {
  type: "object",
  model: { type: "compiled", model: MODEL },
  anchors: { top: { position: { x: 0, y: 0.5, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
};

const STAGED: IAutoMovieEnvironmentItem["use"] = () => ({ success: true, value: CONTENT });

const FINDING: IAutoMovieArchetypeError = createArchetypeError({
  kind: "parameter",
  archetype: "building",
  axis: "opening",
  value: 0,
  reason: "the opening has no clear section",
  fix: "provide positive clearance",
});

function compose(
  items: IAutoMovieEnvironmentRecipe["items"],
  rest: Partial<IAutoMovieEnvironmentRecipe> = {},
): IAutoMovieEnvironment {
  const result = composeEnvironment({ id: "site", items, ...rest });
  if (!result.success)
    assert.fail(result.errors.map(({ path, reason }) => `${path}: ${reason}`).join("\n"));
  return result.value;
}

/** The anchor stands there. */
function stands(
  { anchors }: IAutoMovieEnvironment,
  name: string,
  point: IAutoMovieVector3,
): void {
  assert.ok(
    vclose(anchors[name]!.translation, point),
    `${name} at ${JSON.stringify(anchors[name])}`,
  );
}

describe("composeEnvironment", (): void => {
  test("places an item at a point, at another item or at its anchor, tagged or not", (): void => {
    for (const [absolute, anchored] of [
      [{ type: "absolute" }, { type: "anchor" }],
      [{}, {}],
    ] as const) {
      const place: IAutoMovieEnvironment = compose(
        {
          lid: { use: STAGED, at: { ...anchored, anchor: "base/top", offset: { x: 1, y: 0, z: 0 } } },
          base: { use: STAGED, at: { ...absolute, x: 2, y: 3, z: 4 }, rotation: QUARTER },
          cup: { use: STAGED, at: { ...anchored, anchor: "base" } },
        },
        {
          frame: {
            translation: { x: 10, y: 0, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
            scale: { x: 1, y: 1, z: 1 },
          },
        },
      );
      stands(place, "cup", { x: 12, y: 3, z: 4 });
      // The offset is taken in the turned frame, whose +X points along world -Z.
      stands(place, "lid", { x: 12, y: 3.5, z: 3 });
      assert.ok(qclose(place.anchors.lid!.rotation, QUARTER));
      assert.deepEqual(
        place.stage.set.map(({ node }) => node),
        ["site/lid", "site/base", "site/cup"],
      );
    }
  });

  test("calls each module once, with a seed that only its own name decides", (): void => {
    const read = (keys: string[], seed?: number): Record<string, (number | undefined)[]> => {
      const seen: Record<string, (number | undefined)[]> = {};
      compose(
        Object.fromEntries(
          keys.map((key): [string, IAutoMovieEnvironmentItem] => [
            key,
            {
              use: (own) => {
                (seen[key] ??= []).push(own);
                return { success: true, value: CONTENT };
              },
            },
          ]),
        ),
        seed === undefined ? {} : { seed },
      );
      return seen;
    };
    const alone = read(["right", "left"], 4);
    assert.equal(alone.right!.length, 1);
    assert.notDeepEqual(alone.right, alone.left);
    assert.deepEqual(read(["sign", "right", "left"], 4).left, alone.left);
    assert.deepEqual(read(["left"]), { left: [undefined] });
  });

  test("reports a refused item once and keeps what stands without it", (): void => {
    let calls: number = 0;
    const result = composeEnvironment({
      id: "site",
      items: {
        sign: { use: STAGED, at: { anchor: "house/door" } },
        house: {
          use: () => {
            calls++;
            return { success: false, value: null, errors: [FINDING] };
          },
        },
        bird: { use: STAGED, at: { anchor: "sign/top" } },
        shed: { use: STAGED },
      },
    });
    assert.equal(calls, 1);
    assert.ok(!result.success);
    assert.deepEqual(result.errors, [FINDING]);
    assert.deepEqual(result.value?.stage.set.map(({ node }) => node), ["site/shed"]);
    assert.deepEqual(Object.keys(result.value!.anchors), ["shed", "shed/top"]);
  });

  test("reports every unknown name, circle and bad key, and places the rest", (): void => {
    const result = composeEnvironment({
      id: "site",
      items: {
        lost: { use: STAGED, at: { anchor: "nowhere" } },
        wrong: { use: STAGED, at: { anchor: "shed/none" } },
        "a/b": { use: STAGED },
        one: { use: STAGED, at: { anchor: "two" } },
        two: { use: STAGED, at: { anchor: "one" } },
        shed: { use: STAGED },
      },
    });
    assert.ok(!result.success);
    const paths: string[] = result.errors.map(({ path }) => path);
    for (const path of ["entries.a/b", "entries.lost.place.on", "entries.wrong.place.on"])
      assert.equal(paths.filter((found) => found === path).length, 1, `${path}: ${paths}`);
    assert.equal(paths.filter((path) => /^entries\.(one|two)\./.test(path)).length, 1);
    assert.equal(paths.length, 4);
    assert.deepEqual(result.value?.stage.set.map(({ node }) => node), ["site/shed"]);
  });

  test("gives no environment for a scaled frame, a bad id or nothing but refused items", (): void => {
    const shed = { shed: { use: STAGED } };
    const refused: IAutoMovieEnvironmentItem = {
      use: () => ({ success: false, value: null, errors: [FINDING] }),
    };
    for (const [recipe, path] of [
      [
        {
          id: "site",
          items: shed,
          frame: {
            translation: { x: 0, y: 0, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
            scale: { x: 1, y: 2, z: 1 },
          },
        },
        "$input.frame",
      ],
      [{ id: " ", items: shed }, "id"],
      [{ id: "site", items: { refused } }, "opening"],
    ] satisfies [IAutoMovieEnvironmentRecipe, string][]) {
      const result = composeEnvironment(recipe);
      assert.ok(!result.success && result.value === null);
      assert.deepEqual(result.errors.map((error) => error.path), [path]);
    }
    assert.deepEqual(compose({}).stage.set, []);
  });
});
