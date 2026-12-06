import type {
  IAutoMovieArticulatedRig,
  IAutoMovieTransform,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IArticulatedRigBinding } from "./IArticulatedRigBinding";
import { prepareArticulatedRigBinding } from "./prepareArticulatedRigBinding";

const REST: IAutoMovieTransform = {
  translation: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: { x: 1, y: 1, z: 1 },
};

describe("prepareArticulatedRigBinding", () => {
  test("keeps sheet indices apart from parent-first places under prototype names", () => {
    const binding: IArticulatedRigBinding<string> = prepareArticulatedRigBinding(
      {
        id: "rig",
        bones: [
          row("valueOf", "__proto__"),
          row("__proto__", "constructor"),
          row("constructor", null),
          row("toString", "constructor"),
        ],
      },
    );
    assert.deepEqual(binding.bones, [
      "constructor",
      "__proto__",
      "toString",
      "valueOf",
    ]);
    assert.deepEqual(binding.sheet, [2, 1, 3, 0]);
    assert.deepEqual(binding.parents, [-1, 0, 0, 1]);
    assert.deepEqual(binding.children, [[1, 2], [3], [], []]);
    assert.deepEqual(
      binding.bones.map((bone: string): number | undefined =>
        binding.places.get(bone),
      ),
      [0, 1, 2, 3],
    );
    assert.equal(binding.places.get("hasOwnProperty"), undefined);
  });

  test("reads each authored name and parent once", () => {
    const count: number = 15;
    let names: number = 0;
    let parents: number = 0;
    const bones: IAutoMovieArticulatedRig.IBone<string>[] = Array.from(
      { length: count },
      (_, index: number): IAutoMovieArticulatedRig.IBone<string> => ({
        get bone(): string {
          ++names;
          return `link-${index}`;
        },
        get parent(): string | null {
          ++parents;
          return index === 0 ? null : `link-${index - 1}`;
        },
        rest: REST,
        joint: { type: "fixed" },
      }),
    ).reverse();
    const binding: IArticulatedRigBinding<string> =
      prepareArticulatedRigBinding({ id: "chain", bones });
    assert.equal(names, count);
    assert.equal(parents, count);
    assert.deepEqual(
      binding.sheet,
      Array.from({ length: count }, (_, at: number): number => count - 1 - at),
    );
  });
  test("refuses names before rests and roots before parents", () => {
    const scaled: IAutoMovieTransform = { ...REST, scale: { x: 2, y: 1, z: 1 } };
    const cases: readonly [IAutoMovieArticulatedRig.IBone<string>[], RegExp][] =
      [
        [[], /needs bones/],
        [
          [row("base", null), { ...row("base", "base"), rest: scaled }],
          /names must be unique/,
        ],
        [
          [{ ...row("base", null), rest: scaled }, row("base", "base")],
          /unit scale/,
        ],
        [
          [row("base", null), row("tip", null), row("stray", "missing")],
          /needs one root/,
        ],
        [
          [row("base", null), row("tip", "missing")],
          /Missing articulated parent missing/,
        ],
        [[row("base", null), row("tip", "tip")], /connected and acyclic/],
      ];
    for (const [bones, error] of cases)
      assert.throws(
        (): unknown => prepareArticulatedRigBinding({ id: "rig", bones }),
        error,
      );
  });

  test("binds the admitted revision, not later edits of the authored rig", () => {
    const bones: IAutoMovieArticulatedRig.IBone<string>[] = [
      row("base", null),
      row("tip", "base"),
    ];
    const binding: IArticulatedRigBinding<string> =
      prepareArticulatedRigBinding({ id: "rig", bones });
    bones[1] = row("renamed", "base");
    bones.push(row("extra", "base"));
    assert.deepEqual(binding.bones, ["base", "tip"]);
    assert.equal(binding.places.get("tip"), 1);
    assert.equal(binding.places.get("renamed"), undefined);
    assert.equal(binding.ordered.length, 2);
  });
});

function row(
  bone: string,
  parent: string | null,
): IAutoMovieArticulatedRig.IBone<string> {
  return { bone, parent, rest: REST, joint: { type: "fixed" } };
}
