import type {
  IAutoMovieModelBand,
  IAutoMovieModelFigures,
  IAutoMovieModelValue,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeUnits } from "../../../../primitives/physics/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeCart } from "../support/AutoMovieArchetypeCart";
import { noted } from "../authored-measures/noted";
import { CART_MODELS } from "./CART_MODELS";
import { CART_READINGS } from "./CART_READINGS";
import { CART_SOURCES } from "./CART_SOURCES";
import type { ICartFigures } from "./ICartFigures";

/** The read chariots, whose figures bound the ones a chariot's own row lacks. */
const CHARIOTS: Readonly<Record<string, ICartFigures>> = CART_MODELS.figures.chariot;

/**
 * The band of each free dimension of a cart, by kind, with the source it was
 * read at, a read model's own figures being `MODELS`'s and not bands. The horse and harness are measured separately.
 */
export const CART_BANDS: Readonly<
  Record<AutoMovieArchetypeCart.Kind, Readonly<Partial<Record<AutoMovieArchetypeCart.Dimension, IAutoMovieModelBand | IAutoMovieModelValue | IAutoMovieModelFigures<AutoMovieArchetypeCart.Dimension>>>>>
> = {
  trolley: {},
  wheelbarrow: {
    length: AutoMovieArchetypeDraw.value("m", 1.45, CART_SOURCES.barrow),
    width: AutoMovieArchetypeDraw.value("m", 0.59, CART_SOURCES.barrow),
    wheelDiameter: AutoMovieArchetypeDraw.value("m", 0.4, CART_SOURCES.barrow),
    mass: AutoMovieArchetypeDraw.value("kg", 18.6, CART_SOURCES.barrow),
    handleHeight: AutoMovieArchetypeDraw.value(
      "m",
      0.62,
      noted(CART_SOURCES.barrow, "its overall height"),
    ),
    gripDiameter: AutoMovieArchetypeDraw.value(
      "m",
      0.038,
      noted(CART_SOURCES.barrow, "the handgrip M-970-Z RUB"),
    ),
    gripLength: AutoMovieArchetypeDraw.value(
      "m",
      CART_READINGS.grip,
      noted(CART_SOURCES.barrow, "the handgrip M-970-Z RUB"),
    ),
    trayLength: AutoMovieArchetypeDraw.value(
      "m",
      0.88,
      noted(CART_SOURCES.barrow, "its tray"),
    ),
    trayDepth: AutoMovieArchetypeDraw.value(
      "m",
      0.3,
      noted(CART_SOURCES.barrow, "its tray"),
    ),
    sheet: AutoMovieArchetypeDraw.value(
      "m",
      0.0012,
      noted(CART_SOURCES.barrow, "its tray"),
    ),
    wheelWidth: AutoMovieArchetypeDraw.value(
      "m",
      0.1,
      noted(CART_SOURCES.barrow, "the wheel M-800-L4"),
    ),
  },
  cart: {
    clearance: AutoMovieArchetypeDraw.band("m", 
      8 * AutoMovieArchetypeUnits.INCH,
      20 * AutoMovieArchetypeUnits.INCH,
      {
        type: "web",
        title: "IVC Carriage, Types of Horse Carriage Shafts",
        address: "https://www.ivccarriage.com/blogs/ivc-carriage/types-of-horse-carriage-shafts",
        reads: '"there should be 8-20" of clearance from the horse to the closest part of the vehicle"',
      },
    ),
  },
  rickshaw: {},
  chariot: {
    wheelDiameter: AutoMovieArchetypeDraw.across(
      CHARIOTS,
      "wheelDiameter",
      CART_SOURCES.chariot,
      { most: 0.97 },
    ),
    track: AutoMovieArchetypeDraw.band("m", 1.57, 1.8, CART_SOURCES.chariot),
    floorWidth: AutoMovieArchetypeDraw.band("m", 0.92, 1.11, CART_SOURCES.chariot),
    floorDepth: AutoMovieArchetypeDraw.across(
      CHARIOTS,
      "floorDepth",
      CART_SOURCES.chariot,
      { most: 0.54 },
    ),
    railHeight: AutoMovieArchetypeDraw.across(
      CHARIOTS,
      "railHeight",
      noted(
        CART_SOURCES.chariot,
        "Carter's greatest heights of the body, taken from the floor, borrowed by the chariots whose rows give none",
      ),
    ),
    poleLength: AutoMovieArchetypeDraw.across(
      CHARIOTS,
      "poleLength",
      CART_SOURCES.chariot,
    ),
    mass: AutoMovieArchetypeDraw.band("kg", 24, 30, {
      type: "web",
      title: "H. Koepp-Junk in Chasing Chariots (Sidestone 2013)",
      address: "https://www.sidestone.com/openaccess/9789088902093.pdf",
      reads: "the Florence chariot's 24 kg (Decker 1986) and its Hildesheim replica's under 30 kg",
    }),
  },
  limber: {
    wheelDiameter: AutoMovieArchetypeDraw.value(
      "m",
      57 * AutoMovieArchetypeUnits.INCH,
      noted(
        CART_SOURCES.limber,
        "height of wheel 57 in, every field carriage's",
      ),
    ),
    track: AutoMovieArchetypeDraw.value(
      "m",
      60 * AutoMovieArchetypeUnits.INCH,
      noted(CART_SOURCES.limber, "track 60 in"),
    ),
    length: AutoMovieArchetypeDraw.value(
      "m",
      52.85 * AutoMovieArchetypeUnits.INCH,
      noted(
        CART_SOURCES.limber,
        "the limber's length without wheels or pole, 52.85 in",
      ),
    ),
    poleLength: AutoMovieArchetypeDraw.value(
      "m",
      (161.2 - 52.85) * AutoMovieArchetypeUnits.INCH,
      noted(
        CART_SOURCES.limber,
        "the pole beyond the frame, the limber's 161.2 in without wheels less its 52.85 in without wheels or pole",
      ),
    ),
    mass: AutoMovieArchetypeDraw.value(
      "kg",
      860 * AutoMovieArchetypeUnits.POUND,
      noted(
        CART_SOURCES.limber,
        "the limber complete without implements, 860 lb",
      ),
    ),
  },
  wagon: {
    frontWheelDiameter: AutoMovieArchetypeDraw.value(
      "m",
      46 * AutoMovieArchetypeUnits.INCH,
      noted(CART_SOURCES.wagon, "front wheels 3 ft 10 in high"),
    ),
    wheelDiameter: AutoMovieArchetypeDraw.value(
      "m",
      58 * AutoMovieArchetypeUnits.INCH,
      noted(CART_SOURCES.wagon, "hind wheels 4 ft 10 in high"),
    ),
    track: AutoMovieArchetypeDraw.value(
      "m",
      60 * AutoMovieArchetypeUnits.INCH,
      noted(
        CART_SOURCES.wagon,
        "to track 5 ft from centre to centre of the wheels",
      ),
    ),
    wheelbase: AutoMovieArchetypeDraw.value(
      "m",
      73 * AutoMovieArchetypeUnits.INCH,
      noted(
        CART_SOURCES.wagon,
        "the centre of the king-bolt hole to the centre of the back axle-tree, 6 ft 1 in, the king-bolt standing over the front axle",
      ),
    ),
    poleLength: AutoMovieArchetypeDraw.value(
      "m",
      128 * AutoMovieArchetypeUnits.INCH,
      noted(CART_SOURCES.wagon, "the tongue, 10 ft 8 in long"),
    ),
    length: AutoMovieArchetypeDraw.value(
      "m",
      120 * AutoMovieArchetypeUnits.INCH,
      noted(CART_SOURCES.wagon, "the body 10 ft long at the bottom, inside"),
    ),
    width: AutoMovieArchetypeDraw.value(
      "m",
      42 * AutoMovieArchetypeUnits.INCH,
      noted(CART_SOURCES.wagon, "the body 3 ft 6 in wide, inside"),
    ),
    bedDepth: AutoMovieArchetypeDraw.value(
      "m",
      24 * AutoMovieArchetypeUnits.INCH,
      noted(CART_SOURCES.wagon, "the body 2 ft deep, inside"),
    ),
    mass: AutoMovieArchetypeDraw.value(
      "kg",
      1950 * AutoMovieArchetypeUnits.POUND,
      noted(CART_SOURCES.wagon, "weight of wagon about 1,950 pounds"),
    ),
  },
  carriage: {},
};
