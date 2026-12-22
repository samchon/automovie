import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeBeverageSingleUse } from "../../models/props/container/AutoMovieArchetypeBeverageSingleUse";
import { authoredLimits } from "../household-geometry/authoredLimits";
import { difference } from "../household-geometry/difference";
import { quantity } from "../household-geometry/quantity";
import { scaled } from "../household-geometry/scaled";
import { BEVERAGE_SINGLE_USE_UNITS } from "./BEVERAGE_SINGLE_USE_UNITS";

type Dimension = AutoMovieArchetypeBeverageSingleUse.Dimension;
type Affordance = AutoMovieArchetypeBeverageSingleUse.Affordance;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

const ALUMINIUM: string = "#b9bcc2";

/** A sealed drink can with a recessed lid and a hinged pull tab. */
export function createBeverageCan(
  params: AutoMovieArchetypeBeverageSingleUse.ICanParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, ...fixed } = params;
  const radius = scaled(0.5, quantity<Dimension>("diameter"));
  const neckRadius = scaled(0.5, quantity<Dimension>("neckDiameter"));
  const height = quantity<Dimension>("height");
  const shoulder = quantity<Dimension>("shoulderHeight");
  const recess = quantity<Dimension>("recessDepth");
  const wall = quantity<Dimension>("wallThickness");
  const tabLength = quantity<Dimension>("tabLength");
  const tabWidth = quantity<Dimension>("tabWidth");
  const tabThickness = quantity<Dimension>("tabThickness");
  const tabHalf = scaled(0.5, tabWidth);
  const body = difference<Dimension>(height, recess);
  const fingerEnd = difference<Dimension>(tabLength, tabWidth);
  const parts: Node<IAutoMovieModelElement>[] = [
    {
      id: "body",
      shape: {
        type: "tube",
        segments: 48,
        stations: [
          { y: 0, outer: neckRadius },
          { y: shoulder, outer: radius },
          { y: difference(body, shoulder), outer: radius },
          { y: body, outer: neckRadius },
        ],
      },
      color: ALUMINIUM,
      surface: "aluminium",
    },
    {
      id: "rim",
      shape: {
        type: "tube",
        segments: 48,
        stations: [
          { y: 0, outer: neckRadius, inner: difference(neckRadius, wall) },
          { y: recess, outer: neckRadius, inner: difference(neckRadius, wall) },
        ],
      },
      color: ALUMINIUM,
      surface: "aluminium",
    },
    {
      id: "rivet",
      shape: {
        type: "cylinder",
        radius: scaled(0.12, tabWidth),
        height: scaled(2, tabThickness),
      },
      color: "#cfd2d6",
      surface: "aluminium",
    },
    {
      id: "pullTab",
      shape: {
        type: "extrusion",
        outer: [
          {
            center: { x: 0, y: fingerEnd },
            radii: { x: tabHalf, y: tabHalf },
            from: 0,
            to: 180,
            segments: 12,
          },
          {
            center: { x: 0, y: 0 },
            radii: { x: tabHalf, y: tabHalf },
            from: 180,
            to: 360,
            segments: 12,
          },
        ],
        holes: [
          [
            {
              center: { x: 0, y: 0 },
              radii: {
                x: scaled(0.17, tabWidth),
                y: scaled(0.17, tabWidth),
              },
              from: 0,
              to: 360,
              segments: 10,
            },
          ],
          [
            {
              center: { x: 0, y: fingerEnd },
              radii: {
                x: scaled(0.3, tabWidth),
                y: scaled(0.3, tabWidth),
              },
              from: 0,
              to: 360,
              segments: 12,
            },
          ],
        ],
        depth: tabThickness,
      },
      color: "#d4d7db",
      surface: "aluminium",
    },
  ];
  return {
    type: "model",
    location,
    id: id ?? "beverageCan",
    name: "beverage can",
    draw: {
      family: "beverageSingleUse",
      units: BEVERAGE_SINGLE_USE_UNITS,
      seed,
      fixed,
      choices: {
        kind: {
          value: "beverageCan",
          options: {
            takeawayCup: {},
            beverageCan: {
              limits: authoredLimits(BEVERAGE_SINGLE_USE_UNITS, {
                diameter: "The can is a positive diameter.",
                neckDiameter: "The neck at both ends is a positive diameter.",
                height: "The can rises from its base to its rim.",
                shoulderHeight: "Each neck taper has a positive height.",
                recessDepth: "The lid lies below the rim.",
                wallThickness: "The rim has a positive thickness.",
                tabLength: "The pull tab has a positive length.",
                tabWidth: "The pull tab has a positive width.",
                tabThickness: "The pull tab has a positive thickness.",
                mass: "The empty can has a positive mass.",
              }),
            },
          },
        },
      },
      constraints: [
        {
          terms: { diameter: 1, neckDiameter: -1 },
          minimum: 0,
          reason: "The neck is no wider than the can.",
        },
        {
          terms: { height: 1, shoulderHeight: -2, recessDepth: -1 },
          minimum: 0,
          reason: "The can's two tapers and its recess fit in its height.",
        },
        {
          terms: { neckDiameter: 0.5, wallThickness: -1, tabLength: -1 },
          minimum: 0,
          reason: "The tab lies on the lid inside the rim.",
        },
        {
          terms: { tabLength: 1, tabWidth: -1.5 },
          minimum: 0,
          reason: "The finger hole lies clear of the rivet.",
        },
      ],
    },
    parts,
    connections: [
      { parent: { part: null }, child: { part: "body", align: { y: "min" } } },
      {
        parent: { part: "body", align: { y: "max" } },
        child: { part: "rim", align: { y: "min" } },
      },
      {
        parent: { part: "body", align: { y: "max" } },
        child: { part: "rivet", align: { y: "min" } },
      },
      {
        parent: {
          part: "body",
          align: { y: "max" },
          offset: { y: scaled(0.5, tabThickness) },
        },
        child: { part: "pullTab", turn: { x: 90 } },
      },
    ],
    joints: [
      {
        id: "pullTab",
        kind: "hinge",
        at: {
          part: "body",
          align: { y: "max" },
          offset: { y: tabThickness },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        travel: 35,
        carries: ["pullTab"],
      },
    ],
    sites: [
      {
        id: "body",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "body",
          align: { y: "center" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
        aperture: quantity<Dimension>("diameter"),
        length: difference<Dimension>(height, scaled(2, shoulder)),
      },
      {
        id: "lip",
        kind: "surface",
        direction: "normal",
        at: {
          part: "body",
          align: { y: "max" },
          offset: { z: scaled(0.25, quantity<Dimension>("neckDiameter")) },
        },
        width: tabWidth,
        depth: tabWidth,
      },
      {
        id: "lidRim",
        kind: "surface",
        direction: "normal",
        at: { part: "rim", align: { y: "max" } },
        width: scaled(2, neckRadius),
        depth: scaled(2, neckRadius),
      },
    ],
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "aluminium",
      rests: "aluminium",
    },
  };
}
