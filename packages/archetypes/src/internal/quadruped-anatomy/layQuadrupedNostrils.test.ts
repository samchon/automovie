import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieModelPart } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { geometryQuadrupedNostrils } from "./geometryQuadrupedNostrils";
import { layQuadrupedNostrils } from "./layQuadrupedNostrils";

describe("layQuadrupedNostrils", (): void => {
  const head = { poll: { x: 0, y: 1.5, z: 0.5 }, nose: { x: 0, y: 1, z: 1 }, headRadius: 0.1 };
  const profile = { radius: 0.2, back: 0.1 };

  test("lays a ball at each nostril of the profile's geometry", (): void => {
    const builder = new AutoMovieArchetypeBuilder<never, never>({
      name: "nostrils fixture",
      draw: new AutoMovieArchetypeDrawSession<never>("nostrils", {}, undefined),
      material: "skin",
    }).box("marker", { x: 1 / 8, y: 1 / 8, z: 1 / 8 }, { x: 0, y: 0, z: 0 });
    layQuadrupedNostrils(builder, head, profile, "#2b1d14");
    const parts = builder.build(1).parts;
    const pair = geometryQuadrupedNostrils(head, profile);
    for (const [id, at] of [
      ["leftNostril", pair.left],
      ["rightNostril", pair.right],
    ] satisfies [string, typeof pair.left][]) {
      const part: IAutoMovieModelPart | undefined = parts.find((each: IAutoMovieModelPart): boolean => each.id === id);
      assert.ok(part !== undefined && part.transform !== null, id);
      assert.ok(AutoMovieEngineVector3.distance(part.transform.translation, at) <= 1e-12, id);
      assert.ok(part.geometry.type === "primitive" && part.geometry.shape.type === "sphere", id);
      assert.equal(part.geometry.shape.radius, pair.radius, id);
    }
  });
});
