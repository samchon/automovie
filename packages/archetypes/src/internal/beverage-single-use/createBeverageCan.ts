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
import { neverBack } from "../rig-ties/neverBack";
import { pushedBy } from "../rig-ties/pushedBy";
import { streamOf } from "../vessel-contents/streamOf";
import { BEVERAGE_CAN_COLORS } from "./BEVERAGE_CAN_COLORS";
import { BEVERAGE_SINGLE_USE_BUILD } from "./BEVERAGE_SINGLE_USE_BUILD";
import { BEVERAGE_SINGLE_USE_UNITS } from "./BEVERAGE_SINGLE_USE_UNITS";

/**
 * A sealed, hollow drink can with a recessed lid. Its tab bends at the opening's
 * edge off a small plate that the rivet holds to the lid. Lifting the tab by its
 * finger end tips its nose over that edge and pushes the opening's flap down
 * into the can. The flap stays there when the tab is laid back.
 */
export function createBeverageCan(
  params: AutoMovieArchetypeBeverageSingleUse.ICanParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, build, colors: chosen, stream, ...fixed } =
    params;
  const made = { ...BEVERAGE_SINGLE_USE_BUILD.can, ...build };
  const colors = { ...BEVERAGE_CAN_COLORS, ...chosen };
  const { mouth, rivet, sheet, finger, lift, fold } = made;
  // The opening's edge nearest the rivet, a share of the lid's radius.
  const edge = difference<never>(mouth.centre, mouth.along);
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
      color: colors.body,
      surface: "aluminium",
    },
    {
      id: "body",
      shape: {
        type: "tube",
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
      color: colors.body,
      surface: "aluminium",
    },
    {
      id: "lid",
      shape: {
        type: "extrusion",
        outer: ellipse(0, lidRadius, lidRadius, 48),
        holes: [
          ellipse(
            scaled(scaled<never>(-1, mouth.centre), lidRadius),
            scaled(mouth.across, lidRadius),
            scaled(mouth.along, lidRadius),
            24,
          ),
        ],
        depth: wall,
      },
      color: colors.end,
      surface: "aluminium",
    },
    {
      id: "mouthFlap",
      shape: {
        type: "extrusion",
        outer: ellipse(
          scaled(scaled<never>(-1, mouth.centre), lidRadius),
          scaled(scaled<never>(mouth.flap, mouth.across), lidRadius),
          scaled(scaled<never>(mouth.flap, mouth.along), lidRadius),
          24,
        ),
        depth: scaled(sheet, wall),
      },
      color: colors.flap,
      surface: "aluminium",
    },
    {
      id: "rivet",
      shape: {
        type: "cylinder",
        radius: scaled(rivet.radius, tabWidth),
        height: scaled(rivet.height, tabThickness),
      },
      color: colors.end,
      surface: "aluminium",
    },
    {
      id: "rivetPlate",
      shape: {
        type: "tube",
        stations: [0, scaled(rivet.thickness, tabThickness)].map((y) => ({
          y,
          outer: scaled(rivet.plate, tabWidth),
          inner: scaled(rivet.radius, tabWidth),
        })),
      },
      color: colors.tab,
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
          },
          {
            center: { x: 0, y: 0 },
            radii: { x: tabHalf, y: tabHalf },
            from: 180,
            to: 360,
          },
        ],
        holes: [
          ellipse(
            0,
            scaled(rivet.hole, tabWidth),
            scaled(rivet.hole, tabWidth),
            10,
          ),
          ellipse(
            fingerEnd,
            scaled(finger, tabWidth),
            scaled(finger, tabWidth),
            12,
          ),
        ],
        depth: tabThickness,
      },
      color: colors.tab,
      surface: "aluminium",
    },
  ];
  const drink =
    stream === undefined
      ? null
      : streamOf<Dimension>({
          ...stream,
          id: "drink",
          at: {
            part: null,
            offset: { y: height, z: neckRadius },
            turn: { x: 90 },
          },
        });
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
      // The last two rows keep the tab's finger hole and the lid's opening within
      // their parts.
      constraints: [
        {
          terms: { height: 1, shoulderHeight: -2, recessDepth: -1 },
          minimum: 0,
          reason: "The can's two tapers and its recess fit in its height.",
        },
        {
          terms: { tabLength: 1, tabWidth: scaled<never>(-1, sum<never>(1, sum<never>(finger, rivet.hole))) },
          minimum: 0,
          reason: "The finger hole lies clear of the rivet.",
        },
        {
          terms: {
            tabWidth: 0.5,
            neckDiameter: scaled<never>(-0.5, edge),
            wallThickness: edge,
          },
          minimum: 0,
          reason: "The tab's nose reaches over the edge of the opening.",
        },
      ],
    },
    parts: [...parts, ...(drink?.parts ?? [])],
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
      ...(drink?.connections ?? []),
    ],
    ...(drink && { outputs: drink.outputs }),
    // The tab lies on the lid inside the rim and lifts clear of it.
    relations: [{ type: "apart", things: ["pullTab"], from: ["body"] }],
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
        travel: fold,
        carries: ["mouthFlap"],
        rides: null,
      },
    ],
    sites: touching([
      {
        id: "body",
        symmetry: "round",
        at: {
          part: null,
          offset: { y: scaled(0.5, body) },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        aperture: quantity<Dimension>("diameter"),
        length: difference<Dimension>(body, scaled(2, shoulder)),
        rides: null,
      },
      {
        id: "tabEdge",
        symmetry: "none",
        at: {
          part: null,
          offset: {
            y: sum(body, scaled(0.5, tabThickness)),
            z: difference(tabHalf, tabLength),
          },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
        },
        aperture: tabThickness,
        length: tabWidth,
        rides: "pullTab",
      },
      {
        id: "lip",
        at: {
          part: null,
          offset: {
            y: height,
            z: difference(neckRadius, scaled(0.5, wall)),
          },
        },
        width: scaled(scaled<never>(2, mouth.across), lidRadius),
        depth: wall,
        rides: null,
      },
      {
        id: "lidEdge",
        at: { part: null, offset: { y: height } },
        width: scaled(2, neckRadius),
        depth: scaled(2, neckRadius),
        rides: null,
      },
    ]),
    rig: {
      ...(drink && { channels: drink.channels }),
      couplings: [
        pushedBy<Dimension>("mouthFlap", "pullTab", fold, lift),
        neverBack<Dimension>("mouthFlap", fold),
      ],
    },
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "aluminium",
      rests: "aluminium",
    },
  };
}
type Dimension = AutoMovieArchetypeBeverageSingleUse.Dimension;
type Affordance = AutoMovieArchetypeBeverageSingleUse.Affordance;
type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;

type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;
