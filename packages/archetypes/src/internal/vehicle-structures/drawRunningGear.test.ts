import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { BICYCLE_INPUTS } from "../../executable/cases/internal/BICYCLE_INPUTS";
import { CART_INPUTS } from "../../executable/cases/internal/CART_INPUTS";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeBicycle } from "../../templates/vehicles/AutoMovieArchetypeBicycle";
import { AutoMovieArchetypeDragged } from "../../templates/vehicles/AutoMovieArchetypeDragged";
import { AutoMovieArchetypeLugWrench } from "../../templates/vehicles/AutoMovieArchetypeLugWrench";
import { AutoMovieArchetypeServiceJack } from "../../templates/vehicles/AutoMovieArchetypeServiceJack";
import { AutoMovieArchetypeServiceWheel } from "../../templates/vehicles/AutoMovieArchetypeServiceWheel";
import { AutoMovieArchetypeShoppingTrolley } from "../../templates/vehicles/AutoMovieArchetypeShoppingTrolley";
import { AutoMovieArchetypeWheelFastener } from "../../templates/vehicles/AutoMovieArchetypeWheelFastener";
import { AutoMovieArchetypeWheelHub } from "../../templates/vehicles/AutoMovieArchetypeWheelHub";
import { AutoMovieArchetypeWheelService } from "../../templates/vehicles/AutoMovieArchetypeWheelService";
import { assertDetailSelection } from "../test/archetypes/assertDetailSelection";
import { assertFitting } from "../test/archetypes/assertFitting";

/** One model for each form that the running gear is dressed with. */
describe("drawRunningGear", (): void => {
  test("keeps both wheel bores and the pedals on their moving axes", () => {
    const pair = assertDetailSelection(
      (options) => AutoMovieArchetypePart.use(
        AutoMovieArchetypeBicycle.part({
          wheelDiameter: BICYCLE_INPUTS.wheelDiameter,
          bottomBracket: BICYCLE_INPUTS.bottomBracket,
          saddleHeight: BICYCLE_INPUTS.saddleHeight,
          handlebarWidth: BICYCLE_INPUTS.handlebarWidth,
          chainstay: BICYCLE_INPUTS.chainstay,
          saddleWidth: BICYCLE_INPUTS.saddleWidth,
          mass: BICYCLE_INPUTS.mass,
        }),
        options,
      ),
      "handlebar",
      [{ steering: [35], crank: [270] }],
    );
    for (const name of ["pedal-left", "pedal-right", "wheel-front", "wheel-rear",
      "wheel-front-rim", "wheel-rear-rim", "wheel-front-hub", "wheel-rear-hub"])
      assert.ok(pair.drawn.has(name), name);
  });

  test("the service builders draw the jack saddle, flange, wrench and clamping washer", () => {
    const jack: AutoMovieArchetypeWheelService.IPartParams = {
      mass: 6,
      jackLift: 0.09,
      jackRise: 0.03,
    };
    for (const [build, assemble, params] of [
      [AutoMovieArchetypeServiceJack.part, AutoMovieArchetypeWheelService.partJack, jack],
      [AutoMovieArchetypeWheelHub.part, AutoMovieArchetypeWheelService.partHub, { mass: 12 }],
      [AutoMovieArchetypeLugWrench.part, AutoMovieArchetypeWheelService.partWrench, { mass: 2 }],
      [AutoMovieArchetypeWheelFastener.part, AutoMovieArchetypeWheelService.partFastener, { mass: 0.24 }],
      [AutoMovieArchetypeServiceWheel.part, AutoMovieArchetypeWheelService.partWheel, { mass: 18 }],
    ] as const) {
      assert.deepEqual(
        AutoMovieArchetypePart.use(assemble(params), { detail: "high" }),
        AutoMovieArchetypePart.use(build(params), { detail: "high" }),
      );
    }
    const lifted = assertFitting(
      (options) => AutoMovieArchetypePart.use(AutoMovieArchetypeServiceJack.part(jack), options),
      "saddle",
      "saddle",
      [{ turn: [540] }, { turn: [1080] }],
    );
    assert.ok(lifted.drawn.has("crank-grip"));
    const hub = assertFitting(
      (options) => AutoMovieArchetypePart.use(AutoMovieArchetypeWheelHub.part({ mass: 12 }), options),
      "flange",
      "flange",
      [{ spin: [90] }, { spin: [180] }],
    );
    assert.ok(hub.drawn.has("pilot"));
    assertFitting(
      (options) => AutoMovieArchetypePart.use(AutoMovieArchetypeLugWrench.part({ mass: 2 }), options),
      "bar",
    );
    assertFitting(
      (options) => AutoMovieArchetypePart.use(AutoMovieArchetypeWheelService.partFastener({ mass: 0.24 }), options),
      "clamp",
      "clamp",
      [{ turn: [45] }, { turn: [90] }],
    );
  });

  test("turns a grip and crowns the castor below it, which still swivels", (): void => {
    assertDetailSelection(
      (options) => AutoMovieArchetypePart.use(
        AutoMovieArchetypeShoppingTrolley.part({ ...CART_INPUTS.trolley }),
        options,
      ),
      "handle",
      [{ frontLeftSwivel: [90], frontLeftSpin: [180] }],
    );
  });

  test("rolls the edges of a board", (): void => {
    assertDetailSelection(
      (options) => AutoMovieArchetypePart.use(
        AutoMovieArchetypeDragged.part({
          kind: "sledge",
          ...AutoMovieArchetypeDragged.REFERENCE,
        }),
        options,
      ),
      "bed",
      [],
    );
  });

  test("eases the six flats of a nut, which still turns", (): void => {
    assertDetailSelection(
      (options) => AutoMovieArchetypePart.use(
        AutoMovieArchetypeWheelFastener.part({ mass: 0.24 }),
        options,
      ),
      "head",
      [{ turn: [45] }],
    );
  });

  test("eases a tyre round its open bore", (): void => {
    const wheel = assertDetailSelection(
      (options) => AutoMovieArchetypePart.use(
        AutoMovieArchetypeServiceWheel.part({ mass: 18 }),
        options,
      ),
      "tyre",
      [],
    );
    assert.ok(wheel.drawn.has("rim"));
    // The axle stands one outer radius above the floor. The origin is on the tread.
    const { radius, rimRadius } = AutoMovieArchetypeWheelService.REFERENCE;
    const tyre = wheel.after("tyre");
    const radii = tyre.map(({ y, z }) => Math.sqrt((y - radius) * (y - radius) + z * z));
    assert.ok(Math.min(...radii) > 0);
    assert.ok(Math.abs(Math.min(...radii) - rimRadius) < 1e-12);
    assert.ok(Math.abs(Math.max(...radii) - radius) < 1e-12);
    assert.ok(Math.abs(Math.min(...tyre.map(({ y }) => y))) < 1e-12);
  });
});
