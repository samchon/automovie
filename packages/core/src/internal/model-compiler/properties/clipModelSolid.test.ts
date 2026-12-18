import { nclose, vclose } from "@automovie/config";
import type {
  IAutoMoviePrimitiveShape,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { radialPrimitiveCorners } from "../../primitive-tessellation/radialPrimitiveCorners";
import { addScaled } from "../../vectors/vector3/addScaled";
import { normalize } from "../../vectors/vector3/normalize";
import type { IModelSolid } from "../IModelSolid";
import { createModelCell } from "../shapes/createModelCell";
import { createModelPrimitive } from "../shapes/createModelPrimitive";
import type { IModelClip } from "./IModelClip";
import { clipModelSolid } from "./clipModelSolid";
import { projectModelSolid } from "./projectModelSolid";

type Shape = Exclude<IAutoMoviePrimitiveShape, { type: "plane" }>;

const SHAPES: readonly Shape[] = [
  { type: "box", width: 2, height: 1, depth: 3 },
  { type: "sphere", radius: 1.2 },
  { type: "cylinder", radius: 0.7, height: 2 },
  { type: "capsule", radius: 0.5, height: 1.5 },
  { type: "cone", radius: 1, height: 2 },
];

const SOLIDS: readonly (readonly [string, IModelSolid])[] = [
  ...SHAPES.map((shape): [string, IModelSolid] => [
    shape.type,
    createModelPrimitive(shape),
  ]),
  [
    "cell",
    createModelCell(
      radialPrimitiveCorners({ type: "cylinder", radius: 1, height: 1 }),
    ),
  ],
];

function clip(
  solid: IModelSolid,
  origin: IAutoMovieVector3,
  direction: IAutoMovieVector3,
): IModelClip | null {
  return clipModelSolid(solid, origin, normalize(direction));
}

describe("clipModelSolid", () => {
  it.each(SOLIDS)("enters and leaves a %s on its surface", (_, solid) => {
    const from: IAutoMovieVector3 = { x: 3, y: 2, z: -4 };
    for (const aim of [
      { x: 0, y: 0, z: 0 },
      { x: 0.2, y: 0.3, z: 0.1 },
      { x: -0.1, y: -0.2, z: 0.3 },
    ]) {
      const toward: IAutoMovieVector3 = normalize({
        x: aim.x - from.x,
        y: aim.y - from.y,
        z: aim.z - from.z,
      });
      const clip: IModelClip = clipModelSolid(solid, from, toward)!;
      const enter: number = clip.enter.along;
      const exit: number = clip.exit.along;
      assert.ok(enter > 0 && exit > enter);
      for (const { along, normal } of [clip.enter, clip.exit])
        assert.ok(
          vclose(
            normal,
            projectModelSolid(solid, addScaled(from, toward, along))!.normal,
            1e-9,
          ),
        );
      const depth = (along: number): number =>
        projectModelSolid(solid, addScaled(from, toward, along))!.distance;
      assert.ok(nclose(depth(enter), 0, 1e-9));
      assert.ok(nclose(depth(exit), 0, 1e-9));
      assert.ok(depth(enter - 1e-3) > 0 && depth(exit + 1e-3) > 0);
      assert.ok(depth((enter + exit) / 2) < 0);
    }
  });

  it.each(SOLIDS)("misses a %s it passes by", (_, solid) => {
    assert.equal(clip(solid, { x: 5, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }), null);
    assert.equal(clip(solid, { x: 0, y: 5, z: 0 }, { x: 1, y: 0, z: 1 }), null);
  });

  it("runs along a bar from end to end, and a capsule from tip to tip", () => {
    const bar: IModelSolid = createModelPrimitive({
      type: "cylinder",
      radius: 0.7,
      height: 2,
    });
    const along: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
    const ends = (solid: IModelSolid, x: number): number[] => {
      const { enter, exit } = clip(solid, { x, y: 0, z: 0 }, along)!;
      assert.equal(enter.normal.y, -1);
      assert.equal(exit.normal.y, 1);
      return [enter.along, exit.along];
    };
    assert.deepEqual(ends(bar, 0.3), [-1, 1]);
    const pill: IModelSolid = createModelPrimitive({
      type: "capsule",
      radius: 0.5,
      height: 1.5,
    });
    assert.deepEqual(ends(pill, 0), [-1.25, 1.25]);
  });
});
