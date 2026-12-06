import type { IAutoMovieAffordance, IAutoMovieModelPart, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeTransitBus } from "../../vehicles/AutoMovieArchetypeTransitBus";
import type { TransitBusBuilder } from "./TransitBusBuilder";
import { TRANSIT_BUS_ARCH_HALF } from "./TRANSIT_BUS_ARCH_HALF";
import { TRANSIT_BUS_ARCH_TOP } from "./TRANSIT_BUS_ARCH_TOP";
import { TRANSIT_BUS_FLOOR } from "./TRANSIT_BUS_FLOOR";
import { TRANSIT_BUS_HALF_WIDTH } from "./TRANSIT_BUS_HALF_WIDTH";
import { TRANSIT_BUS_WALL } from "./TRANSIT_BUS_WALL";
import { addTransitBusWheelHousing } from "./addTransitBusWheelHousing";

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

describe("addTransitBusWheelHousing", (): void => {
  const builder: TransitBusBuilder = bus();
  addTransitBusWheelHousing(builder, 1, 2, "arch");
  const built: Bus = builder.build(1000);

  test("covers the arch from the wall to the well's inboard edge, its top at the arch's", (): void => {
    const cover = box(built, "arch-cover");
    near(cover.at.y + cover.size.y / 2, TRANSIT_BUS_ARCH_TOP);
    near(cover.at.x + cover.size.x / 2, TRANSIT_BUS_HALF_WIDTH - TRANSIT_BUS_WALL);
    near(cover.size.z, 2 * TRANSIT_BUS_ARCH_HALF);
    near(cover.at.z, 2);
  });

  test("walls the inboard side from the floor to the cover and closes both ends inside the arch", (): void => {
    const inner = box(built, "arch-inner");
    const cover = box(built, "arch-cover");
    near(inner.at.y - inner.size.y / 2, TRANSIT_BUS_FLOOR);
    near(inner.at.y + inner.size.y / 2, cover.at.y - cover.size.y / 2);
    near(inner.at.x - inner.size.x / 2, cover.at.x - cover.size.x / 2);
    for (const end of [-1, 1]) {
      const cap = box(built, `arch-end-${end}`);
      near(end * (cap.at.z - 2) + cap.size.z / 2, TRANSIT_BUS_ARCH_HALF);
    }
  });
});
