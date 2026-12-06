import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieModelPart } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { geometryQuadrupedJaw } from "./geometryQuadrupedJaw";
import { layQuadrupedJaw } from "./layQuadrupedJaw";

describe("layQuadrupedJaw", (): void => {
  const head = { poll: { x: 0, y: 1.5, z: 0.5 }, nose: { x: 0, y: 1, z: 1 }, headRadius: 0.1 };
  const profile = { radius: 0.4, hinge: 0.2 };

  test("lays one jaw rod from its hinge to its chin", (): void => {
    const builder = new AutoMovieArchetypeBuilder<never, never>({
      name: "jaw fixture",
      draw: new AutoMovieArchetypeDrawSession<never>("jaw", {}, undefined),
      material: "skin",
    }).box("marker", { x: 1 / 8, y: 1 / 8, z: 1 / 8 }, { x: 0, y: 0, z: 0 });
    layQuadrupedJaw(builder, head, profile, "#6b4a2b");
    const jaw: IAutoMovieModelPart | undefined = builder.build(1).parts.find((part: IAutoMovieModelPart): boolean => part.id === "jaw");
    assert.ok(jaw !== undefined && jaw.transform !== null);
    const geometry = geometryQuadrupedJaw(head, profile);
    const middle = AutoMovieEngineVector3.scale(AutoMovieEngineVector3.add(geometry.hinge, geometry.chin), 0.5);
    assert.ok(AutoMovieEngineVector3.distance(jaw.transform.translation, middle) <= 1e-12);
    assert.ok(jaw.geometry.type === "primitive" && jaw.geometry.shape.type === "capsule");
    assert.equal(jaw.geometry.shape.radius, geometry.radius);
  });

  test("refuses a profile outside its shares", (): void => {
    const builder = new AutoMovieArchetypeBuilder<never, never>({
      name: "jaw fixture",
      draw: new AutoMovieArchetypeDrawSession<never>("jaw", {}, undefined),
      material: "skin",
    });
    assert.throws((): void => layQuadrupedJaw(builder, head, { radius: 1, hinge: 0.2 }, "#6b4a2b"), RangeError);
  });
});
