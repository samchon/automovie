import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeHairCare } from "../../models/props/household/AutoMovieArchetypeHairCare";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";

import type { IHairbrushHead } from "./IHairbrushHead";
import { declareHairbrushPin } from "./declareHairbrushPin";

type Dimension = AutoMovieArchetypeHairCare.Dimension;

/** Where the first and the last ring of bristles stand along the barrel, shares of it. */
const FIRST: number = 0.1;
const LAST: number = 0.9;

/**
 * A round barrel with rings of bristles all round it. Its axis rises from the
 * handle's butt to the first ring, both of which lie on the table.
 *
 * @param count The number of rings, two at least.
 * @param bristles The bristles of each ring.
 */
export function declareRoundHead(
  count: number,
  bristles: number,
): IHairbrushHead {
  const rings = Array.from(
    { length: count },
    (_, index) => `bristle${String.fromCharCode(65 + index)}`,
  );
  const handleLength = quantity<Dimension>("handleLength");
  const headLength = quantity<Dimension>("headLength");
  const barrel = scaled(0.5, quantity<Dimension>("headWidth"));
  const reach = sum<Dimension>(barrel, quantity<Dimension>("bristleLength"));
  const butt = scaled(0.5, quantity<Dimension>("handleThickness"));
  const axis = (
    distance: IAutoMovieModelDeclaration.IBind<number, Dimension>,
  ): IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, Dimension> => ({
    part: null,
    offset: { y: butt },
    facing: {
      out: { x: 0, y: 1, z: 0 },
      along: {
        to: {
          part: null,
          offset: {
            y: reach,
            z: sum(handleLength, scaled(FIRST, headLength)),
          },
        },
      },
    },
    reach: { x: distance },
  });
  return {
    butt: { part: null, offset: { y: butt } },
    neck: axis(handleLength),
    parts: [
      {
        id: "barrel",
        shape: {
          type: "strut",
          radius: barrel,
          from: axis(handleLength),
          to: axis(sum(handleLength, headLength)),
        },
        color: "#9a6b4a",
        surface: "wood",
      },
      ...rings.map((ring) =>
        declareHairbrushPin(
          ring,
          { part: null, offset: { x: scaled(0.9, barrel) } },
          { part: null, offset: { x: reach } },
        ),
      ),
    ],
    repeats: rings.map((ring, index) => ({
      parts: [ring],
      at: {
        part: "barrel",
        align: { y: { share: FIRST } },
        spread: {
          index,
          count: rings.length,
          to: { part: "barrel", align: { y: { share: LAST } } },
        },
      },
      course: { type: "circle" },
      count: bristles,
    })),
    connections: [],
    face: {
      id: "bristleFace",
      kind: "surface",
      direction: "normal",
      // The bar's own axes: +Y runs along it and -Z is its upper side.
      at: {
        part: "barrel",
        offset: {
          z: scaled(
            -1,
            sum<Dimension>(reach, quantity<Dimension>("bristleRadius")),
          ),
        },
        facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
      },
      width: quantity<Dimension>("headWidth"),
      depth: headLength,
    },
  };
}
