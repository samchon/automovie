import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeBeerTap } from "../../models/architecture/interior/AutoMovieArchetypeBeerTap";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { BEER_TAP_BANDS } from "./BEER_TAP_BANDS";
import { BEER_TAP_UNITS } from "./BEER_TAP_UNITS";

type Dimension = AutoMovieArchetypeBeerTap.Dimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Declaration = IAutoMovieModelDeclaration<
  AutoMovieArchetypeBeerTap.Affordance,
  Dimension
>;

const CHROME: string = "#c9ccd1";
const SIDES = [
  {
    side: "left",
    spout: "leftSpout",
    tap: "leftTap",
    pull: "leftPull",
    share: 0.5,
  },
  {
    side: "right",
    spout: "rightSpout",
    tap: "rightTap",
    pull: "rightPull",
    share: -0.5,
  },
] as const;

/**
 * A two-faucet beer tower on a bar counter: a column on a round base under a tee
 * head, a standard faucet out of each side of the head's front.
 */
export function createBeerTap(
  params: AutoMovieArchetypeBeerTap.IParams,
  seed?: number,
): Declaration {
  const { location, id, source, ...fixed } = params;
  const height = quantity<Dimension>("height");
  const head = quantity<Dimension>("headDiameter");
  const spacing = quantity<Dimension>("spacing");
  const out = quantity<Dimension>("faucetOut");
  const drop = quantity<Dimension>("faucetDrop");
  const bar = scaled(0.5, quantity<Dimension>("bodyWidth"));
  const under = difference(height, head);
  const middle = difference(height, scaled(0.5, head));
  const top = difference(quantity<Dimension>("studRise"), drop);

  /** A place on a faucet, up from its shank's centre and out from its face. */
  const shank = (
    share: number,
    y: Value,
    z: Value,
  ): IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, Dimension> => ({
    part: "head",
    align: { z: "max" },
    axes: "model",
    offset: { x: scaled(share, spacing), y, z },
  });
  return {
    type: "model",
    location,
    id: id ?? "beerTap",
    name: "beer tower",
    draw: {
      family: "beerTap",
      units: BEER_TAP_UNITS,
      seed,
      fixed,
      limits: {
        plate: authoredLimit("m", "The base has a thickness."),
        bodyWidth: authoredLimit("m", "The faucet's body has a width."),
        studWidth: authoredLimit("m", "The lever's stud has a width."),
        headWidth: authoredLimit("m", "The head has a width."),
        pull: authoredLimit("degrees", "A pulled lever opens its faucet."),
        mass: authoredLimit("kg", "The installed tower has a mass."),
      },
      choices: {
        source: specimenChoice<Dimension>(
          source,
          BEER_TAP_BANDS,
          BEER_TAP_UNITS,
        ),
      },
      // @todo Waits for geometry's relation between named parts and sites of a
      // model: keep apart, rest on. Then that relation replaces these rows.
      constraints: [
        {
          terms: { headWidth: 1, spacing: -1, bodyWidth: -1 },
          minimum: 0,
          reason: "Both faucets leave the head's front.",
        },
        {
          terms: { baseDiameter: 1, columnDiameter: -1 },
          minimum: 0,
          reason: "The column stands on its base.",
        },
        {
          terms: { height: 1, headDiameter: -1, plate: -1 },
          minimum: 0.001,
          reason: "The column stands between its base and its head.",
        },
        {
          terms: { height: 1, headDiameter: -0.5, faucetDrop: -1, plate: -1 },
          minimum: 0,
          reason: "The spouts hang above the tower's base.",
        },
        {
          terms: { faucetDrop: 1, bodyWidth: -0.5 },
          minimum: 0.001,
          reason: "The spout hangs out of the faucet's body.",
        },
        {
          terms: { studRise: 1, faucetDrop: -1, bodyWidth: -0.5 },
          minimum: 0.001,
          reason: "The stud rises out of the faucet's body.",
        },
        {
          terms: { faucetLength: 1, faucetOut: -1, bodyWidth: -0.5 },
          minimum: 0,
          reason: "The spout leaves the faucet before its end.",
        },
      ],
    },
    parts: [
      {
        id: "base",
        shape: {
          type: "cylinder",
          radius: scaled(0.5, quantity<Dimension>("baseDiameter")),
          height: quantity<Dimension>("plate"),
        },
        color: CHROME,
      },
      {
        id: "column",
        shape: {
          type: "strut",
          radius: scaled(0.5, quantity<Dimension>("columnDiameter")),
          // From the base's top to the underside of the head.
          from: { part: "base", align: { y: "max" } },
          to: { part: null, offset: { y: under } },
        },
        color: CHROME,
      },
      {
        id: "head",
        shape: {
          type: "strut",
          radius: scaled(0.5, head),
          from: {
            part: null,
            offset: { x: scaled(-0.5, quantity<Dimension>("headWidth")), y: middle },
          },
          to: {
            part: null,
            offset: { x: scaled(0.5, quantity<Dimension>("headWidth")), y: middle },
          },
        },
        color: CHROME,
      },
      ...SIDES.flatMap(
        ({
          side,
          share,
        }): readonly IAutoMovieModelDeclaration.IBind<
          IAutoMovieModelElement,
          Dimension
        >[] => [
          {
            id: `${side}-body`,
            shape: {
              type: "strut",
              radius: bar,
              from: shank(share, 0, 0),
              to: shank(share, 0, quantity<Dimension>("faucetLength")),
            },
            color: CHROME,
          },
          {
            id: `${side}-spout`,
            shape: {
              type: "strut",
              radius: bar,
              from: shank(share, scaled(-1, drop), out),
              to: shank(share, scaled(-1, bar), out),
            },
            color: CHROME,
          },
          {
            id: `${side}-stud`,
            shape: {
              type: "strut",
              radius: scaled(0.5, quantity<Dimension>("studWidth")),
              from: shank(share, bar, out),
              to: shank(share, top, out),
            },
            color: CHROME,
          },
        ],
      ),
    ],
    connections: [
      { parent: { part: null }, child: { part: "base", align: { y: "min" } } },
    ],
    joints: SIDES.map(({ side, pull, share }) => ({
      id: pull,
      kind: "hinge" as const,
      at: {
        ...shank(share, 0, out),
        facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
      },
      carries: [`${side}-stud`],
      rides: null,
      travel: quantity<Dimension>("pull"),
    })),
    sites: SIDES.flatMap(
      ({
        spout,
        tap,
        pull,
        share,
      }): readonly IAutoMovieModelDeclaration.IBind<
        IAutoMovieModelSite<AutoMovieArchetypeBeerTap.Affordance>,
        Dimension
      >[] => [
        {
          id: spout,
          kind: "socket",
          at: {
            ...shank(share, scaled(-1, drop), out),
            facing: { out: { x: 0, y: -1, z: 0 } },
          },
        },
        {
          id: tap,
          kind: "handle",
          symmetry: "round",
          at: {
            ...shank(share, top, out),
            facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
          },
          grip: "power",
          rides: pull,
        },
      ],
    ),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "metal",
    },
  };
}
