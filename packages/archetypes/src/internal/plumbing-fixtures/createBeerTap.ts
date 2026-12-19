import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeBeerTap } from "../../models/architecture/interior/AutoMovieArchetypeBeerTap";
import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import { BEER_TAP_BANDS } from "./BEER_TAP_BANDS";
import { BEER_TAP_UNITS } from "./BEER_TAP_UNITS";

const INCH: number = AutoMovieArchetypeUnits.INCH;
const MILLIMETRE: number = AutoMovieArchetypeUnits.MILLIMETRE;
const CHROME: string = "#c9ccd1";

/**
 * The tower's sizes, metres, from Perlick's air-cooled tee tower EA2110 sheet:
 * `height`, the counter to the top of the head, 12 15/16 in; `column`, 4 5/8 in
 * across; `base`, 6 in across; `head`, the tee head's depth, 6 7/16 in; and
 * `spacing`, the faucets' centres 5-1/2 in apart on a two-faucet tower
 * (https://api.perlick.com/Data/PDFFiles//EA2110-6Bfba2768c662b1c0d5b52433686318804b7918c83_Z2459_Air_Cooled_Tee_Towers_Spec_Rev_07_12_24.pdf).
 * The base's thickness, `plate`, is an estimate.
 */
const TOWER = {
  height: (12 + 15 / 16) * INCH,
  column: (4 + 5 / 8) * INCH,
  base: 6 * INCH,
  head: (6 + 7 / 16) * INCH,
  spacing: 5.5 * INCH,
  plate: 0.01,
} as const;

/**
 * A faucet's sizes, metres, from Micro Matic's 4933 standard faucet drawing:
 * `length`, 62.67 mm from the shank's face; `spout`, the spout 44.03 mm out from
 * the shank's face; `drop`, the spout's tip 42.15 mm under the shank's centre;
 * and `stud`, the lever stud's top 97.64 mm over the spout's tip
 * (https://res.katom.com/products/711/711-4933BR/711-4933BR.pdf). The diameters
 * of its body and stud, `bodyWidth` and `studWidth`, are estimates.
 */
const FAUCET = {
  length: 62.67 * MILLIMETRE,
  spout: 44.03 * MILLIMETRE,
  drop: 42.15 * MILLIMETRE,
  stud: 97.64 * MILLIMETRE,
  bodyWidth: 0.025,
  studWidth: 0.01,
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
  params: AutoMovieArchetypeBeerTap.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeBeerTap.Affordance,
  AutoMovieArchetypeBeerTap.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeBeerTap.Dimension,
    object
  >({
    family: "beerTap",
    units: BEER_TAP_UNITS,
    seed,
    fixed: params,
    bands: BEER_TAP_BANDS,
  });
  if (!dimensions.success) return dimensions;
  const { mass } = dimensions.value.values as Readonly<
    Record<AutoMovieArchetypeBeerTap.Dimension, number>
  >;
  const middle: number = TOWER.height - TOWER.head / 2;
  const half: number = (TOWER.spacing + TOWER.head) / 2;

  /** A place on a faucet, up from its shank's centre and out from its face. */
  const shank = (x: number, y: number, out: number): IAutoMovieModelAnchor => ({
    part: "head",
    align: { z: "max" },
    axes: "model",
    offset: { x, y, z: out },
  });
  return AutoMovieArchetype.compile<
    AutoMovieArchetypeBeerTap.Affordance,
    AutoMovieArchetypeBeerTap.Dimension
  >({
    id: params.id,
    name: "beer tower",
    dimensions: dimensions.value,
    parts: [
      {
        id: "base",
        shape: {
          type: "cylinder",
          radius: TOWER.base / 2,
          height: TOWER.plate,
        },
        color: CHROME,
      },
      {
        id: "column",
        shape: {
          type: "strut",
          radius: TOWER.column / 2,
          // From the base's top up into the head's axis.
          from: { part: "base", align: { y: "max" } },
          to: { part: "head" },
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
            radius: FAUCET.bodyWidth / 2,
            from: shank(x, 0, 0),
            to: shank(x, 0, FAUCET.length),
          },
          color: CHROME,
        },
        {
          id: `${side}-spout`,
          shape: {
            type: "strut",
            radius: FAUCET.bodyWidth / 2,
            from: shank(x, -FAUCET.drop, FAUCET.spout),
            to: shank(x, 0, FAUCET.spout),
          },
          color: CHROME,
        },
        {
          id: `${side}-stud`,
          shape: {
            type: "strut",
            radius: FAUCET.studWidth / 2,
            from: shank(x, 0, FAUCET.spout),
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
  });
}
