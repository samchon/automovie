import type { IAutoMoviePartLeaf, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryModel } from "../../model/AutoMovieGeometryModel";
import { primitiveForm } from "../model-form/primitiveForm";
import { identity } from "../rigid-transforms/transform/identity";
import { projectPartLeafBounds } from "./projectPartLeafBounds";

const origin: IAutoMovieVector3 = { x: 0.125, y: 0.25, z: -0.5 };
const at = (x: number, y: number, z: number) => ({ ...identity(), translation: { x, y, z } });

describe("projectPartLeafBounds", (): void => {
  test("each named axis takes a place of the box round all cells, and the others keep the leaf's origin", (): void => {
    // Together the two cells reach from -1 to 4 on X, 0 to 2 on Y and -1 to 1 on Z.
    const forms = [
      primitiveForm({ type: "box", width: 2, height: 2, depth: 2 }, at(0, 1, 0)),
      primitiveForm({ type: "sphere", radius: 0.5 }, at(3.5, 1, 0)),
    ];
    for (const [align, expected] of [
      [{ x: "min" }, { ...origin, x: -0.875 }],
      [{ x: "center", y: "max" }, { x: 1.625, y: 2.25, z: -0.5 }],
      [{ x: "max", y: "min", z: "center" }, { x: 4.125, y: 0.25, z: -0.5 }],
      [{ z: "max" }, { ...origin, z: 0.5 }],
      [{}, origin],
    ] as const satisfies readonly (readonly [IAutoMoviePartLeaf.IBounds["align"], IAutoMovieVector3])[]) {
      assert.deepEqual(projectPartLeafBounds({ type: "bounds", align }, origin, forms), expected);
      // The order of the cells decides nothing.
      assert.deepEqual(projectPartLeafBounds({ type: "bounds", align }, origin, [...forms].reverse()), expected);
    }
    assert.throws(() => projectPartLeafBounds({ type: "bounds", align: { x: "min" } }, origin, []), RangeError);
  });

  test("a port on the bounds follows an edit of the shape and its return, on a drawn leaf as on a solid one", (): void => {
    const build = (height: number, drawn: boolean): readonly number[] => {
      const made = AutoMovieGeometryModel.assemblePart({ id: "post", root: { part: {
        type: "leaf",
        element: {
          shape: { type: "cylinder", radius: 0.5, height }, color: "#808080", roughness: 0.5,
          weight: drawn ? { type: "drawing" } : { type: "measured", kg: 1 },
        },
        ports: { top: {
          accepts: "both", frame: { xyz: [0, 0.25, 0], xyzw: [0, 0, 0, 1] },
          project: { type: "bounds", align: { y: "max" } },
        } },
      } } });
      assert.ok(made.success, JSON.stringify(made));
      const { x, y, z } = made.value.ports["top"]!.restFrame.translation;
      return [x, y, z];
    };
    for (const drawn of [false, true])
      assert.deepEqual([2, 4, 2].map((height) => build(height, drawn)), [[0, 1.25, 0], [0, 2.25, 0], [0, 1.25, 0]]);
  });
});
