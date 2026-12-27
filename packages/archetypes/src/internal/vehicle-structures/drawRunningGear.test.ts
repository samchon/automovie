import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { CART_INPUTS } from "../../executable/cases/internal/CART_INPUTS";
import { BICYCLE_INPUTS } from "../../executable/cases/internal/BICYCLE_INPUTS";
import { AutoMovieArchetypeBicycle as Bicycle } from "../../models/vehicles/land/AutoMovieArchetypeBicycle";
import { AutoMovieArchetypeLugWrench as Wrench } from "../../models/vehicles/land/AutoMovieArchetypeLugWrench";
import { AutoMovieArchetypeServiceJack as Jack } from "../../models/vehicles/land/AutoMovieArchetypeServiceJack";
import { AutoMovieArchetypeWheelHub as Hub } from "../../models/vehicles/land/AutoMovieArchetypeWheelHub";
import { AutoMovieArchetypeWheelService as Service } from "../../models/vehicles/land/AutoMovieArchetypeWheelService";
import { assertFitting } from "../test/archetypes/assertFitting";
import { AutoMovieArchetypeDragged as Dragged } from "../../models/vehicles/land/AutoMovieArchetypeDragged";
import { AutoMovieArchetypeServiceWheel as ServiceWheel } from "../../models/vehicles/land/AutoMovieArchetypeServiceWheel";
import { AutoMovieArchetypeShoppingTrolley as ShoppingTrolley } from "../../models/vehicles/land/AutoMovieArchetypeShoppingTrolley";
import { AutoMovieArchetypeWheelFastener as WheelFastener } from "../../models/vehicles/land/AutoMovieArchetypeWheelFastener";
import { assertDetailSelection } from "../test/archetypes/assertDetailSelection";

/** One model for each form that the running gear is dressed with. */
describe("drawRunningGear", (): void => {
  test("keeps both wheel bores and the pedals on their moving axes", () => {
    const pair = assertDetailSelection((options) => Bicycle.create({
      ...BICYCLE_INPUTS, stem: 0.105, ...options,
    }, 7), "handlebar", [{ steering: [35], crank: [270] }]);
    for (const name of ["pedal-left", "pedal-right", "wheel-front", "wheel-rear",
      "wheel-front-rim", "wheel-rear-rim", "wheel-front-hub", "wheel-rear-hub"])
      assert.ok(pair.drawn.has(name), name);
  });

  test("the service builders draw the jack saddle, flange, wrench and clamping washer", () => {
    const jack = { mass: 6, sizes: { jackLift: 0.09, jackRise: 0.03 } };
    for (const [create, assemble, params] of [
      [Jack.create, Service.createJack, jack],
      [Hub.create, Service.createHub, { mass: 12 }],
      [Wrench.create, Service.createWrench, { mass: 2 }],
      [WheelFastener.create, Service.createFastener, { mass: 0.24 }],
      [ServiceWheel.create, Service.createWheel, { mass: 18 }],
    ] as const) {
      const high = { ...params, detail: "high" } as const;
      assert.deepEqual(assemble(high), create(high));
    }
    const lifted = assertFitting((options) => Jack.create({ ...jack, ...options }), "saddle", "saddle",
      [{ turn: [540] }, { turn: [1080] }]);
    assert.ok(lifted.drawn.has("crank-grip"));
    const hub = assertFitting((options) => Hub.create({ mass: 12, ...options }), "flange", "flange",
      [{ spin: [90] }, { spin: [180] }]);
    assert.ok(hub.drawn.has("pilot"));
    assertFitting((options) => Wrench.create({ mass: 2, ...options }), "bar");
    assertFitting((options) => Service.createFastener({ mass: 0.24, ...options }), "clamp", "clamp",
      [{ turn: [45] }, { turn: [90] }]);
  });

  test("turns a grip and crowns the castor below it, which still swivels", (): void => {
    assertDetailSelection(
      (options) =>
        ShoppingTrolley.create({ ...CART_INPUTS.trolley, ...options }, 7),
      "handle",
      [{ frontLeftSwivel: [90], frontLeftSpin: [180] }],
    );
  });

  test("rolls the edges of a board", (): void => {
    assertDetailSelection(
      (options) =>
        Dragged.create({
          kind: "sledge",
          ...Dragged.REFERENCE.sledge,
          ...options,
        }),
      "bed",
      [],
    );
  });

  test("eases the six flats of a nut, which still turns", (): void => {
    assertDetailSelection(
      (options) => WheelFastener.create({ mass: 0.24, ...options }),
      "head",
      [{ turn: [45] }],
    );
  });

  test("eases a tyre round its open bore", (): void => {
    const wheel = assertDetailSelection(
      (options) => ServiceWheel.create({ mass: 18, ...options }),
      "tyre",
      [],
    );
    assert.ok(wheel.drawn.has("rim"));
    // The axle stands one outer radius above the floor. The origin is on the tread.
    const { radius, rimRadius } = wheel.dimensions;
    assert.ok(radius && rimRadius);
    const tyre = wheel.after("tyre");
    const radii = tyre.map(({ y, z }) => Math.sqrt((y - radius) * (y - radius) + z * z));
    assert.ok(Math.min(...radii) > 0);
    assert.ok(Math.abs(Math.min(...radii) - rimRadius) < 1e-12);
    assert.ok(Math.abs(Math.max(...radii) - radius) < 1e-12);
    assert.ok(Math.abs(Math.min(...tyre.map(({ y }) => y))) < 1e-12);
  });
});
