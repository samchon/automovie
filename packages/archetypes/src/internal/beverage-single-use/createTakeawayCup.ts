import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeBeverageSingleUse } from "../../models/props/container/AutoMovieArchetypeBeverageSingleUse";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { BEVERAGE_SINGLE_USE_BUILD } from "./BEVERAGE_SINGLE_USE_BUILD";
import { BEVERAGE_SINGLE_USE_UNITS } from "./BEVERAGE_SINGLE_USE_UNITS";
import { TAKEAWAY_CUP_COLORS } from "./TAKEAWAY_CUP_COLORS";
import { declareTakeawayLid } from "./declareTakeawayLid";

/**
 * A hollow tapered paper cup in a heat sleeve, open or under its lid, with an
 * optional straw that stands on the cup's floor.
 */
export function createTakeawayCup(
  params:
    | AutoMovieArchetypeBeverageSingleUse.ICupParams
    | AutoMovieArchetypeBeverageSingleUse.IOpenCupParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, straw, lid: _lid, build, colors, ...fixed } = params;
  const lidded: boolean = params.lid !== false;
  const made = { ...BEVERAGE_SINGLE_USE_BUILD.lid, ...build };
  const painted = { ...TAKEAWAY_CUP_COLORS, ...colors };
  const rimRadius = scaled(0.5, quantity<Dimension>("rimDiameter"));
  const upperRadius = scaled(0.5, quantity<Dimension>("upperDiameter"));
  const lowerRadius = scaled(0.5, quantity<Dimension>("lowerDiameter"));
  const baseRadius = scaled(0.5, quantity<Dimension>("baseDiameter"));
  const height = quantity<Dimension>("height");
  const wall = quantity<Dimension>("wallThickness");
  const sleeve = quantity<Dimension>("sleeveThickness");
  const sleeveBase = quantity<Dimension>("sleeveBase");
  const sleeveHeight = quantity<Dimension>("sleeveHeight");
  const strawRadius = scaled(0.5, quantity<Dimension>("strawDiameter"));
  const strawBore = difference<Dimension>(strawRadius, quantity("strawWall"));
  const lid = lidded
    ? declareTakeawayLid({
        rim: height,
        straw: straw !== undefined,
        build: made,
        color: painted.lid,
      })
    : { parts: [], connections: [], sites: [], constraints: [] };
  const drawn: Partial<Record<Dimension, number>> = { ...fixed };
  if (straw !== undefined) {
    drawn.strawLength = straw.length;
    drawn.strawDiameter = straw.diameter;
    if (straw.wall !== undefined) drawn.strawWall = straw.wall;
  }
  const parts: Node<IAutoMovieModelElement>[] = [
    {
      id: "bottom",
      shape: { type: "cylinder", radius: baseRadius, height: wall },
      color: painted.paper,
      surface: "paper",
    },
    {
      id: "wall",
      shape: {
        type: "tube",
        stations: [
          {
            y: wall,
            outer: baseRadius,
            inner: difference(baseRadius, wall),
          },
          {
            y: sleeveBase,
            outer: lowerRadius,
            inner: difference(lowerRadius, wall),
          },
          {
            y: sum(sleeveBase, sleeveHeight),
            outer: upperRadius,
            inner: difference(upperRadius, wall),
          },
          {
            y: height,
            outer: rimRadius,
            inner: difference(rimRadius, wall),
          },
        ],
      },
      color: painted.paper,
      surface: "paper",
    },
    {
      id: "sleeve",
      shape: {
        type: "tube",
        stations: [
          { y: 0, outer: sum(lowerRadius, sleeve), inner: lowerRadius },
          {
            y: sleeveHeight,
            outer: sum(upperRadius, sleeve),
            inner: upperRadius,
          },
        ],
      },
      color: painted.sleeve,
      surface: "paper",
    },
    ...lid.parts,
    ...(straw !== undefined
      ? [
          {
            id: "straw",
            shape: {
              type: "tube",
              stations: [
                {
                  y: 0,
                  outer: strawRadius,
                  inner: strawBore,
                },
                {
                  y: quantity<Dimension>("strawLength"),
                  outer: strawRadius,
                  inner: strawBore,
                },
              ],
            },
            color: painted.straw,
            surface: "plastic",
          } satisfies Node<IAutoMovieModelElement>,
        ]
      : []),
  ];
  const connections: Node<IAutoMovieModelConnection>[] = [
    { parent: { part: null }, child: { part: "bottom", align: { y: "min" } } },
    {
      parent: { part: "bottom", align: { y: "max" } },
      child: { part: "wall", align: { y: "min" } },
    },
    {
      parent: { part: null, offset: { y: sleeveBase } },
      child: { part: "sleeve", align: { y: "min" } },
    },
    ...lid.connections,
    ...(straw !== undefined
      ? [
          {
            parent: { part: null, offset: { y: wall } },
            child: { part: "straw", align: { y: "min" as const } },
          },
        ]
      : []),
  ];
  const sites: Node<IAutoMovieModelSite<Affordance>>[] = [
    {
      id: "body",
      symmetry: "round",
      at: {
        part: null,
        offset: { y: sum(sleeveBase, scaled(0.5, sleeveHeight)) },
        facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
      },
      aperture: sum(
        sum<Dimension>(lowerRadius, upperRadius),
        scaled(2, sleeve),
      ),
      length: sleeveHeight,
    },
    ...(lidded
      ? lid.sites
      : [
          {
            id: "lip",
            at: {
              part: null,
              offset: { y: height, z: difference(rimRadius, scaled(0.5, wall)) },
            },
            width: scaled(0.5, rimRadius),
            depth: wall,
          } satisfies Node<IAutoMovieModelSite<Affordance>>,
          {
            id: "mouth",
            at: { part: null, offset: { y: height } },
            width: scaled(2, difference<Dimension>(rimRadius, wall)),
            height: scaled(2, difference<Dimension>(rimRadius, wall)),
          } satisfies Node<IAutoMovieModelSite<Affordance>>,
        ]),
    ...(straw !== undefined
      ? [
          {
            id: "strawTip",
            at: { part: "straw", align: { y: "max" } },
          } satisfies Node<IAutoMovieModelSite<Affordance>>,
        ]
      : []),
  ];
  return {
    type: "model",
    location,
    id: id ?? "takeawayCup",
    name: "takeaway cup",
    draw: {
      family: "beverageSingleUse",
      units: BEVERAGE_SINGLE_USE_UNITS,
      seed,
      fixed: drawn,
      choices: {
        kind: {
          value: "takeawayCup",
          options: {
            takeawayCup: {
              limits: authoredLimits(BEVERAGE_SINGLE_USE_UNITS, {
                rimDiameter: "The rim is a positive diameter.",
                upperDiameter: "The wall under the sleeve's top is a positive diameter.",
                lowerDiameter: "The wall under the sleeve's foot is a positive diameter.",
                baseDiameter: "The base is a positive diameter.",
                height: "The cup rises from its base to its rim.",
                wallThickness: "The paper wall has a positive thickness.",
                sleeveBase: "The sleeve starts above the base.",
                sleeveHeight: "The sleeve has a positive height.",
                sleeveThickness: "The sleeve has a positive thickness.",
                ...(lidded
                  ? {
                      lidHeight: "The lid rises above the rim.",
                      sipDiameter: "The sip hole is a positive size.",
                    }
                  : {}),
                mass: "The cup with what it wears has a positive mass.",
                ...(straw !== undefined
                  ? {
                      strawLength: "The straw has a positive length.",
                      strawDiameter: "The straw is a positive diameter.",
                      strawWall: "The straw's wall has a thickness.",
                    }
                  : {}),
              }),
              ...(straw !== undefined
                ? {
                    laws: {
                      strawWall: scaled(
                        STRAW_WALL,
                        quantity<Dimension>("strawDiameter"),
                      ),
                    },
                  }
                : {}),
            },
            takeawayLid: {},
            beverageCan: {},
          },
        },
      },
      constraints: [
        {
          terms: { rimDiameter: 1, upperDiameter: -1 },
          minimum: 0,
          reason: "The wall widens up to the rim.",
        },
        {
          terms: { upperDiameter: 1, lowerDiameter: -1 },
          minimum: 0,
          reason: "The wall widens through the sleeve.",
        },
        {
          terms: { lowerDiameter: 1, baseDiameter: -1 },
          minimum: 0,
          reason: "The wall widens from the base to the sleeve.",
        },
        {
          terms: { sleeveBase: 1, wallThickness: -2 },
          minimum: 0,
          reason: "The sleeve starts above the cup's floor.",
        },
        {
          terms: {
            height: 1,
            sleeveBase: -1,
            sleeveHeight: -1,
            ...(lidded ? { lidHeight: -made.skirt } : {}),
          },
          minimum: 0,
          reason: lidded
            ? "The sleeve ends below the lid's skirt."
            : "The sleeve ends below the rim.",
        },
        {
          terms: { baseDiameter: 1, wallThickness: -3 },
          minimum: 0,
          reason: "The base is wider than its two walls.",
        },
        ...lid.constraints,
        ...(straw !== undefined
          ? [
              {
                terms: {
                  strawLength: 1,
                  height: -1,
                  ...(lidded ? { lidHeight: -1 } : {}),
                },
                minimum: 0,
                reason: lidded
                  ? "Lips close round the straw above the lid."
                  : "Lips close round the straw above the rim.",
              },
              {
                terms: { strawDiameter: 1, strawWall: -2 },
                minimum: 0,
                reason: "The straw is open inside its wall.",
              },
            ]
          : []),
      ],
    },
    parts,
    connections,
    sites: touching(sites),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "paper",
      rests: "paper",
    },
  };
}
type Dimension = AutoMovieArchetypeBeverageSingleUse.Dimension;
type Affordance = AutoMovieArchetypeBeverageSingleUse.Affordance;

type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

/** A straw's wall where its author states none, of its diameter; authored. */
const STRAW_WALL: number = 0.075;
