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
import { BEVERAGE_SINGLE_USE_UNITS } from "./BEVERAGE_SINGLE_USE_UNITS";

type Dimension = AutoMovieArchetypeBeverageSingleUse.Dimension;
type Affordance = AutoMovieArchetypeBeverageSingleUse.Affordance;
type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

const PAPER: string = "#e8e2d6";
const SLEEVE: string = "#a9825a";
const LID: string = "#2d2a28";

/**
 * A hollow tapered paper cup in a heat sleeve. Its lid grips over the rim and
 * has a sip hole through a raised spout toward `+Z`, and beside it a hole for an
 * optional straw that stands on the cup's floor.
 */
export function createTakeawayCup(
  params: AutoMovieArchetypeBeverageSingleUse.ICupParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, straw, ...fixed } = params;
  const rimRadius = scaled(0.5, quantity<Dimension>("rimDiameter"));
  const upperRadius = scaled(0.5, quantity<Dimension>("upperDiameter"));
  const lowerRadius = scaled(0.5, quantity<Dimension>("lowerDiameter"));
  const baseRadius = scaled(0.5, quantity<Dimension>("baseDiameter"));
  const height = quantity<Dimension>("height");
  const wall = quantity<Dimension>("wallThickness");
  const sleeve = quantity<Dimension>("sleeveThickness");
  const sleeveBase = quantity<Dimension>("sleeveBase");
  const sleeveHeight = quantity<Dimension>("sleeveHeight");
  const lidHeight = quantity<Dimension>("lidHeight");
  const sip = quantity<Dimension>("sipDiameter");
  const sipRadius = scaled(0.5, sip);
  const strawRadius = scaled(0.5, quantity<Dimension>("strawDiameter"));
  const lidRadius = difference<Dimension>(rimRadius, scaled(2, wall));
  const lidWall = difference<Dimension>(lidHeight, wall);
  const lidTop = sum<Dimension>(height, lidHeight);
  const spoutPlace = difference<Dimension>(lidRadius, scaled(1.2, sip));
  const spoutHeight = scaled(0.4, lidHeight);
  const drawn: Partial<Record<Dimension, number>> = { ...fixed };
  if (straw !== undefined) {
    drawn.strawLength = straw.length;
    drawn.strawDiameter = straw.diameter;
  }
  const circle = (y: Bind, radius: Bind, segments: number) => [
    {
      center: { x: 0, y },
      radii: { x: radius, y: radius },
      from: 0,
      to: 360,
      segments,
    },
  ];
  const parts: Node<IAutoMovieModelElement>[] = [
    {
      id: "bottom",
      shape: { type: "cylinder", radius: baseRadius, height: wall },
      color: PAPER,
      surface: "paper",
    },
    {
      id: "wall",
      shape: {
        type: "tube",
        segments: 48,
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
      color: PAPER,
      surface: "paper",
    },
    {
      id: "sleeve",
      shape: {
        type: "tube",
        segments: 48,
        stations: [
          { y: 0, outer: sum(lowerRadius, sleeve), inner: lowerRadius },
          {
            y: sleeveHeight,
            outer: sum(upperRadius, sleeve),
            inner: upperRadius,
          },
        ],
      },
      color: SLEEVE,
      surface: "paper",
    },
    {
      id: "lidSkirt",
      shape: {
        type: "tube",
        segments: 48,
        stations: [
          { y: 0, outer: sum(rimRadius, wall), inner: rimRadius },
          {
            y: scaled(0.4, lidHeight),
            outer: sum(rimRadius, wall),
            inner: rimRadius,
          },
        ],
      },
      color: LID,
      surface: "plastic",
    },
    {
      id: "lidWall",
      shape: {
        type: "tube",
        segments: 48,
        stations: [
          {
            y: 0,
            outer: sum(rimRadius, wall),
            inner: difference(rimRadius, wall),
          },
          {
            y: lidWall,
            outer: lidRadius,
            inner: difference(lidRadius, scaled(2, wall)),
          },
        ],
      },
      color: LID,
      surface: "plastic",
    },
    {
      id: "lid",
      shape: {
        type: "extrusion",
        outer: circle(0, lidRadius, 48),
        holes: [
          circle(scaled(-1, spoutPlace), sipRadius, 16),
          ...(straw !== undefined
            ? [circle(0, scaled(1.1, strawRadius), 12)]
            : []),
        ],
        depth: wall,
      },
      color: LID,
      surface: "plastic",
    },
    {
      id: "spout",
      shape: {
        type: "tube",
        segments: 24,
        stations: [
          { y: 0, outer: scaled(1.1, sip), inner: sipRadius },
          { y: spoutHeight, outer: scaled(0.8, sip), inner: sipRadius },
        ],
      },
      color: LID,
      surface: "plastic",
    },
    ...(straw !== undefined
      ? [
          {
            id: "straw",
            shape: {
              type: "tube",
              segments: 16,
              stations: [
                {
                  y: 0,
                  outer: strawRadius,
                  inner: scaled(0.85, strawRadius),
                },
                {
                  y: quantity<Dimension>("strawLength"),
                  outer: strawRadius,
                  inner: scaled(0.85, strawRadius),
                },
              ],
            },
            color: "#d8d4cf",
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
    {
      parent: { part: null, offset: { y: height } },
      child: { part: "lidSkirt", align: { y: "max" } },
    },
    {
      parent: { part: null, offset: { y: height } },
      child: { part: "lidWall", align: { y: "min" } },
    },
    {
      parent: { part: null, offset: { y: lidTop }, turn: { x: -90 } },
      child: { part: "lid", align: { z: "max" } },
    },
    {
      parent: { part: null, offset: { y: lidTop, z: spoutPlace } },
      child: { part: "spout", align: { y: "min" } },
    },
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
      kind: "handle",
      symmetry: "round",
      at: {
        part: null,
        offset: { y: sum(sleeveBase, scaled(0.5, sleeveHeight)) },
        facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
      },
      grip: "power",
      aperture: sum(
        sum<Dimension>(lowerRadius, upperRadius),
        scaled(2, sleeve),
      ),
      length: sleeveHeight,
    },
    {
      id: "lip",
      kind: "surface",
      direction: "normal",
      at: { part: "spout", align: { y: "max" } },
      width: scaled(1.6, sip),
      depth: scaled(1.6, sip),
    },
    {
      id: "lidRim",
      kind: "surface",
      direction: "normal",
      at: { part: null, offset: { y: lidTop } },
      width: scaled(2, lidRadius),
      depth: scaled(2, lidRadius),
    },
    ...(straw !== undefined
      ? [
          {
            id: "strawTip",
            kind: "surface",
            direction: "along",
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
                lidHeight: "The lid rises above the rim.",
                sipDiameter: "The sip hole is a positive size.",
                mass: "The cup with its sleeve and lid has a positive mass.",
                ...(straw !== undefined
                  ? {
                      strawLength: "The straw has a positive length.",
                      strawDiameter: "The straw is a positive diameter.",
                    }
                  : {}),
              }),
            },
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
            lidHeight: -0.4,
          },
          minimum: 0,
          reason: "The sleeve ends below the lid's skirt.",
        },
        {
          terms: { baseDiameter: 1, wallThickness: -3 },
          minimum: 0,
          reason: "The base is wider than its two walls.",
        },
        {
          terms: { lidHeight: 1, wallThickness: -2 },
          minimum: 0,
          reason: "The lid's plate lies above the rim.",
        },
        {
          terms: { rimDiameter: 0.5, wallThickness: -2, sipDiameter: -3 },
          minimum: 0,
          reason: "The drinking spout stands on the lid ahead of its middle.",
        },
        ...(straw !== undefined
          ? [
              {
                terms: { strawLength: 1, height: -1, lidHeight: -1 },
                minimum: 0.02,
                reason: "Lips close round the straw above the lid.",
              },
              {
                terms: {
                  rimDiameter: 0.5,
                  wallThickness: -2,
                  sipDiameter: -2.3,
                  strawDiameter: -0.55,
                },
                minimum: 0,
                reason: "The straw's hole lies clear of the spout.",
              },
            ]
          : []),
      ],
    },
    parts,
    connections,
    sites,
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "paper",
      rests: "paper",
    },
  };
}
