import type { IAutoMovieAffordance, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../test/src/support/unit";
import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { addTransitBusSeating } from "./addTransitBusSeating";

interface IBox {
  size: IAutoMovieVector3;
  at: IAutoMovieVector3;
  options: AutoMovieArchetypeBuilder.IOptions | undefined;
}

function record(): {
  boxes: Map<string, IBox>;
  affordances: IAutoMovieAffordance[];
  builder: Parameters<typeof addTransitBusSeating>[0];
} {
  const boxes: Map<string, IBox> = new Map();
  const affordances: IAutoMovieAffordance[] = [];
  return {
    boxes,
    affordances,
    builder: {
      box: (id, size, at, options): void => {
        assert.ok(!boxes.has(id), `${id} is laid once`);
        boxes.set(id, { size, at, options });
      },
      affordance: (affordance): void => {
        affordances.push(affordance);
      },
    },
  };
}

function near(actual: IAutoMovieVector3, x: number, y: number, z: number): void {
  assert.ok(
    Math.abs(actual.x - x) < 1e-12 && Math.abs(actual.y - y) < 1e-12 && Math.abs(actual.z - z) < 1e-12,
    `(${actual.x}, ${actual.y}, ${actual.z}) is not (${x}, ${y}, ${z})`,
  );
}

function box(boxes: Map<string, IBox>, id: string): IBox {
  const found: IBox | undefined = boxes.get(id);
  assert.ok(found !== undefined, `${id} is laid`);
  return found;
}

describe("addTransitBusSeating", (): void => {
  const support: AutoMovieArchetypeBuilder.IOptions = { color: "#111111" };

  test("lays seven street-side and four curb-side pairs, each a support, two cushions and two backs", (): void => {
    const { boxes, builder } = record();
    addTransitBusSeating(builder, 0.35, 0.6, support);
    assert.equal(boxes.size, 55);
    for (const z of [-2.42, -1.57, -0.72, 0.13, 0.98, 1.83, 2.68])
      assert.ok(boxes.has(`street-${z}-support`), `street ${z}`);
    for (const z of [-2.42, 0.98, 1.83, 2.68]) assert.ok(boxes.has(`curb-${z}-support`), `curb ${z}`);
    for (const z of [-1.57, -0.72, 0.13]) assert.ok(!boxes.has(`curb-${z}-support`), `no curb ${z}`);
  });

  test("seats a street pair a seat outboard of the aisle, its wall-side pad 12 mm narrower", (): void => {
    const { boxes, builder } = record();
    addTransitBusSeating(builder, 0.35, 0.6, support);
    const post: IBox = box(boxes, "street-0.98-support");
    near(post.size, 0.1, 0.4, 0.26);
    near(post.at, 0.71, 0.55, 0.765);
    assert.equal(post.options, support);
    const aisle: IBox = box(boxes, "street-0.98-cushion--1");
    near(aisle.size, 0.41, 0.06, 0.43);
    near(aisle.at, 0.505, 0.78, 0.765);
    const wall: IBox = box(boxes, "street-0.98-cushion-1");
    near(wall.size, 0.398, 0.06, 0.43);
    near(wall.at, 0.915, 0.78, 0.765);
    const back: IBox = box(boxes, "street-0.98-back--1");
    near(back.size, 0.41, 0.46, 0.07);
    near(back.at, 0.505, 1.04, 0.515);
  });

  test("mirrors a curb pair across the aisle, narrowing its own wall-side pad", (): void => {
    const { boxes, builder } = record();
    addTransitBusSeating(builder, 0.35, 0.6, support);
    near(box(boxes, "curb-0.98-support").at, -0.71, 0.55, 0.765);
    const wall: IBox = box(boxes, "curb-0.98-cushion--1");
    near(wall.size, 0.398, 0.06, 0.43);
    near(wall.at, -0.915, 0.78, 0.765);
    const aisle: IBox = box(boxes, "curb-0.98-cushion-1");
    near(aisle.size, 0.41, 0.06, 0.43);
    near(aisle.at, -0.505, 0.78, 0.765);
  });

  test("offers the seat on the street pair's aisle pad at its front edge", (): void => {
    const { affordances, builder } = record();
    addTransitBusSeating(builder, 0.35, 0.6, support);
    assert.equal(affordances.length, 1);
    const [seat] = affordances;
    assert.ok(seat !== undefined, "the seat is offered");
    assert.equal(seat.id, "seat");
    assert.equal(seat.kind, "seat");
    near(seat.frame.translation, 0.505, 0.81, 0.98);
    assert.equal(seat.width, 0.41);
    assert.equal(seat.depth, 0.43);
    assert.equal(seat.back, 0.46);
  });
});
