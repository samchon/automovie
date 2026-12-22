import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeBeerTap } from "../../models/architecture/interior/AutoMovieArchetypeBeerTap";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import { BEER_TAP_UNITS } from "./BEER_TAP_UNITS";

const INCH: number = AutoMovieArchetypeUnits.INCH;
const MILLIMETRE: number = AutoMovieArchetypeUnits.MILLIMETRE;
const CHROME: string = "#c9ccd1";

/**
 * The tower's sizes, metres.
 *
 * `height` runs from the counter to the top of the head, `column` and `base` are
 * diameters, `head` is the tee head's depth and `spacing` the distance between
 * the faucets' centres.
 *
 * @reference Perlick, Air Cooled Tee Towers specification Z2459, EA2110,
 *   https://api.perlick.com/Data/PDFFiles//EA2110-6Bfba2768c662b1c0d5b52433686318804b7918c83_Z2459_Air_Cooled_Tee_Towers_Spec_Rev_07_12_24.pdf:
 *   all five sizes, the spacing that of a two-faucet tower.
 */
const TOWER = {
  height: (12 + 15 / 16) * INCH,
  column: (4 + 5 / 8) * INCH,
  base: 6 * INCH,
  head: (6 + 7 / 16) * INCH,
  spacing: 5.5 * INCH,
} as const;

/**
 * A faucet's sizes, metres.
 *
 * `length` and `spout` run out from the shank's face, `drop` down from the
 * shank's centre to the spout's tip, and `stud` up from that tip to the top of
 * the lever's stud.
 *
 * @reference Micro Matic, 4933 standard faucet drawing,
 *   https://res.katom.com/products/711/711-4933BR/711-4933BR.pdf: all four
 *   sizes.
 */
const FAUCET = {
  length: 62.67 * MILLIMETRE,
  spout: 44.03 * MILLIMETRE,
  drop: 42.15 * MILLIMETRE,
  stud: 97.64 * MILLIMETRE,
} as const;
const SIDES = [
  { side: "left", spout: "leftSpout", tap: "leftTap", x: TOWER.spacing / 2 },
  { side: "right", spout: "rightSpout", tap: "rightTap", x: -TOWER.spacing / 2 },
] as const;

/**
 * A two-faucet beer tower on a bar counter: a column on a round base under a tee
 * head, a standard faucet out of each side of the head's front.
 */
export function createBeerTap(
  params: AutoMovieArchetypeBeerTap.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBeerTap.Affordance,
  AutoMovieArchetypeBeerTap.Dimension
> {
  const { mass } = params;
  const middle: number = TOWER.height - TOWER.head / 2;
  const half: number = params.headWidth / 2;

  /** A place on a faucet, up from its shank's centre and out from its face. */
  const shank = (x: number, y: number, out: number): IAutoMovieModelAnchor => ({
    part: "head",
    align: { z: "max" },
    axes: "model",
    offset: { x, y, z: out },
  });
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "beerTap",
    name: "beer tower",
    draw: {
      family: "beerTap",
      units: BEER_TAP_UNITS,
      seed,
      fixed: { mass },
      limits: {
        mass: { unit: "kg", minimum: 0, maximum: null, open: "minimum", required: true, source: "Installed tower mass" },
      },
    },
    parts: [
      {
        id: "base",
        shape: {
          type: "cylinder",
          radius: TOWER.base / 2,
          height: params.plate,
        },
        color: CHROME,
      },
      {
        id: "column",
        shape: {
          type: "strut",
          radius: TOWER.column / 2,
          // From the base's top to the underside of the head.
          from: { part: "base", align: { y: "max" } },
          to: { part: null, offset: { y: TOWER.height - TOWER.head } },
        },
        color: CHROME,
      },
      {
        id: "head",
        shape: {
          type: "strut",
          radius: TOWER.head / 2,
          from: { part: null, offset: { x: -half, y: middle } },
          to: { part: null, offset: { x: half, y: middle } },
        },
        color: CHROME,
      },
      ...SIDES.flatMap(({ side, x }): readonly IAutoMovieModelElement[] => [
        {
          id: `${side}-body`,
          shape: {
            type: "strut",
            radius: params.bodyWidth / 2,
            from: shank(x, 0, 0),
            to: shank(x, 0, FAUCET.length),
          },
          color: CHROME,
        },
        {
          id: `${side}-spout`,
          shape: {
            type: "strut",
            radius: params.bodyWidth / 2,
            from: shank(x, -FAUCET.drop, FAUCET.spout),
            to: shank(x, -params.bodyWidth / 2, FAUCET.spout),
          },
          color: CHROME,
        },
        {
          id: `${side}-stud`,
          shape: {
            type: "strut",
            radius: params.studWidth / 2,
            from: shank(x, params.bodyWidth / 2, FAUCET.spout),
            to: shank(x, FAUCET.stud - FAUCET.drop, FAUCET.spout),
          },
          color: CHROME,
        },
      ]),
    ],
    connections: [
      { parent: { part: null }, child: { part: "base", align: { y: "min" } } },
    ],
    sites: SIDES.flatMap(
      ({
        spout,
        tap,
        x,
      }): readonly IAutoMovieModelSite<AutoMovieArchetypeBeerTap.Affordance>[] => [
        {
          id: spout,
          kind: "socket",
          at: {
            ...shank(x, -FAUCET.drop, FAUCET.spout),
            facing: { out: { x: 0, y: -1, z: 0 } },
          },
        },
        {
          id: tap,
          kind: "handle",
          symmetry: "round",
          at: {
            ...shank(x, FAUCET.stud - FAUCET.drop, FAUCET.spout),
            facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
          },
          grip: "power",
        },
      ],
    ),
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
