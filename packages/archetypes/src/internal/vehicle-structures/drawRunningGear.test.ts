import { describe, test } from "vitest";

import { CART_INPUTS } from "../../executable/cases/internal/CART_INPUTS";
import { AutoMovieArchetypeDragged as Dragged } from "../../models/vehicles/land/AutoMovieArchetypeDragged";
import { AutoMovieArchetypeServiceWheel as ServiceWheel } from "../../models/vehicles/land/AutoMovieArchetypeServiceWheel";
import { AutoMovieArchetypeShoppingTrolley as ShoppingTrolley } from "../../models/vehicles/land/AutoMovieArchetypeShoppingTrolley";
import { AutoMovieArchetypeWheelFastener as WheelFastener } from "../../models/vehicles/land/AutoMovieArchetypeWheelFastener";
import { assertDetailSelection } from "../test/archetypes/assertDetailSelection";

/** One model for each form that the running gear is dressed with. */
describe("drawRunningGear", (): void => {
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
    assertDetailSelection(
      (options) => ServiceWheel.create({ mass: 18, ...options }),
      "tyre",
      [],
    );
  });
});
