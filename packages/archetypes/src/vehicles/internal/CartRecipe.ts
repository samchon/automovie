import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeCart } from "../AutoMovieArchetypeCart";
import { CART_BANDS } from "../constants/CART_BANDS";
import { createCartMeasures } from "./createCartMeasures";
import { createCartParts } from "./createCartParts";

/*
 * The recipe values AutoMovieArchetypeCart publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace CartRecipe {
  /* Each kind's model name. */
  export const NAMES: Readonly<Record<AutoMovieArchetypeCart.Kind, string>> = {
    trolley: "shopping trolley",
    wheelbarrow: "wheelbarrow",
    cart: "two-wheeled cart",
    rickshaw: "rickshaw",
    chariot: "chariot",
    limber: "limber",
    wagon: "wagon",
    carriage: "brougham",
  };

  /*
   * What each kind rests on and on what ground, for its body's friction
   * (`AutoMovieArchetypeFriction`): a wheelbarrow's pneumatic tyre on concrete,
   * a wagon's iron tyres on stone. The other kinds' tyres no source read names,
   * so their bodies carry no friction until one does: the trolley's castor
   * treads, the cart's and the carriage's tyres (rubber or iron), the
   * rickshaw's (the Hong Kong rules of 1882 give its tyre's width only), the
   * chariot's (rawhide or wood) and the limber's.
   */
  export const RESTS: Readonly<
    Record<AutoMovieArchetypeCart.Kind, AutoMovieArchetypeCart.IRestsEntry>
  > = {
    trolley: {},
    wheelbarrow: { rests: "rubber" },
    cart: {},
    rickshaw: {},
    chariot: {},
    limber: {},
    wagon: { rests: "steel", ground: "stone" },
    carriage: {},
  };

  /* The moved constant {@link createCartMeasures.GRIP}. */
  export const GRIP: typeof createCartMeasures.GRIP = createCartMeasures.GRIP;

  /* The moved constant {@link createCartMeasures.SINGLE_TREE}. */
  export const SINGLE_TREE: typeof createCartMeasures.SINGLE_TREE = createCartMeasures.SINGLE_TREE;

  /* The moved constant {@link createCartMeasures.REST}. */
  export const REST: typeof createCartMeasures.REST = createCartMeasures.REST;

  /* The moved constant {@link createCartMeasures.LINES}. */
  export const LINES: typeof createCartMeasures.LINES = createCartMeasures.LINES;

  /* The moved constant {@link createCartMeasures.LINE}. */
  export const LINE: typeof createCartMeasures.LINE = createCartMeasures.LINE;

  /* The moved constant {@link createCartMeasures.TRACE}. */
  export const TRACE: typeof createCartMeasures.TRACE = createCartMeasures.TRACE;

  /* The moved constant {@link createCartMeasures.RICKSHAW_SEAT}. */
  export const RICKSHAW_SEAT: typeof createCartMeasures.RICKSHAW_SEAT =
    createCartMeasures.RICKSHAW_SEAT;

  /* The moved constant {@link createCartMeasures.RICKSHAW_SHAFTS}. */
  export const RICKSHAW_SHAFTS: typeof createCartMeasures.RICKSHAW_SHAFTS =
    createCartMeasures.RICKSHAW_SHAFTS;

  /* The moved constant {@link createCartMeasures.RICKSHAW_SEAT_WIDTH}. */
  export const RICKSHAW_SEAT_WIDTH: typeof createCartMeasures.RICKSHAW_SEAT_WIDTH =
    createCartMeasures.RICKSHAW_SEAT_WIDTH;

  /* The moved constant {@link createCartMeasures.RICKSHAW_FOOTBOARD}. */
  export const RICKSHAW_FOOTBOARD: typeof createCartMeasures.RICKSHAW_FOOTBOARD =
    createCartMeasures.RICKSHAW_FOOTBOARD;

  /* The moved constant {@link createCartParts.LIMBER}. */
  export const LIMBER: typeof createCartParts.LIMBER = createCartParts.LIMBER;

  /* The moved constant {@link createCartParts.WAGON}. */
  export const WAGON: typeof createCartParts.WAGON = createCartParts.WAGON;

  /* The moved constant {@link createCartParts.CARRIAGE}. */
  export const CARRIAGE: typeof createCartParts.CARRIAGE = createCartParts.CARRIAGE;

  /* Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<AutoMovieArchetypeCart.Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    length: "m",
    width: "m",
    handleHeight: "m",
    handleSpacing: "m",
    gripDiameter: "m",
    wheelDiameter: "m",
    track: "m",
    shaftLength: "m",
    clearance: "m",
    seatHeight: "m",
    gripHeight: "m",
    floorWidth: "m",
    floorDepth: "m",
    railHeight: "m",
    poleLength: "m",
    withersHeight: "m",
    girth: "m",
    height: "m",
    bedDepth: "m",
    frontWheelDiameter: "m",
    wheelbase: "m",
    mass: "kg",
  };

  /* The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<
      AutoMovieArchetypeCart.Kind,
      Readonly<
        Partial<
          Record<AutoMovieArchetypeCart.Dimension, IAutoMovieArchetypeBand>
        >
      >
    >
  > = CART_BANDS;
}
