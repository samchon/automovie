import { nclose, vclose } from "@automovie/config";
import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelShapeConvex,
  IAutoMovieModelShapeExtrusion,
  IAutoMovieModelShapeLoft,
  IAutoMovieModelShapePath,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { createModelCell } from "./createModelCell";
import { formModelExtrusion } from "./formModelExtrusion";
import { formModelPath } from "./formModelPath";
import { listModelShapeAnchors } from "./listModelShapeAnchors";
import { settleModelShape } from "./settleModelShape";

/** Away from the model's origin, its +Z along the model's +X. */
const TURNED: IAutoMovieRigidTransform = {
  position: { x: 1, y: 2, z: 3 },
  rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
};

/** Every anchor here is fixed to the model by its offset. */
const place = ({ offset }: IAutoMovieModelAnchor): IAutoMovieVector3 => ({
  x: offset?.x ?? 0,
  y: offset?.y ?? 0,
  z: offset?.z ?? 0,
});

describe("settleModelShape", (): void => {
  it("reads an anchor of the model in the part's own frame", (): void => {
    // The model's point 2 m along +X of the part lies along the part's +Z.
    const path: IAutoMovieModelShapePath = settleModelShape(
      {
        type: "path",
        radius: 0.1,
        points: [
          { x: 0, y: 0, z: 0 },
          { part: null, offset: { x: 3, y: 2, z: 3 } },
        ],
      },
      TURNED,
      place,
    );
    const [, end] = path.points;
    assert.ok(vclose(end as IAutoMovieVector3, { x: 0, y: 0, z: 2 }));
    const [bar] = formModelPath(path);
    assert.ok(nclose(bar!.volume, Math.PI * 0.1 ** 2 * 2));
  });

  it("makes a block of anchored corners as large as the corners lie apart", (): void => {
    const corners: IAutoMovieModelAnchor[] = [0, 1].flatMap((x: number) =>
      [0, 2].flatMap((y: number) =>
        [0, 3].map(
          (z: number): IAutoMovieModelAnchor => ({
            part: null,
            offset: { x, y, z },
          }),
        ),
      ),
    );
    const shape: IAutoMovieModelShapeConvex = settleModelShape(
      { type: "convex", points: corners },
      TURNED,
      place,
    );
    assert.ok(
      nclose(createModelCell(shape.points as IAutoMovieVector3[]).volume, 6),
    );
  });

  it("keeps the X and Y of an anchor in an outline and in its holes", (): void => {
    const shape: IAutoMovieModelShapeExtrusion = {
      type: "extrusion",
      depth: 0.5,
      outer: [
        { x: -1, y: -1 },
        { x: 1, y: -1 },
        { part: null, offset: { x: 1, y: 1, z: 9 } },
        { x: -1, y: 1 },
      ],
      holes: [
        [
          { x: -0.5, y: -0.5 },
          { x: 0.5, y: -0.5 },
          { part: null, offset: { x: 0.5, y: 0.5 } },
          { x: -0.5, y: 0.5 },
        ],
      ],
    };
    const settled: IAutoMovieModelShapeExtrusion = settleModelShape(
      shape,
      {
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
      place,
    );
    let volume: number = 0;
    for (const solid of formModelExtrusion(settled)) volume += solid.volume;
    assert.ok(nclose(volume, (4 - 1) * 0.5));
  });

  it("reads the anchors of both walls of a loft, beside its round sections", (): void => {
    const at = (x: number): IAutoMovieModelAnchor => ({
      part: null,
      offset: { x },
    });
    const shape: IAutoMovieModelShapeLoft = {
      type: "loft",
      outer: [[at(1), { x: 0, y: 0, z: 0 }], { y: 1, radius: 1, segments: 8 }],
      inner: [[at(2)], [at(3)]],
    };
    assert.deepEqual(listModelShapeAnchors(shape), [at(1), at(2), at(3)]);
    assert.deepEqual(
      listModelShapeAnchors(settleModelShape(shape, TURNED, place)),
      [],
    );
  });

  it("returns a shape without anchors itself, so equal shapes stay shared", (): void => {
    const shape: IAutoMovieModelShapePath = {
      type: "path",
      radius: 0.1,
      points: [
        { x: 0, y: 0, z: 0 },
        { x: 1, y: 0, z: 0 },
      ],
    };
    assert.equal(settleModelShape(shape, TURNED, place), shape);
  });
});
