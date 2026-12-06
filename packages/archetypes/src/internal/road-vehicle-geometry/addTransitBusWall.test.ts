import type { IAutoMovieAffordance, IAutoMovieModelPart, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeTransitBus } from "../../vehicles/AutoMovieArchetypeTransitBus";
import type { TransitBusBuilder } from "./TransitBusBuilder";
import { TRANSIT_BUS_HALF_WIDTH } from "./TRANSIT_BUS_HALF_WIDTH";
import { addTransitBusWall } from "./addTransitBusWall";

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

/** One side's wall from station -0.6 to 2.3, a run of two 1.45 m bays. */
function wall(side: -1 | 1): Bus {
  const builder: TransitBusBuilder = bus();
  addTransitBusWall(builder, side, -0.6, 2.3, "wall");
  return builder.build(1000);
}

describe("addTransitBusWall", (): void => {
  test("splits the run into the fewest bays of at most 1.45 m, a 7 cm post and a window each", (): void => {
    const built: Bus = wall(-1);
    for (const i of [0, 1]) {
      const post = box(built, `wall-post-${i}`);
      const window = box(built, `wall-window-${i}`);
      near(post.size.z + window.size.z, 1.45);
      near(post.at.z - post.size.z / 2, -0.6 + 1.45 * i);
      near(window.at.z - window.size.z / 2, post.at.z + post.size.z / 2);
      near(-post.at.x + post.size.x / 2, TRANSIT_BUS_HALF_WIDTH);
    }
    assert.ok(built.parts.every((part: IAutoMovieModelPart): boolean => part.id !== "wall-post-2"));
  });

  test("heads only the right side's wall over the windows", (): void => {
    assert.ok(wall(1).parts.some((part: IAutoMovieModelPart): boolean => part.id === "wall-header"));
    assert.ok(wall(-1).parts.every((part: IAutoMovieModelPart): boolean => part.id !== "wall-header"));
  });
});
