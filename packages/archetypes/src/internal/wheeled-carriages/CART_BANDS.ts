import type {
  IAutoMovieModelBand,
  IAutoMovieModelFigures,
} from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import { CART_READINGS } from "./CART_READINGS";
import { CART_MODELS } from "./CART_MODELS";
import { CART_SOURCES } from "./CART_SOURCES";

/**
 * The band of each free dimension of a cart, by kind, with the source it was
 * read at, a read model's own figures being `MODELS`'s and not bands. The horse and harness are measured separately.
 */
export const CART_BANDS: Readonly<
  Record<AutoMovieArchetypeCart.Kind, Readonly<Partial<Record<AutoMovieArchetypeCart.Dimension, IAutoMovieModelBand | IAutoMovieModelFigures<AutoMovieArchetypeCart.Dimension>>>>>
> = {
  trolley: {},
  wheelbarrow: {
    length: AutoMovieArchetypeBand.metres(1.45, 1.45, CART_SOURCES.barrow),
    width: AutoMovieArchetypeBand.metres(0.59, 0.59, CART_SOURCES.barrow),
    wheelDiameter: AutoMovieArchetypeBand.metres(0.4, 0.4, CART_SOURCES.barrow),
    mass: AutoMovieArchetypeBand.of("kg", 18.6, 18.6, CART_SOURCES.barrow),
    handleHeight: AutoMovieArchetypeBand.metres(
      0.62,
      0.62,
      `${CART_SOURCES.barrow}: its overall height`,
    ),
    gripDiameter: AutoMovieArchetypeBand.metres(
      0.038,
      0.038,
      `${CART_SOURCES.barrow}: the handgrip M-970-Z RUB`,
    ),
    gripLength: AutoMovieArchetypeBand.metres(
      CART_READINGS.grip,
      CART_READINGS.grip,
      `${CART_SOURCES.barrow}: the handgrip M-970-Z RUB`,
    ),
    trayLength: AutoMovieArchetypeBand.metres(
      0.88,
      0.88,
      `${CART_SOURCES.barrow}: its tray`,
    ),
    trayDepth: AutoMovieArchetypeBand.metres(
      0.3,
      0.3,
      `${CART_SOURCES.barrow}: its tray`,
    ),
    sheet: AutoMovieArchetypeBand.metres(
      0.0012,
      0.0012,
      `${CART_SOURCES.barrow}: its tray`,
    ),
    wheelWidth: AutoMovieArchetypeBand.metres(
      0.1,
      0.1,
      `${CART_SOURCES.barrow}: the wheel M-800-L4`,
    ),
  },
  cart: {
    clearance: AutoMovieArchetypeBand.metres(
      8 * AutoMovieArchetypeUnits.INCH,
      20 * AutoMovieArchetypeUnits.INCH,
      'IVC Carriage, Types of Horse Carriage Shafts: "there should be 8-20" of clearance from the horse to the closest part of the vehicle" (https://www.ivccarriage.com/blogs/ivc-carriage/types-of-horse-carriage-shafts)',
    ),
  },
  rickshaw: {},
  chariot: {
    wheelDiameter: AutoMovieArchetypeBand.across(
      CART_MODELS.figures.chariot,
      "wheelDiameter",
      CART_SOURCES.chariot,
      { most: 0.97 },
    ),
    track: AutoMovieArchetypeBand.metres(1.57, 1.8, CART_SOURCES.chariot),
    floorWidth: AutoMovieArchetypeBand.metres(0.92, 1.11, CART_SOURCES.chariot),
    floorDepth: AutoMovieArchetypeBand.across(
      CART_MODELS.figures.chariot,
      "floorDepth",
      CART_SOURCES.chariot,
      { most: 0.54 },
    ),
    railHeight: AutoMovieArchetypeBand.across(
      CART_MODELS.figures.chariot,
      "railHeight",
      `${CART_SOURCES.chariot}: Carter's greatest heights of the body, taken from the floor, borrowed by the chariots whose rows give none`,
    ),
    poleLength: AutoMovieArchetypeBand.across(
      CART_MODELS.figures.chariot,
      "poleLength",
      CART_SOURCES.chariot,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      24,
      30,
      "the Florence chariot's 24 kg (Decker 1986) and its Hildesheim replica's under 30 kg, H. Koepp-Junk in Chasing Chariots (Sidestone 2013) (https://www.sidestone.com/openaccess/9789088902093.pdf)",
    ),
  },
  limber: {
    wheelDiameter: AutoMovieArchetypeBand.metres(
      57 * AutoMovieArchetypeUnits.INCH,
      57 * AutoMovieArchetypeUnits.INCH,
      `${CART_SOURCES.limber}: height of wheel 57 in, every field carriage's`,
    ),
    track: AutoMovieArchetypeBand.metres(
      60 * AutoMovieArchetypeUnits.INCH,
      60 * AutoMovieArchetypeUnits.INCH,
      `${CART_SOURCES.limber}: track 60 in`,
    ),
    length: AutoMovieArchetypeBand.metres(
      52.85 * AutoMovieArchetypeUnits.INCH,
      52.85 * AutoMovieArchetypeUnits.INCH,
      `${CART_SOURCES.limber}: the limber's length without wheels or pole, 52.85 in`,
    ),
    poleLength: AutoMovieArchetypeBand.metres(
      (161.2 - 52.85) * AutoMovieArchetypeUnits.INCH,
      (161.2 - 52.85) * AutoMovieArchetypeUnits.INCH,
      `${CART_SOURCES.limber}: the pole beyond the frame, the limber's 161.2 in without wheels less its 52.85 in without wheels or pole`,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      860 * AutoMovieArchetypeUnits.POUND,
      860 * AutoMovieArchetypeUnits.POUND,
      `${CART_SOURCES.limber}: the limber complete without implements, 860 lb`,
    ),
  },
  wagon: {
    frontWheelDiameter: AutoMovieArchetypeBand.metres(
      46 * AutoMovieArchetypeUnits.INCH,
      46 * AutoMovieArchetypeUnits.INCH,
      `${CART_SOURCES.wagon}: front wheels 3 ft 10 in high`,
    ),
    wheelDiameter: AutoMovieArchetypeBand.metres(
      58 * AutoMovieArchetypeUnits.INCH,
      58 * AutoMovieArchetypeUnits.INCH,
      `${CART_SOURCES.wagon}: hind wheels 4 ft 10 in high`,
    ),
    track: AutoMovieArchetypeBand.metres(
      60 * AutoMovieArchetypeUnits.INCH,
      60 * AutoMovieArchetypeUnits.INCH,
      `${CART_SOURCES.wagon}: to track 5 ft from centre to centre of the wheels`,
    ),
    wheelbase: AutoMovieArchetypeBand.metres(
      73 * AutoMovieArchetypeUnits.INCH,
      73 * AutoMovieArchetypeUnits.INCH,
      `${CART_SOURCES.wagon}: the centre of the king-bolt hole to the centre of the back axle-tree, 6 ft 1 in, the king-bolt standing over the front axle`,
    ),
    poleLength: AutoMovieArchetypeBand.metres(
      128 * AutoMovieArchetypeUnits.INCH,
      128 * AutoMovieArchetypeUnits.INCH,
      `${CART_SOURCES.wagon}: the tongue, 10 ft 8 in long`,
    ),
    length: AutoMovieArchetypeBand.metres(
      120 * AutoMovieArchetypeUnits.INCH,
      120 * AutoMovieArchetypeUnits.INCH,
      `${CART_SOURCES.wagon}: the body 10 ft long at the bottom, inside`,
    ),
    width: AutoMovieArchetypeBand.metres(
      42 * AutoMovieArchetypeUnits.INCH,
      42 * AutoMovieArchetypeUnits.INCH,
      `${CART_SOURCES.wagon}: the body 3 ft 6 in wide, inside`,
    ),
    bedDepth: AutoMovieArchetypeBand.metres(
      24 * AutoMovieArchetypeUnits.INCH,
      24 * AutoMovieArchetypeUnits.INCH,
      `${CART_SOURCES.wagon}: the body 2 ft deep, inside`,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      1950 * AutoMovieArchetypeUnits.POUND,
      1950 * AutoMovieArchetypeUnits.POUND,
      `${CART_SOURCES.wagon}: weight of wagon about 1,950 pounds`,
    ),
  },
  carriage: {},
};
