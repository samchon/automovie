import { nclose, vclose } from "@automovie/config";
import type {
  IAutoMovieModelShapeBar,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { prepareCompose } from "../../rigid-transforms/rigidTransform/prepareCompose";
import type { IModelSolid } from "../IModelSolid";
import { MODEL_ORIGIN } from "../MODEL_ORIGIN";
import { formModelTaper } from "./formModelTaper";

function blade(more: Partial<IAutoMovieModelShapeBar> = {}): IModelSolid[] {
  return formModelTaper({
    type: "bar",
    length: 0.7,
    bend: 0.1,
    width: 0.006,
    depth: 0.03,
    taper: 0.5,
    segments: 5,
    ...more,
  });
}

function box(solid: IModelSolid): { width: number; height: number; depth: number } {
  return (
    solid.geometry as unknown as {
      shape: { width: number; height: number; depth: number };
    }
  ).shape;
}

function end(solid: IModelSolid, sign: number): IAutoMovieVector3 {
  return prepareCompose(solid.local)({
    position: { x: 0, y: (sign * box(solid).height) / 2, z: 0 },
    rotation: MODEL_ORIGIN.rotation,
  }).position;
}

describe("formModelTaper", () => {
  it("runs unbroken from the origin to a tip as far off as it is long", () => {
    const boxes: IModelSolid[] = blade();
    assert.equal(boxes.length, 5);
    assert.ok(vclose(end(boxes[0]!, -1), { x: 0, y: 0, z: 0 }, 1e-12));
    boxes
      .slice(1)
      .forEach((next, k): void =>
        assert.ok(vclose(end(boxes[k]!, 1), end(next, -1), 1e-12)),
      );
    const tip: IAutoMovieVector3 = end(boxes[4]!, 1);
    assert.ok(nclose(Math.hypot(tip.x, tip.y, tip.z), 0.7, 1e-12));
    assert.ok(nclose(tip.z, -0.1, 1e-12));
  });

  it("keeps its width level and its edge in the plane it bends in", () => {
    for (const solid of blade()) {
      const turned: IAutoMovieVector3 = prepareCompose(solid.local)({
        position: { x: 1, y: 0, z: 0 },
        rotation: MODEL_ORIGIN.rotation,
      }).position;
      assert.ok(nclose(turned.x - solid.local.position.x, 1, 1e-12));
    }
  });

  it("narrows evenly toward the tip", () => {
    const widths: number[] = blade().map((solid): number => box(solid).width);
    widths.forEach((width, k): void =>
      assert.ok(nclose(width / 0.006, 0.95 - 0.1 * k, 1e-12)),
    );
  });

  it("is one straight box of its size without bend or taper", () => {
    const [solid] = blade({ bend: undefined, taper: undefined, segments: 1 });
    assert.ok(nclose(solid!.volume, 0.7 * 0.006 * 0.03, 1e-15));
    assert.ok(vclose(solid!.local.position, { x: 0, y: 0.35, z: 0 }, 1e-12));
  });

  it("refuses a bend of its whole length, no box and a point", () => {
    assert.throws(() => blade({ bend: 0.7 }), /no rise/);
    assert.throws(() => blade({ segments: 0 }), /no positive whole number/);
    assert.throws(() => blade({ taper: 0 }), /no positive share/);
    assert.throws(() => blade({ width: 0 }), /width of 0/);
  });
});
