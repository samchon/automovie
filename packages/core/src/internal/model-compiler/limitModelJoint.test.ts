import { nclose } from "@automovie/config";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelJoint,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { compileModelDeclaration } from "./compileModelDeclaration";
import { prepareCompiledModel } from "./pose/prepareCompiledModel";

/** An arm 2 m long that lifts about one end, 1 m up. */
function lift(
  height: number,
  joint: Partial<IAutoMovieModelJoint> = {},
  point: string = "arm",
): ReturnType<typeof compileModelDeclaration> {
  const declaration: IAutoMovieModelDeclaration = {
    name: "arm",
    dimensions: {
      family: "arm",
      values: {},
      choices: {},
      bands: {},
      figures: {},
      units: {},
    },
    parts: [
      { id: "arm", shape: { type: "box", width: 2, height: 0.2, depth: 0.1 } },
      { id: "post", shape: { type: "box", width: 0.1, height: 1, depth: 0.1 } },
    ],
    connections: [
      { parent: { part: null, offset: { x: 1, y: 1 } }, child: { part: "arm" } },
    ],
    joints: [
      {
        id: "lift",
        kind: "hinge",
        at: { part: null, offset: { y: 1 }, facing: { out: { x: 0, y: 0, z: 1 } } },
        carries: ["arm"],
        travel: {
          point: { part: point, align: { x: "max", y: "min" } },
          plane: { part: null, offset: { y: height } },
        },
        ...joint,
      } as IAutoMovieModelJoint,
    ],
    sites: [
      {
        id: "corner",
        kind: "socket",
        at: { part: "arm", align: { x: "max", y: "min" } },
      },
    ],
    physics: null,
  };
  return compileModelDeclaration(declaration);
}

describe("limitModelJoint", () => {
  it("ends a turn where the point it carries meets the plane", () => {
    const result = lift(2);
    if (!result.success) assert.fail(JSON.stringify(result.errors, null, 2));
    const { model } = result.value;
    const travel: number = model.affordances[0]!.travel!;
    assert.ok(travel > 0 && travel < 90);
    const posed = prepareCompiledModel(model).pose({ lift: travel });
    assert.ok(posed.success);
    const corner = posed.value!.affordances.find(({ id }) => id === "corner")!;
    assert.ok(nclose(corner.frame.translation.y, 2, 1e-12));
  });

  it("refuses a plane out of reach, a point it does not carry and a slide", () => {
    for (const result of [
      lift(4),
      lift(2, {}, "post"),
      lift(2, { kind: "slider" } as Partial<IAutoMovieModelJoint>),
    ]) {
      assert.equal(result.success, false);
      assert.deepEqual(
        result.success ? [] : result.errors.map(({ axis }) => axis),
        ["lift"],
      );
    }
  });
});
