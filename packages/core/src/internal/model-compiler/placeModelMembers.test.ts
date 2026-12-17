import { nclose, qclose, vclose } from "@automovie/config";
import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { prepareCompose } from "../rigid-transforms/rigidTransform/prepareCompose";
import type { IModelContext } from "./IModelContext";
import { createModelContext } from "./createModelContext";
import { placeModelMembers } from "./placeModelMembers";

const TOP: IAutoMovieModelElement = {
  id: "top",
  shape: { type: "box", width: 1.2, height: 0.04, depth: 0.8 },
};
const LEG: IAutoMovieModelElement = {
  id: "leg",
  shape: { type: "cylinder", radius: 0.03, height: 0.7 },
};

function declare(
  parts: readonly IAutoMovieModelElement[],
  connections: readonly IAutoMovieModelConnection[],
): IAutoMovieModelDeclaration {
  return {
    name: "table",
    dimensions: {
      family: "table",
      values: {},
      choices: {},
      bands: {},
      figures: {},
      units: {},
    },
    parts,
    connections,
    physics: null,
  };
}

function place(
  parts: readonly IAutoMovieModelElement[],
  connections: readonly IAutoMovieModelConnection[],
): IModelContext {
  const context: IModelContext = createModelContext(
    declare(parts, connections),
    new Map(),
  );
  placeModelMembers(context);
  return context;
}

/** A point of a part, in the model. */
function read(
  context: IModelContext,
  id: string,
  local: Partial<IAutoMovieVector3>,
): IAutoMovieVector3 {
  assert.deepEqual(context.errors, []);
  return prepareCompose(context.members.get(id)!.frame!)({
    position: { x: 0, y: 0, z: 0, ...local },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  }).position;
}

describe("placeModelMembers", () => {
  it("brings the child's anchor onto the parent's", () => {
    const context: IModelContext = place(
      [LEG, TOP],
      [
        {
          parent: { part: null, offset: { y: 0.74 } },
          child: { part: "top", align: { y: "max" } },
        },
        {
          parent: {
            part: "top",
            align: { x: "min", y: "min", z: "max" },
            offset: { x: 0.05, z: -0.05 },
          },
          child: { part: "leg", align: { y: "max" } },
        },
      ],
    );
    assert.ok(
      vclose(read(context, "leg", { y: 0.35 }), { x: -0.55, y: 0.7, z: 0.35 }),
    );
    assert.ok(
      vclose(read(context, "leg", { y: -0.35 }), { x: -0.55, y: 0, z: 0.35 }),
    );
  });

  it("shifts, turns, then reaches along the turned axes", () => {
    const context: IModelContext = place(
      [LEG],
      [
        {
          parent: {
            part: null,
            offset: { x: 1 },
            turn: { y: 90 },
            reach: { x: 0.5 },
          },
          child: { part: "leg" },
        },
      ],
    );
    // A quarter turn about +Y takes +X to -Z.
    assert.ok(vclose(read(context, "leg", {}), { x: 1, y: 0, z: -0.5 }));
  });

  it("turns a placed part with the child's own anchor", () => {
    const anchor = { offset: { x: 0.1, y: 0.2 }, turn: { x: 20, y: 50, z: 70 } };
    const context: IModelContext = place(
      [LEG],
      [
        {
          parent: { part: null, ...anchor },
          child: { part: "leg", ...anchor },
        },
      ],
    );
    const { position, rotation } = context.members.get("leg")!.frame!;
    assert.ok(vclose(position, { x: 0, y: 0, z: 0 }));
    assert.ok(qclose(rotation, { x: 0, y: 0, z: 0, w: 1 }));
  });

  it("ends a strut on both its anchors", () => {
    const from: IAutoMovieVector3 = { x: -0.2, y: 0, z: 0.1 };
    const to: IAutoMovieVector3 = { x: 0.3, y: 0.9, z: -0.4 };
    const context: IModelContext = place(
      [
        {
          id: "rail",
          shape: {
            type: "strut",
            radius: 0.02,
            from: { part: null, offset: from },
            to: { part: null, offset: to },
          },
        },
      ],
      [],
    );
    const half: number = Math.hypot(0.5, 0.9, 0.5) / 2;
    assert.ok(vclose(read(context, "rail", { y: -half }), from));
    assert.ok(vclose(read(context, "rail", { y: half }), to));
    const geometry = context.members.get("rail")!.form!.solids[0]!.geometry;
    assert.ok(geometry.type === "primitive");
    assert.ok(geometry.shape.type === "cylinder");
    assert.ok(nclose(geometry.shape.height, 2 * half));
  });

  it("places an assembly by one of its own parts", () => {
    const table: IAutoMovieModelDeclaration = declare(
      [TOP, LEG],
      [
        {
          parent: { part: "top", align: { x: "max", y: "min" } },
          child: { part: "leg", align: { y: "max" } },
        },
      ],
    );
    const context: IModelContext = place(
      [{ id: "desk", shape: { type: "assembly", model: table } }],
      [
        {
          parent: { part: null },
          child: { part: "desk/leg", align: { y: "min" } },
        },
      ],
    );
    assert.ok(
      vclose(read(context, "desk", { x: 0.6, y: -0.02 }), {
        x: 0,
        y: 0.7,
        z: 0,
      }),
    );
  });

  it("forms equal shapes once", () => {
    const context: IModelContext = place(
      [LEG, { ...LEG, id: "other" }, TOP],
      [],
    );
    assert.equal(
      context.members.get("leg")!.form,
      context.members.get("other")!.form,
    );
    assert.equal(context.forms.size, 2);
  });

  it("refuses parts that place one another", () => {
    const { errors } = place(
      [TOP, LEG],
      [
        { parent: { part: "top" }, child: { part: "leg" } },
        { parent: { part: "leg" }, child: { part: "top" } },
      ],
    );
    assert.equal(errors.length, 1);
    assert.deepEqual(
      new Set(errors[0]!.value as string[]),
      new Set(["leg", "top"]),
    );
  });

  it("refuses a part it was not given, and a part placed on itself", () => {
    for (const parent of ["bottom", "leg"])
      assert.deepEqual(
        place(
          [LEG],
          [{ parent: { part: parent }, child: { part: "leg" } }],
        ).errors.map(({ axis }) => axis),
        ["leg"],
      );
  });

  it("keeps a part on the model's frame when nothing places it", () => {
    const frame: IAutoMovieRigidTransform = place([LEG], []).members.get("leg")!
      .frame!;
    assert.deepEqual(frame, {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    });
  });
});
