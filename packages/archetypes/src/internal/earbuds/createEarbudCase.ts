import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeEarbuds } from "../../models/props/instrument/AutoMovieArchetypeEarbuds";
import { chamferedSection } from "../authored-measures/chamferedSection";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { touching } from "../contact-surfaces/touching";
import { EARBUDS_BUILDS } from "./EARBUDS_BUILDS";
import { EARBUDS_COLORS } from "./EARBUDS_COLORS";
import { EARBUDS_LIMITS } from "./EARBUDS_LIMITS";
import { EARBUDS_UNITS } from "./EARBUDS_UNITS";

type Dimension = AutoMovieArchetypeEarbuds.Dimension;
type Affordance = AutoMovieArchetypeEarbuds.Affordance;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;
type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;

/** The two bud pockets, the left one toward `+X`. */
const POCKETS = [
  { id: "leftMouth", x: 1 },
  { id: "rightMouth", x: -1 },
] as const;

/** A hollow case with two open bud pockets and a hollow lid on a back hinge. */
export function createEarbudCase(
  params: AutoMovieArchetypeEarbuds.ICaseParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const build = { ...EARBUDS_BUILDS.chargingCase, ...params.build };
  const colors = { ...EARBUDS_COLORS.chargingCase, ...params.colors };
  const shell = { color: colors.shell, surface: "plastic" } as const;
  const caseWidth = quantity("caseWidth");
  const caseHeight = quantity("caseHeight");
  const caseDepth = quantity("caseDepth");
  const lidHeight = quantity("lidHeight");
  const slotDiameter = quantity("slotDiameter");
  const halfWidth = scaled(0.5, caseWidth);
  const halfDepth = scaled(0.5, caseDepth);
  const corner = scaled(build.corner, caseDepth);
  const wall = scaled(build.wall, lidHeight);
  const seam = difference(caseHeight, lidHeight);
  const roof = difference(caseHeight, wall);
  const innerWidth = difference(halfWidth, wall);
  const innerDepth = difference(halfDepth, wall);
  const innerCorner = scaled(build.innerCorner, corner);
  const outside = (y: Bind) =>
    chamferedSection<Dimension>("xz", y, halfWidth, halfDepth, corner);
  const inside = (y: Bind) =>
    chamferedSection<Dimension>("xz", y, innerWidth, innerDepth, innerCorner);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "earbudCase",
    name: "earbud case",
    draw: {
      family: "earbuds",
      units: EARBUDS_UNITS,
      seed,
      fixed: params,
      choices: { kind: { value: "chargingCase", options: EARBUDS_LIMITS } },
      constraints: [
        {
          terms: { caseHeight: 1, lidHeight: scaled<never>(-1, sum<never>(1, scaled<never>(2, build.wall))) },
          minimum: 0,
          reason: "The deck lies above the case's floor.",
        },
        {
          terms: {
            caseWidth: 0.25,
            slotDiameter: scaled<never>(-1, build.pocket),
            lidHeight: scaled<never>(-1, build.wall),
          },
          minimum: 0,
          reason: "Both pockets lie apart and inside the case's walls.",
        },
        {
          terms: { caseDepth: 0.5, slotDiameter: -0.5, lidHeight: scaled<never>(-1, build.wall) },
          minimum: 0,
          reason: "A pocket lies between the front and back walls.",
        },
      ],
    },
    parts: [
      {
        id: "floor",
        shape: { type: "loft", outer: [inside(0), outside(wall)] },
        ...shell,
      },
      {
        id: "baseWall",
        shape: {
          type: "loft",
          closed: true,
          outer: [outside(wall), outside(seam)],
          inner: [inside(wall), inside(seam)],
        },
        ...shell,
      },
      {
        id: "deck",
        shape: {
          type: "extrusion",
          outer: chamferedSection<Dimension>(
            "xy",
            0,
            innerWidth,
            innerDepth,
            innerCorner,
          ).map(({ x, y }) => ({ x, y })),
          holes: POCKETS.map(({ x }) => [
            {
              center: { x: scaled(scaled<never>(0.25, x), caseWidth), y: 0 },
              radii: {
                x: scaled(build.pocket, slotDiameter),
                y: scaled(0.5, slotDiameter),
              },
              from: 0,
              to: 360,
            },
          ]),
          depth: wall,
        },
        color: colors.deck,
        surface: "plastic",
      },
      {
        id: "lidWall",
        shape: {
          type: "loft",
          closed: true,
          outer: [outside(seam), outside(roof)],
          inner: [inside(seam), inside(roof)],
        },
        ...shell,
      },
      {
        id: "lidTop",
        shape: { type: "loft", outer: [outside(roof), inside(caseHeight)] },
        ...shell,
      },
    ],
    connections: [
      {
        parent: {
          part: null,
          offset: { y: difference(seam, scaled(0.5, wall)) },
          turn: { x: 90 },
        },
        child: { part: "deck" },
      },
    ],
    joints: [
      {
        // The lid stands where a staging poses it. No magnet pulls it shut.
        id: "lid",
        kind: "hinge",
        at: {
          part: null,
          offset: { y: seam, z: scaled(-1, halfDepth) },
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: quantity("lidAngle"),
        carries: ["lidWall", "lidTop"],
        rides: null,
      },
    ],
    sites: touching([
      {
        // Held across its depth below the lid, which stays free.
        id: "caseGrip",
        symmetry: "half",
        at: {
          part: null,
          offset: { y: scaled(0.5, seam) },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        aperture: caseDepth,
        length: halfWidth,
      },
      {
        // The flat front of the lid, between its bevelled corners.
        id: "lidPush",
        at: {
          part: null,
          offset: { y: scaled(0.5, sum(seam, roof)), z: halfDepth },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: difference(caseWidth, scaled(2, corner)),
        depth: difference(roof, seam),
        rides: "lid",
      },
      ...POCKETS.map(
        ({ id, x }): Node<IAutoMovieModelSite<Affordance>> => ({
          id,
          at: {
            part: null,
            offset: { x: scaled(scaled<never>(0.25, x), caseWidth), y: seam },
            facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
          },
          depth: difference(seam, wall),
        }),
      ),
    ]),
    rig: {
      symmetries: sidesAlike([
        ["leftMouth", "rightMouth"],
      ]),
    },
    physics: {
      mass: quantity("mass"),
      material: "composite",
      acoustic: "plastic",
    },
  };
}
