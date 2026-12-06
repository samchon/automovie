import type {
  IAutoMovieEnvironment,
  IAutoMovieEnvironmentContribution,
  IAutoMovieEnvironmentModule,
  IAutoMovieEnvironmentRecipe,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createEnvironment } from "./createEnvironment";

/** A quarter turn about +Y, which carries local +X to world -Z. */
const QUARTER: IAutoMovieTransform["rotation"] = {
  x: 0,
  y: Math.SQRT1_2,
  z: 0,
  w: Math.SQRT1_2,
};

/** A module that contributes nothing but its occurrence. */
const EMPTY: IAutoMovieEnvironmentModule =
  (): IAutoMovieEnvironmentContribution => ({});

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  assert.ok(
    Math.hypot(actual.x - expected.x, actual.y - expected.y, actual.z - expected.z) <=
      1e-12,
    `${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`,
  );
}

describe("createEnvironment", (): void => {
  test("places tagged and saved untagged references at the same frames", (): void => {
    const tagged: IAutoMovieEnvironment = createEnvironment({
      id: "tagged",
      items: {
        first: { use: EMPTY, at: { type: "absolute", x: 2, y: 3, z: 4 } },
        second: {
          use: EMPTY,
          at: { type: "anchor", anchor: "first", offset: { x: 1, y: -1, z: 2 } },
        },
      },
    });
    const saved: IAutoMovieEnvironment = createEnvironment({
      id: "saved",
      items: {
        first: { use: EMPTY, at: { x: 2, y: 3, z: 4 } },
        second: {
          use: EMPTY,
          at: { anchor: "first", offset: { x: 1, y: -1, z: 2 } },
        },
      },
    });
    assert.deepEqual(tagged.anchors.second?.translation, { x: 3, y: 2, z: 6 });
    assert.deepEqual(saved.anchors, tagged.anchors);
  });

  test("expresses an anchor offset in the anchored item's turned frame", (): void => {
    const environment: IAutoMovieEnvironment = createEnvironment({
      id: "turned",
      items: {
        child: { use: EMPTY, at: { anchor: "parent", offset: { x: 1, y: 0, z: 0 } } },
        parent: { use: EMPTY, at: { x: 2, y: 3, z: 4 }, rotation: QUARTER },
      },
    });
    const child = environment.anchors.child;
    assert.ok(child);
    near(child.translation, { x: 2, y: 3, z: 3 });
  });

  test("resolves a named anchor a module publishes in its own frame", (): void => {
    const environment: IAutoMovieEnvironment = createEnvironment({
      id: "named",
      items: {
        door: {
          use: ({ frame }): IAutoMovieEnvironmentContribution => ({
            anchors: {
              handle: {
                ...frame,
                translation: {
                  x: frame.translation.x,
                  y: frame.translation.y + 1,
                  z: frame.translation.z,
                },
              },
            },
          }),
          at: { x: 5, y: 0, z: 0 },
        },
        sign: { use: EMPTY, at: { anchor: "door/handle" } },
      },
    });
    assert.deepEqual(environment.anchors["door/handle"]?.translation, { x: 5, y: 1, z: 0 });
    assert.deepEqual(environment.anchors.sign?.translation, { x: 5, y: 1, z: 0 });
  });

  test("evaluates each module once however often it is referenced", (): void => {
    let calls: number = 0;
    const counted: IAutoMovieEnvironmentModule = ({
      frame,
    }): IAutoMovieEnvironmentContribution => {
      calls++;
      return { anchors: { top: frame } };
    };
    createEnvironment({
      id: "counted",
      items: {
        a: { use: EMPTY, at: { anchor: "base/top" } },
        b: { use: EMPTY, at: { anchor: "base/top" } },
        base: { use: counted },
        c: {
          use: ({ anchor }): IAutoMovieEnvironmentContribution => {
            anchor("base/top");
            return {};
          },
        },
      },
    });
    assert.equal(calls, 1);
  });

  test("refuses unknown items, unknown anchors and reference cycles", (): void => {
    for (const [items, message] of [
      [{ a: { use: EMPTY, at: { anchor: "missing" } } }, /unknown environment item "missing"/],
      [{ a: { use: EMPTY }, b: { use: EMPTY, at: { anchor: "a/none" } } }, /unknown environment anchor "a\/none"/],
      [
        {
          a: { use: EMPTY, at: { anchor: "b" } },
          b: { use: EMPTY, at: { anchor: "a" } },
        },
        /environment reference cycle/,
      ],
      [{ "a/b": { use: EMPTY } }, /item keys must be single path segments/],
    ] satisfies [IAutoMovieEnvironmentRecipe["items"], RegExp][])
      assert.throws(
        (): unknown => createEnvironment({ id: "refused", items }),
        message,
      );
  });
});
