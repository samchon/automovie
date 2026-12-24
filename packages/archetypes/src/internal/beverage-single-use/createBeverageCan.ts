import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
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

type Dimension = AutoMovieArchetypeBeverageSingleUse.Dimension;
type Affordance = AutoMovieArchetypeBeverageSingleUse.Affordance;
type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

/**
 * A sealed, hollow drink can with a recessed lid. Its tab bends at the opening's
 * edge off a small plate that the rivet holds to the lid. Lifting the tab by its
 * finger end tips its nose over that edge, and the opening's flap folds down
 * into the can.
 */
export function createBeverageCan(
  params: AutoMovieArchetypeBeverageSingleUse.ICanParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, build, ...fixed } = params;
  const made = { ...BEVERAGE_SINGLE_USE_BUILD.can, ...build };
  const { mouth, lift, fold } = made;
  // The opening's edge nearest the rivet, a share of the lid's radius.
  const edge: number = mouth.centre - mouth.along;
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
  const lidRadius = difference<Dimension>(neckRadius, wall);
  const fingerEnd = difference<Dimension>(tabLength, tabWidth);
  const mouthEdge = scaled(edge, lidRadius);
  const ellipse = (y: Bind, across: Bind, along: Bind, segments: number) => [
    {
      center: { x: 0, y },
      radii: { x: across, y: along },
      from: 0,
      to: 360,
      segments,
    },
  ];
  const parts: Node<IAutoMovieModelElement>[] = [
    {
      id: "bottom",
      shape: { type: "cylinder", radius: lidRadius, height: wall },
      color: made.bodyColor,
      surface: "aluminium",
    },
    {
      id: "body",
      shape: {
        type: "tube",
        segments: 48,
        stations: [
          { y: 0, outer: neckRadius, inner: lidRadius },
          { y: shoulder, outer: radius, inner: difference(radius, wall) },
          {
            y: difference(body, shoulder),
            outer: radius,
            inner: difference(radius, wall),
          },
          { y: body, outer: neckRadius, inner: lidRadius },
          { y: height, outer: neckRadius, inner: lidRadius },
        ],
      },
      color: made.bodyColor,
      surface: "aluminium",
    },
    {
      id: "lid",
      shape: {
        type: "extrusion",
        outer: ellipse(0, lidRadius, lidRadius, 48),
        holes: [
          ellipse(
            scaled(-mouth.centre, lidRadius),
            scaled(mouth.across, lidRadius),
            scaled(mouth.along, lidRadius),
            24,
          ),
        ],
        depth: wall,
      },
      color: made.endColor,
      surface: "aluminium",
    },
    {
      id: "mouthFlap",
      shape: {
        type: "extrusion",
        outer: ellipse(
          scaled(-mouth.centre, lidRadius),
          scaled(0.97 * mouth.across, lidRadius),
          scaled(0.97 * mouth.along, lidRadius),
          24,
        ),
        depth: scaled(0.5, wall),
      },
      color: made.flapColor,
      surface: "aluminium",
    },
    {
      id: "rivet",
      shape: {
        type: "cylinder",
        radius: scaled(0.12, tabWidth),
        height: scaled(1.5, tabThickness),
      },
      color: made.endColor,
      surface: "aluminium",
    },
    {
      id: "rivetPlate",
      shape: {
        type: "tube",
        segments: 16,
        stations: [0, scaled(0.5, tabThickness)].map((y) => ({
          y,
          outer: scaled(0.16, tabWidth),
          inner: scaled(0.12, tabWidth),
        })),
      },
      color: made.tabColor,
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
          ellipse(0, scaled(0.17, tabWidth), scaled(0.17, tabWidth), 10),
          ellipse(fingerEnd, scaled(0.3, tabWidth), scaled(0.3, tabWidth), 12),
        ],
        depth: tabThickness,
      },
      color: made.tabColor,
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
            takeawayLid: {},
            beverageCan: {
              limits: authoredLimits(BEVERAGE_SINGLE_USE_UNITS, {
                diameter: "The can is a positive diameter.",
                neckDiameter: "The neck at both ends is a positive diameter.",
                height: "The can rises from its base to its rim.",
                shoulderHeight: "Each neck taper has a positive height.",
                recessDepth: "The lid lies below the rim.",
                wallThickness: "The metal has a positive thickness.",
                tabLength: "The pull tab has a positive length.",
                tabWidth: "The pull tab has a positive width.",
                tabThickness: "The pull tab has a positive thickness.",
                mass: "The empty can has a positive mass.",
              }),
            },
          },
        },
      },
      // @todo A relation names parts and sites, not a hole. One that names the
      // tab's finger hole and the lid's opening replaces the last two rows.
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
        {
          terms: {
            tabWidth: 0.5,
            neckDiameter: -0.5 * edge,
            wallThickness: edge,
          },
          minimum: 0,
          reason: "The tab's nose reaches over the edge of the opening.",
        },
      ],
    },
    parts,
    connections: [
      {
        parent: { part: null },
        child: { part: "bottom", align: { y: "min" } },
      },
      { parent: { part: null }, child: { part: "body", align: { y: "min" } } },
      {
        parent: { part: null, offset: { y: body }, turn: { x: -90 } },
        child: { part: "lid", align: { z: "max" } },
      },
      {
        parent: { part: null, offset: { y: body }, turn: { x: -90 } },
        child: { part: "mouthFlap", align: { z: "max" } },
      },
      {
        parent: { part: null, offset: { y: body } },
        child: { part: "rivet", align: { y: "min" } },
      },
      {
        parent: { part: null, offset: { y: body } },
        child: { part: "rivetPlate", align: { y: "min" } },
      },
      {
        parent: { part: null, offset: { y: body }, turn: { x: -90 } },
        child: { part: "pullTab", align: { z: "min" } },
      },
    ],
    joints: [
      {
        id: "pullTab",
        kind: "hinge",
        at: {
          part: null,
          offset: { y: sum(body, tabThickness), z: mouthEdge },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        travel: lift,
        carries: ["pullTab"],
        rides: null,
      },
      {
        id: "mouthFlap",
        kind: "hinge",
        at: {
          part: null,
          offset: { y: body, z: mouthEdge },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        // @todo The nose pushes the real flap. The compiler has no follower that
        // the contact of another part turns; that coupling replaces this stroke,
        // which meets the nose only at the end of the tab's lift.
        travel: fold,
        follows: { type: "stroke", id: "pullTab" },
        carries: ["mouthFlap"],
        rides: null,
      },
    ],
    sites: touching([
      {
        id: "body",
        kind: "handle",
        symmetry: "round",
        at: {
          part: null,
          offset: { y: scaled(0.5, body) },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
        aperture: quantity<Dimension>("diameter"),
        length: difference<Dimension>(body, scaled(2, shoulder)),
        rides: null,
      },
      {
        id: "tabEdge",
        kind: "handle",
        symmetry: "none",
        at: {
          part: null,
          offset: {
            y: sum(body, scaled(0.5, tabThickness)),
            z: difference(tabHalf, tabLength),
          },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "precision",
        aperture: tabThickness,
        length: tabWidth,
        rides: "pullTab",
      },
      {
        id: "lip",
        kind: "surface",
        direction: "normal",
        at: {
          part: null,
          offset: {
            y: height,
            z: difference(neckRadius, scaled(0.5, wall)),
          },
        },
        width: scaled(2 * mouth.across, lidRadius),
        depth: wall,
        rides: null,
      },
      {
        id: "lidRim",
        kind: "surface",
        direction: "normal",
        at: { part: null, offset: { y: height } },
        width: scaled(2, neckRadius),
        depth: scaled(2, neckRadius),
        rides: null,
      },
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "aluminium",
      rests: "aluminium",
    },
  };
}
