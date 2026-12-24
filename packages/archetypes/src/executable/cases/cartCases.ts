import { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";

const IN: number = AutoMovieArchetypeUnits.INCH;

/** A site stands this far from the model's origin along one axis. */
function stands(
  name: string,
  site: string,
  along: "x" | "y" | "z",
  equals: number,
  within: number = 1e-9,
): IArchetypePromise {
  return {
    name,
    read: { type: "distance", from: { at: {} }, to: { site }, along },
    equals,
    within,
  };
}

/** A trolley whose author states no size. */
function trolley() {
  return AutoMovieArchetypeCart.create({
    location: { file: "src/executable/cases/cartCases.ts", line: 27, column: 10 },
    kind: "trolley",
    castor: "mm125",
  });
}

/**
 * A wheelbarrow of the Matador M-130-L4, one of an author's own sizes, a trolley
 * of the EL 150's with its castors at rest and turned about, and the six-mule Army wagon of 1882,
 * whose grips, tray, bed and tongue stand where their makers measured them.
 */
export const cartCases: Readonly<Record<string, IArchetypeCase>> = {
  "cart-wheelbarrow-m-130": {
    create: () =>
      AutoMovieArchetypeCart.create({ location: { file: "src/executable/cases/cartCases.ts", line: 31, column: 7 },
        kind: "wheelbarrow",
        gripDiameter: 0.038,
        handleSpacing: 0.59,
        handleHeight: 0.62,
      }),
    promises: [
      stands("the left grip is half the spacing out", "leftHandle", "x", 0.295),
      stands(
        "the right grip is half the spacing out",
        "rightHandle",
        "x",
        -0.295,
      ),
      stands("the grips are at the handle height", "leftHandle", "y", 0.62),
      {
        name: "a grip is 38 mm across",
        read: { type: "size", site: "leftHandle", of: "aperture" },
        equals: 0.038,
      },
      {
        name: "the tray's brim is as wide as the barrow",
        read: { type: "extent", along: "x", parts: ["trayWalls"] },
        equals: 0.59,
        within: 1e-9,
      },
      {
        name: "a load lies between the walls at the tray's narrower floor",
        read: { type: "size", site: "load", of: "width" },
        equals: 0.35 - 2 * 0.0012,
        within: 1e-9,
      },
      {
        name: "the tray is 88 cm long at its brim",
        read: { type: "extent", along: "z", parts: ["trayWalls"] },
        equals: 0.88,
        within: 1e-9,
      },
      {
        name: "the tray is 30 cm deep outside",
        read: { type: "extent", along: "y", parts: ["tray", "trayWalls"] },
        equals: 0.3,
        within: 1e-9,
      },
      stands("the wheel turns about its axle, a radius up", "wheelSpin", "y", 0.2),
      {
        name: "the wheel stands on the ground",
        read: { type: "extent", along: "y", parts: ["wheel"], end: "min" },
        equals: 0,
        within: 1e-3,
      },
      {
        name: "the tray slopes over the wheel without meeting it",
        read: { type: "gap", from: ["wheel"], to: ["trayWalls", "tray"] },
        least: 0.03,
      },
    ],
  },
  "cart-wheelbarrow-of-any-size": {
    create: () =>
      AutoMovieArchetypeCart.create({ location: { file: "src/executable/cases/cartCases.ts", line: 90, column: 7 },
        kind: "wheelbarrow",
        length: 1.6,
        width: 0.68,
        wheelDiameter: 0.36,
        trayLength: 0.95,
        trayFloorLength: 0.5,
        trayFloorWidth: 0.4,
        mass: 15,
      }),
    promises: [
      {
        name: "it is as long as its author states, from the grips to the tyre",
        read: { type: "extent", along: "z", parts: ["grip-left", "wheel"] },
        equals: 1.6,
        within: 1e-3,
      },
      {
        name: "its tray is as wide as its author states",
        read: { type: "extent", along: "x", parts: ["trayWalls"] },
        equals: 0.68,
        within: 1e-9,
      },
    ],
  },
  "cart-trolley-el-150": {
    create: () => trolley(),
    promises: [
      {
        name: "it is as long as the catalogue gives it",
        read: { type: "extent", along: "z", parts: ["handle", "basket"] },
        equals: 1.029,
        within: 1e-9,
      },
      stands("the push bar is held 97 cm up", "handle", "y", 0.971),
      {
        name: "a castor's wheel trails its pin",
        read: { type: "distance", from: { site: "frontLeftSwivel" }, to: { site: "frontLeftSpin" }, along: "z" },
        equals: -0.039,
        within: 1e-9,
      },
      {
        name: "each castor's wheel stands on the floor",
        each: "castor-",
        read: { type: "extent", along: "y", parts: ["$"], end: "min" },
        equals: 0,
        within: 1e-3,
      },
    ],
  },
  "cart-trolley-pulled-back": {
    create: () => trolley(),
    state: { frontLeftSwivel: 180, frontRightSwivel: 180, rearLeftSwivel: 180, rearRightSwivel: 180 },
    promises: [
      {
        name: "a castor's wheel comes round to the other side of its pin",
        read: { type: "distance", from: { site: "frontLeftSwivel" }, to: { site: "frontLeftSpin" }, along: "z" },
        equals: 0.039,
        within: 1e-9,
      },
      {
        name: "a front castor turned forward stays under the trolley",
        read: { type: "gap", from: ["castor-front-left"], to: ["castor-rear-left"] },
        least: 0.3,
      },
    ],
  },
  "cart-wagon-army-1882": {
    create: () => AutoMovieArchetypeCart.create({ location: { file: "src/executable/cases/cartCases.ts", line: 60, column: 19 },  kind: "wagon" }),
    promises: [
      stands("the bed is centred across the wagon", "bed", "x", 0),
      {
        name: "the bed is 3 ft 6 in wide inside",
        read: { type: "size", site: "bed", of: "width" },
        equals: 42 * IN,
        within: 1e-9,
      },
      {
        name: "the bed is 10 ft long inside",
        read: { type: "size", site: "bed", of: "depth" },
        equals: 120 * IN,
        within: 1e-9,
      },
      {
        name: "the bed floor clears the hind wheels' hubs",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "bed" },
          along: "y",
        },
        least: 29 * IN,
      },
      stands(
        "the front axle stands over the king-bolt, 6 ft 1 in ahead",
        "frontAxle",
        "z",
        73 * IN,
      ),
      stands(
        "the front axle turns at its wheel's radius",
        "frontAxle",
        "y",
        23 * IN,
      ),
      {
        name: "the tongue is 10 ft 8 in long",
        read: {
          type: "distance",
          from: { site: "frontAxle" },
          to: { site: "coupling" },
        },
        equals: 128 * IN,
        within: 1e-6,
      },
    ],
  },
};
