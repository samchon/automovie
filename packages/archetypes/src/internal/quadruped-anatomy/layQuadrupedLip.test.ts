import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieModelPart } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { geometryQuadrupedLip } from "./geometryQuadrupedLip";
import { layQuadrupedLip } from "./layQuadrupedLip";

describe("layQuadrupedLip", (): void => {
  const head = { poll: { x: 0, y: 1.5, z: 0.5 }, nose: { x: 0, y: 1, z: 1 }, headRadius: 0.1 };
  const profile = { radius: 0.3, root: 0.8 };

  test("lays one lip rod from its root to its tip", (): void => {
    const builder = new AutoMovieArchetypeBuilder<never, never>({
      name: "lip fixture",
      draw: new AutoMovieArchetypeDrawSession<never>("lip", {}, undefined),
      material: "skin",
    }).box("marker", { x: 1 / 8, y: 1 / 8, z: 1 / 8 }, { x: 0, y: 0, z: 0 });
    layQuadrupedLip(builder, head, profile, "#6b4a2b");
    const lip: IAutoMovieModelPart | undefined = builder.build(1).parts.find((part: IAutoMovieModelPart): boolean => part.id === "lip");
    assert.ok(lip !== undefined && lip.transform !== null);
    const geometry = geometryQuadrupedLip(head, profile);
    const middle = AutoMovieEngineVector3.scale(AutoMovieEngineVector3.add(geometry.root, geometry.tip), 0.5);
    assert.ok(AutoMovieEngineVector3.distance(lip.transform.translation, middle) <= 1e-12);
    assert.ok(lip.geometry.type === "primitive" && lip.geometry.shape.type === "capsule");
    assert.equal(lip.geometry.shape.radius, geometry.radius);
  });
});
