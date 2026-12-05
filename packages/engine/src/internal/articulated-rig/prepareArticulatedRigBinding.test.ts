import type {
  IAutoMovieArticulatedRig,
  IAutoMovieTransform,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../test/src/support/unit";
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
});

function row(
  bone: string,
  parent: string | null,
): IAutoMovieArticulatedRig.IBone<string> {
  return { bone, parent, rest: REST, joint: { type: "fixed" } };
}
