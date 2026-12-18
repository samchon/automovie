import { nclose, vclose } from "@automovie/config";
import type {
  IAutoMovieCompiledModel,
  IAutoMovieModelPart,
  IAutoMoviePhysicalShape,
  IAutoMoviePrimitiveShape,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { preparePhysicalShapeSupport } from "../../physical-shape-reads/preparePhysicalShapeSupport";
import { MODEL_ORIGIN } from "../MODEL_ORIGIN";
import { createModelCell } from "../shapes/createModelCell";
import { prepareModelShapes } from "./prepareModelShapes";

function primitive(
  id: string,
  shape: IAutoMoviePrimitiveShape,
  x: number = 0,
): IAutoMovieModelPart {
  return {
    id,
    name: null,
    geometry: { type: "primitive", shape },
    material: null,
    attachedBone: null,
    transform: {
      translation: { x, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    },
  };
}

const PROPERTIES: IAutoMovieCompiledModel.IMassProperties = {
  mass: 1,
  centerOfMass: { x: 0, y: 0, z: 0 },
  inertia: { xx: 1, yy: 1, zz: 1, xy: 0, xz: 0, yz: 0 },
};

function read(
  parts: IAutoMovieModelPart[],
  posed: IAutoMovieModelPart[] = parts,
): IAutoMoviePhysicalShape[] {
  return prepareModelShapes({
    properties: PROPERTIES,
    parts,
    cells: new Map(),
  })(posed);
}

/** How far a collider reaches along a direction from its own centre. */
function reach(
  shape: IAutoMoviePhysicalShape,
  direction: IAutoMovieVector3,
): number {
  const point: IAutoMovieVector3 = preparePhysicalShapeSupport({
    ...shape,
    transform: MODEL_ORIGIN,
  })(MODEL_ORIGIN, direction);
  return (
    point.x * direction.x + point.y * direction.y + point.z * direction.z
  );
}

describe("prepareModelShapes", () => {
  it("reaches as far as every drawn solid does along its own axes", () => {
    const solids: [IAutoMoviePrimitiveShape, IAutoMovieVector3][] = [
      [{ type: "box", width: 2, height: 4, depth: 6 }, { x: 1, y: 2, z: 3 }],
      [{ type: "sphere", radius: 2 }, { x: 2, y: 2, z: 2 }],
      [{ type: "capsule", radius: 1, height: 2 }, { x: 1, y: 2, z: 1 }],
      [{ type: "cylinder", radius: 1, height: 2 }, { x: 1, y: 1, z: 1 }],
      [{ type: "cylinder", radius: 1, height: 10 }, { x: 1, y: 5, z: 1 }],
      [{ type: "cone", radius: 1, height: 4 }, { x: 1, y: 2, z: 1 }],
    ];
    for (const [shape, half] of solids) {
      const [collider]: IAutoMoviePhysicalShape[] = read([
        primitive("part", shape),
      ]);
      const reached: IAutoMovieVector3 = {
        x: reach(collider!, { x: 1, y: 0, z: 0 }),
        y: reach(collider!, { x: 0, y: -1, z: 0 }),
        z: reach(collider!, { x: 0, y: 0, z: 1 }),
      };
      assert.ok(vclose(reached, half, 1e-12), JSON.stringify(shape));
    }
  });

  it("fills the rims of a cylinder at every length", () => {
    const r: number = Math.SQRT1_2;
    for (const height of [0.5, 2, 4, 40]) {
      const [collider]: IAutoMoviePhysicalShape[] = read([
        primitive("rod", { type: "cylinder", radius: 1, height }),
      ]);
      // A drawn corner of the rim stands at 45 degrees.
      const rim: IAutoMovieVector3 = { x: r, y: 0, z: r };
      const up: number = 10;
      assert.ok(
        nclose(
          reach(collider!, { ...rim, y: up }),
          1 + (up * height) / 2,
          1e-12 * up * height,
        ),
      );
    }
  });

  it("gives a plane none, and a drawn-only model none", () => {
    const plane: IAutoMovieModelPart = primitive("floor", {
      type: "plane",
      width: 1,
      depth: 1,
    });
    const ball: IAutoMovieModelPart = primitive("ball", {
      type: "sphere",
      radius: 1,
    });
    assert.deepEqual(
      read([plane, ball]).map(({ id }) => id),
      ["ball"],
    );
    assert.deepEqual(
      prepareModelShapes({ properties: null, parts: [ball], cells: new Map() })(
        [ball],
      ),
      [],
    );
  });

  it("gives a cell its own corners and faces", () => {
    const cell: IAutoMovieCompiledModel.ICell = createModelCell([
      { x: 0, y: 0, z: 0 },
      { x: 1, y: 0, z: 0 },
      { x: 0, y: 1, z: 0 },
      { x: 0, y: 0, z: 1 },
    ]).cell!;
    const part: IAutoMovieModelPart = {
      ...primitive("wedge", { type: "sphere", radius: 1 }),
      geometry: cell.geometry,
    };
    const model = {
      properties: PROPERTIES,
      parts: [part],
      cells: new Map([["wedge", cell]]),
    };
    const [shape]: IAutoMoviePhysicalShape[] = prepareModelShapes(model)([part]);
    assert.ok(shape!.kind === "hull");
    assert.deepEqual(shape.points, cell.points);
    assert.equal(shape.hull!.faces.length, 4);
  });

  it("follows a posed part and reads a line laid again at its new length", () => {
    const line: IAutoMovieModelPart = primitive("line", {
      type: "cylinder",
      radius: 0.1,
      height: 2,
    });
    const longer: IAutoMovieModelPart = primitive(
      "line",
      { type: "cylinder", radius: 0.1, height: 3 },
      7,
    );
    const reader: ReturnType<typeof prepareModelShapes> = prepareModelShapes({
      properties: PROPERTIES,
      parts: [line],
      cells: new Map(),
    });
    const [posed]: IAutoMoviePhysicalShape[] = reader([longer]);
    assert.equal(posed!.transform.position.x, 7);
    assert.ok(nclose(reach(posed!, { x: 0, y: 1, z: 0 }), 1.5, 1e-12));
    const [rest]: IAutoMoviePhysicalShape[] = reader([line]);
    assert.ok(nclose(reach(rest!, { x: 0, y: 1, z: 0 }), 1, 1e-12));
  });

  it("keeps later reads intact when a caller edits a collider", () => {
    const parts: IAutoMovieModelPart[] = [
      primitive("stub", { type: "cylinder", radius: 1, height: 1 }),
    ];
    const reader: ReturnType<typeof prepareModelShapes> = prepareModelShapes({
      properties: PROPERTIES,
      parts,
      cells: new Map(),
    });
    const [first]: IAutoMoviePhysicalShape[] = reader(parts);
    assert.ok(first!.kind === "hull");
    const expected: IAutoMovieVector3 = { ...first.points[0]! };
    first.points[0]!.x = 42;
    first.transform.position.y = 13;
    const [second]: IAutoMoviePhysicalShape[] = reader(parts);
    assert.ok(second!.kind === "hull");
    assert.deepEqual(second.points[0], expected);
    assert.equal(second.transform.position.y, 0);
  });
});
