import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeMicrophone } from "../../models/music/AutoMovieArchetypeMicrophone";

/**
 * A tabletop desk microphone: a weighted base on a rubber underside, a
 * gooseneck rising and bending toward the front in one arc, a capsule with a
 * grille that goes on where the neck ends, and a round mute button on the flat
 * top of the base in front of the neck.
 */
export function declareDeskStandMicrophone(
  params: AutoMovieArchetypeMicrophone.IParams,
  draw: IAutoMovieModelDraw<AutoMovieArchetypeMicrophone.Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeMicrophone.Affordance,
  AutoMovieArchetypeMicrophone.Dimension
> {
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
  const half = (value: typeof baseDiameter | typeof neckDiameter | typeof capsuleDiameter | typeof grilleDiameter | typeof muteDiameter | typeof grilleLength) =>
    ({ operator: "*", left: 0.5, right: value }) as const;
  const baseRadius = half(baseDiameter);
  const neckRadius = half(neckDiameter);
  const capsuleRadius = half(capsuleDiameter);
  const grilleRadius = half(grilleDiameter);
  const muteRadius = half(muteDiameter);
  const muteHeight = {
    operator: "*",
    left: 0.25,
    right: muteDiameter,
  } as const;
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
          terms: { baseDiameter: 0.38, muteDiameter: -1 },
          minimum: 0,
          reason: "The mute button stands on the base's flat top.",
        },
        {
          terms: { baseDiameter: 0.56, muteDiameter: -1, neckDiameter: -1 },
          minimum: 0,
          reason: "The mute button stands clear of the gooseneck.",
        },
        {
          terms: { muteDiameter: 1, muteTravel: -4 },
          minimum: 0,
          reason: "The mute button stands at least its travel above the base.",
        },
      ],
    },
    parts: [
      {
        id: "rubber",
        shape: {
          type: "tube",
          segments: 32,
          stations: [
            { y: 0, outer: baseRadius },
            { y: rubberThickness, outer: baseRadius },
          ],
        },
        color: "#1c1c1f",
      },
      {
        id: "base",
        shape: {
          type: "tube",
          segments: 32,
          stations: [
            { y: rubberThickness, outer: baseRadius },
            {
              y: baseHeight,
              outer: { operator: "*", left: 0.47, right: baseDiameter },
            },
          ],
        },
        color: "#3a3d42",
        // Authored, against the other parts: a weighted base.
        density: 4,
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
              segments: 12,
            },
          ],
        },
        color: "#55595f",
      },
      {
        id: "capsule",
        shape: {
          type: "tube",
          segments: 24,
          stations: [
            { y: 0, outer: neckRadius },
            {
              y: { operator: "-", left: capsuleRadius, right: neckRadius },
              outer: capsuleRadius,
            },
            { y: capsuleLength, outer: capsuleRadius },
          ],
        },
        color: "#2b2b2e",
      },
      {
        id: "grille",
        shape: {
          type: "tube",
          segments: 24,
          stations: [
            { y: 0, outer: capsuleRadius },
            {
              y: { operator: "*", left: 0.25, right: grilleLength },
              outer: grilleRadius,
            },
            {
              y: { operator: "*", left: 0.75, right: grilleLength },
              outer: grilleRadius,
            },
            {
              y: grilleLength,
              outer: { operator: "*", left: 0.4, right: grilleDiameter },
            },
          ],
        },
        color: "#b9bcc2",
      },
      {
        id: "grilleBand",
        shape: {
          type: "torus",
          radius: grilleRadius,
          tube: { operator: "*", left: 0.06, right: grilleDiameter },
          segments: 24,
        },
        color: "#55595f",
      },
      {
        id: "muteButton",
        shape: {
          type: "tube",
          segments: 24,
          stations: [
            { y: 0, outer: muteRadius },
            {
              y: { operator: "*", left: 0.75, right: muteHeight },
              outer: muteRadius,
            },
            {
              y: muteHeight,
              outer: { operator: "*", left: 0.4, right: muteDiameter },
            },
          ],
        },
        color: "#c9ccd0",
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
          offset: { y: half(grilleLength) },
        },
        child: { part: "grilleBand" },
      },
      {
        parent: {
          part: "base",
          align: { y: "max" },
          offset: { z: { operator: "*", left: 0.28, right: baseDiameter } },
        },
        child: { part: "muteButton", align: { y: "min" } },
      },
    ],
    joints: [
      {
        id: "muteButton",
        kind: "button",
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
    sites: [
      {
        id: "base",
        kind: "surface",
        direction: "normal",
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
        kind: "socket",
        direction: "along",
        at: {
          part: "grille",
          align: { y: "max" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
