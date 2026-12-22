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

/**
 * A wheelbarrow of the Matador M-130-L4 and the six-mule Army wagon of 1882,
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
        name: "the tray is as wide as the barrow",
        read: { type: "extent", along: "x", parts: ["tray"] },
        equals: 0.59,
        within: 1e-9,
      },
      {
        name: "a load lies between the tray's walls",
        read: { type: "size", site: "load", of: "width" },
        equals: 0.58,
        within: 1e-9,
      },
      {
        name: "the tray is 30 cm deep outside",
        read: { type: "extent", along: "y", parts: ["tray", "leftWall", "frontWall"] },
        equals: 0.3,
        within: 1e-9,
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
