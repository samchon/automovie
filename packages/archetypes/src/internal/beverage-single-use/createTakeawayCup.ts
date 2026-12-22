import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeBeverageSingleUse } from "../../models/props/container/AutoMovieArchetypeBeverageSingleUse";
import { authoredLimits } from "../household-geometry/authoredLimits";
import { difference } from "../household-geometry/difference";
import { quantity } from "../household-geometry/quantity";
import { scaled } from "../household-geometry/scaled";
import { sum } from "../household-geometry/sum";
import { BEVERAGE_SINGLE_USE_UNITS } from "./BEVERAGE_SINGLE_USE_UNITS";

type Dimension = AutoMovieArchetypeBeverageSingleUse.Dimension;
type Affordance = AutoMovieArchetypeBeverageSingleUse.Affordance;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

const PAPER: string = "#e8e2d6";
const SLEEVE: string = "#a9825a";
const LID: string = "#2d2a28";

/** A tapered paper cup with a heat sleeve, a lid and an optional straw. */
export function createTakeawayCup(
  params: AutoMovieArchetypeBeverageSingleUse.ICupParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, straw, ...fixed } = params;
  const rimRadius = scaled(0.5, quantity<Dimension>("rimDiameter"));
  const upperRadius = scaled(0.5, quantity<Dimension>("upperDiameter"));
  const lowerRadius = scaled(0.5, quantity<Dimension>("lowerDiameter"));
  const baseRadius = scaled(0.5, quantity<Dimension>("baseDiameter"));
  const wall = quantity<Dimension>("wallThickness");
  const sleeve = quantity<Dimension>("sleeveThickness");
  const sleeveBase = quantity<Dimension>("sleeveBase");
  const sleeveHeight = quantity<Dimension>("sleeveHeight");
  const lidHeight = quantity<Dimension>("lidHeight");
  const sip = quantity<Dimension>("sipDiameter");
  const sipRadius = scaled(0.5, sip);
  const lidTop = difference<Dimension>(rimRadius, wall);
  const wallHeight = difference<Dimension>(quantity("height"), wall);
  const drawn: Partial<Record<Dimension, number>> = { ...fixed };
  if (straw !== undefined) {
    drawn.strawLength = straw.length;
    drawn.strawDiameter = straw.diameter;
  }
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
            y: 0,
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
            y: wallHeight,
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
      id: "lid",
      shape: {
        type: "tube",
        segments: 48,
        stations: [
          {
            y: 0,
            outer: sum(rimRadius, wall),
            inner: difference(rimRadius, wall),
          },
          { y: scaled(0.5, lidHeight), outer: sum(rimRadius, wall), inner: 0 },
          { y: lidHeight, outer: lidTop, inner: 0 },
        ],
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
          { y: 0, outer: sip },
          { y: scaled(0.5, lidHeight), outer: scaled(0.75, sip) },
        ],
      },
      color: LID,
      surface: "plastic",
    },
    {
      id: "sipHole",
      shape: { type: "cylinder", radius: scaled(0.5, sipRadius), height: 0.001 },
      color: "#0d0c0b",
      drawn: true,
    },
    ...(straw !== undefined
      ? [
          {
            id: "straw",
            shape: {
              type: "strut",
              radius: scaled(0.5, quantity<Dimension>("strawDiameter")),
              from: { part: "lid", align: { y: "max" } },
              to: {
                part: "lid",
                align: { y: "max" },
                offset: { y: quantity<Dimension>("strawLength") },
              },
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
      parent: {
        part: "wall",
        align: { y: "min" },
        offset: { y: sleeveBase },
      },
      child: { part: "sleeve", align: { y: "min" } },
    },
    {
      parent: { part: "wall", align: { y: "max" } },
      child: { part: "lid", align: { y: "min" } },
    },
    {
      parent: {
        part: "lid",
        align: { y: "max" },
        offset: { z: difference(lidTop, sip) },
      },
      child: { part: "spout", align: { y: "min" } },
    },
    {
      parent: { part: "spout", align: { y: "max" } },
      child: { part: "sipHole", align: { y: "min" } },
    },
  ];
  const sites: Node<IAutoMovieModelSite<Affordance>>[] = [
    {
      id: "body",
      kind: "handle",
      symmetry: "round",
      at: {
        part: "sleeve",
        align: { y: "center" },
        axes: "model",
        facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
      },
      grip: "power",
      aperture: sum(
        scaled(0.5, sum<Dimension>(quantity("lowerDiameter"), quantity("upperDiameter"))),
        scaled(2, sleeve),
      ),
      length: sleeveHeight,
    },
    {
      id: "lip",
      kind: "surface",
      direction: "normal",
      at: { part: "spout", align: { y: "max" } },
      width: scaled(2, sip),
      depth: scaled(2, sip),
    },
    {
      id: "lidRim",
      kind: "surface",
      direction: "normal",
      at: { part: "lid", align: { y: "max" } },
      width: scaled(2, lidTop),
      depth: scaled(2, lidTop),
    },
    ...(straw !== undefined
      ? [
          {
            id: "strawTip",
            kind: "surface",
            direction: "along",
            at: {
              part: "straw",
              align: { y: "max" },
            },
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
                      strawLength: "The straw rises above the lid.",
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
          terms: {
            height: 1,
            sleeveBase: -1,
            sleeveHeight: -1,
            wallThickness: -1,
          },
          minimum: 0,
          reason: "The sleeve ends below the rim.",
        },
        {
          terms: { baseDiameter: 1, wallThickness: -2 },
          minimum: 0,
          reason: "The base is wider than its two walls.",
        },
        {
          terms: { rimDiameter: 0.5, wallThickness: -1, sipDiameter: -2 },
          minimum: 0,
          reason: "The drinking spout stands on the lid.",
        },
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
