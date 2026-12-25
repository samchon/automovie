import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeMicrophone } from "../../models/music/AutoMovieArchetypeMicrophone";
import { touching } from "../contact-surfaces/touching";
import { scaled } from "../authored-measures/scaled";
import { PRESSED } from "../contact-surfaces/PRESSED";
import { MICROPHONE_BUILDS } from "./MICROPHONE_BUILDS";
import { MICROPHONE_COLORS } from "./MICROPHONE_COLORS";

/**
 * A tabletop desk microphone: a weighted base on a rubber underside, a
 * flexible gooseneck rising and bending toward the front in one arc, a capsule
 * with a grille that goes on where the neck ends, and a round mute button on
 * the flat top of the base in front of the neck.
 */
export function declareDeskStandMicrophone(
  params: Extract<AutoMovieArchetypeMicrophone.IParams, { kind: "deskStand" }>,
  draw: IAutoMovieModelDraw<AutoMovieArchetypeMicrophone.Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeMicrophone.Affordance,
  AutoMovieArchetypeMicrophone.Dimension
> {
  const build = { ...MICROPHONE_BUILDS.deskStand, ...params.build };
  const painted = { ...MICROPHONE_COLORS, ...params.colors };
  const baseDiameter = { dimension: "baseDiameter" } as const;
  const baseHeight = { dimension: "baseHeight" } as const;
  const rubberThickness = { dimension: "rubberThickness" } as const;
  const neckReach = { dimension: "neckReach" } as const;
  const neckRise = { dimension: "neckRise" } as const;
  const neckDiameter = { dimension: "neckDiameter" } as const;
  const capsuleLength = { dimension: "capsuleLength" } as const;
  const capsuleDiameter = { dimension: "capsuleDiameter" } as const;
  const grilleDiameter = { dimension: "grilleDiameter" } as const;
  const grilleLength = { dimension: "grilleLength" } as const;
  const muteDiameter = { dimension: "muteDiameter" } as const;
  const muteTravel = { dimension: "muteTravel" } as const;
  const mass = { dimension: "mass" } as const;
  const half = (
    value: typeof baseDiameter | typeof neckDiameter | typeof capsuleDiameter | typeof grilleDiameter | typeof muteDiameter | typeof grilleLength,
  ) =>
    ({ operator: "*", left: 0.5, right: value }) as const;
  const baseRadius = half(baseDiameter);
  const neckRadius = half(neckDiameter);
  const capsuleRadius = half(capsuleDiameter);
  const grilleRadius = half(grilleDiameter);
  const muteRadius = half(muteDiameter);
  const muteHeight = { dimension: "muteHeight" } as const;
  const neckTopY = {
    operator: "+",
    left: baseHeight,
    right: neckRise,
  } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "microphone",
    name: "desk stand microphone",
    draw: {
      ...draw,
      constraints: [
        {
          terms: { capsuleLength: 2, capsuleDiameter: -1, neckDiameter: 1 },
          minimum: 0,
          reason: "The capsule's shoulder ends before its far end.",
        },
        {
          terms: { topDiameter: 1, muteReach: -2, muteDiameter: -1 },
          minimum: 0,
          reason: "The mute button stands on the base's flat top.",
        },
        {
          terms: { muteReach: 2, muteDiameter: -1, neckDiameter: -1 },
          minimum: 0,
          reason: "The mute button stands clear of the gooseneck.",
        },
      ],
    },
    parts: [
      {
        id: "rubber",
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: baseRadius },
            { y: rubberThickness, outer: baseRadius },
          ],
        },
        color: painted.rubber,
      },
      {
        id: "base",
        shape: {
          type: "tube",
          stations: [
            { y: rubberThickness, outer: baseRadius },
            {
              y: baseHeight,
              outer: { operator: "*", left: 0.5, right: { dimension: "topDiameter" } },
            },
          ],
        },
        color: painted.base,
        mass: { dimension: "baseMass" },
      },
      {
        id: "gooseneck",
        shape: {
          type: "path",
          radius: neckRadius,
          points: [
            {
              center: { x: neckReach, y: baseHeight },
              radii: { x: neckReach, y: neckRise },
              from: 180,
              to: 90,
            },
          ],
        },
        color: painted.neck,
      },
      {
        id: "capsule",
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: neckRadius },
            {
              y: { operator: "-", left: capsuleRadius, right: neckRadius },
              outer: capsuleRadius,
            },
            { y: capsuleLength, outer: capsuleRadius },
          ],
        },
        color: painted.capsule,
      },
      {
        id: "grille",
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: capsuleRadius },
            ...build.grille.map(({ at, radius }) => ({
              y: scaled(at, grilleLength),
              outer: scaled(radius, grilleRadius),
            })),
          ],
        },
        color: painted.grille,
      },
      {
        id: "grilleBand",
        shape: {
          type: "torus",
          radius: grilleRadius,
          tube: scaled(build.band, grilleRadius),
        },
        color: painted.band,
      },
      {
        id: "muteButton",
        shape: {
          type: "tube",
          stations: build.button.map(({ at, radius }) => ({
            y: scaled(at, muteHeight),
            outer: scaled(radius, muteRadius),
          })),
        },
        color: painted.button,
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "rubber", align: { y: "min" } } },
      {
        parent: { part: "rubber", align: { y: "max" } },
        child: { part: "base", align: { y: "min" } },
      },
      // Turned about +Y, the arc's forward direction is the model's +Z.
      {
        parent: { part: null, turn: { y: -90 } },
        child: { part: "gooseneck" },
      },
      {
        parent: {
          part: null,
          offset: { y: neckTopY, z: neckReach },
          turn: { x: 90 },
        },
        child: { part: "capsule", align: { y: "min" } },
      },
      {
        parent: { part: "capsule", align: { y: "max" } },
        child: { part: "grille", align: { y: "min" } },
      },
      {
        parent: {
          part: "grille",
          align: { y: "min" },
          offset: { y: scaled(build.bandPlace, grilleLength) },
        },
        child: { part: "grilleBand" },
      },
      {
        parent: {
          part: "base",
          align: { y: "max" },
          offset: { z: { dimension: "muteReach" } },
        },
        child: { part: "muteButton", align: { y: "min" } },
      },
    ],
    fits: [
      { parts: ["grille", "grilleBand"], depth: scaled(build.band, grilleRadius) },
    ],
    joints: [
      {
        id: "muteButton",
        kind: "slider",
        axis: PRESSED,
        label: "button",
        at: {
          part: "muteButton",
          align: { y: "max" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        travel: muteTravel,
        carries: ["muteButton"],
        rides: null,
      },
    ],
    bends: [
      {
        id: "neck",
        part: "gooseneck",
        about: { x: 0, y: 0, z: 1 },
        turn: GOOSENECK_TURN,
        longest: neckDiameter,
        halvings: GOOSENECK_HALVINGS,
        held: "first",
        carries: ["capsule", "grille", "grilleBand"],
      },
    ],
    sites: touching([
      {
        id: "rest",
        at: {
          part: "rubber",
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: baseDiameter,
        depth: baseDiameter,
      },
      {
        id: "head",
        at: {
          part: "grille",
          align: { y: "max" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
    ]),
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}

/** Total angle a gooseneck bends either way in its plane, degrees (estimated). */
const GOOSENECK_TURN: number = 90;

/** Authored fineness: up to eight links follow the bend of the gooseneck. */
const GOOSENECK_HALVINGS: number = 3;
