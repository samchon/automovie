import type { IAutoMovieAffordance, IAutoMovieModelPart, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeTransitBus } from "../../vehicles/AutoMovieArchetypeTransitBus";
import type { TransitBusBuilder } from "./TransitBusBuilder";
import { TRANSIT_BUS_FLOOR } from "./TRANSIT_BUS_FLOOR";
import { TRANSIT_BUS_HALF_WIDTH } from "./TRANSIT_BUS_HALF_WIDTH";
import { addTransitBusDeck } from "./addTransitBusDeck";

type Bus = ReturnType<TransitBusBuilder["build"]>;

function bus(): TransitBusBuilder {
  return new AutoMovieArchetypeBuilder({
    id: "transitBus",
    name: "low-floor transit bus",
    material: "steel",
    draw: new AutoMovieArchetypeDrawSession<AutoMovieArchetypeTransitBus.Dimension>("transitBus", { aisleWidth: "m" }, undefined),
  });
}

function near(actual: number | undefined, expected: number): void {
  assert.ok(actual !== undefined, `${expected} is stated`);
  assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} is not ${expected}`);
}

/** A box part's size and centre. */
function box(built: Bus, id: string): { size: IAutoMovieVector3; at: IAutoMovieVector3 } {
  const part: IAutoMovieModelPart | undefined = built.parts.find(
    (candidate: IAutoMovieModelPart): boolean => candidate.id === id,
  );
  assert.ok(part !== undefined, `${id} is built`);
  const { geometry, transform } = part;
  assert.ok(geometry.type === "primitive" && geometry.shape.type === "box", `${id} is a box`);
  assert.ok(transform !== null, `${id} is placed`);
  const { width, height, depth } = geometry.shape;
  return { size: { x: width, y: height, z: depth }, at: transform.translation };
}

describe("addTransitBusDeck", (): void => {
  test("lays a deck edge on each side from the start to the end station, flush with the floor and the side", (): void => {
    const builder: TransitBusBuilder = bus();
    addTransitBusDeck(builder, 1, 3, "mid");
    const built: Bus = builder.build(1000);
    for (const side of [-1, 1]) {
      const edge = box(built, `deck-edge-mid-${side}`);
      near(edge.size.z, 2);
      near(edge.at.z, 2);
      near(edge.at.y + edge.size.y / 2, TRANSIT_BUS_FLOOR);
      near(side * edge.at.x + edge.size.x / 2, TRANSIT_BUS_HALF_WIDTH);
    }
  });
});
