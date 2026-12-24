import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeMicrophone } from "../../models/music/AutoMovieArchetypeMicrophone";
import { touching } from "../contact-surfaces/touching";

/**
 * A clip-on lavalier: a capsule with a foam windscreen held by a short mount in
 * front of a spring clip, and a cable hanging from the capsule's lower end. The
 * front jaw is flat; the back jaw meets it at the upper tip, stands off it by
 * the jaw gap and flares out into the lever a finger presses. It turns on the
 * spring's pin until the lever's end meets the front jaw, which opens the tip.
 */
export function declareLavalierMicrophone(
  params: AutoMovieArchetypeMicrophone.IParams,
  draw: IAutoMovieModelDraw<AutoMovieArchetypeMicrophone.Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeMicrophone.Affordance,
  AutoMovieArchetypeMicrophone.Dimension
> {
  const capsuleLength = { dimension: "capsuleLength" } as const;
  const capsuleDiameter = { dimension: "capsuleDiameter" } as const;
  const windscreenDiameter = { dimension: "windscreenDiameter" } as const;
  const mountLength = { dimension: "mountLength" } as const;
  const clipWidth = { dimension: "clipWidth" } as const;
  const clipHeight = { dimension: "clipHeight" } as const;
  const clipThickness = { dimension: "clipThickness" } as const;
  const jawGap = { dimension: "jawGap" } as const;
  const cableLength = { dimension: "cableLength" } as const;
  const cableDiameter = { dimension: "cableDiameter" } as const;
  const mass = { dimension: "mass" } as const;
  const capsuleRadius = {
    operator: "*",
    left: 0.5,
    right: capsuleDiameter,
  } as const;
  const windscreenRadius = {
    operator: "*",
    left: 0.5,
    right: windscreenDiameter,
  } as const;
  const halfWidth = { operator: "*", left: 0.5, right: clipWidth } as const;
  const halfHeight = { operator: "*", left: 0.5, right: clipHeight } as const;
  const quarterHeight = {
    operator: "*",
    left: 0.25,
    right: clipHeight,
  } as const;
  // Outline of the back jaw in the model's Z (outline x) and Y.
  const inner = { operator: "-", left: 0, right: jawGap } as const;
  const outer = { operator: "-", left: inner, right: clipThickness } as const;
  const leverInner = {
    operator: "-",
    left: inner,
    right: quarterHeight,
  } as const;
  const leverOuter = {
    operator: "-",
    left: leverInner,
    right: clipThickness,
  } as const;
  const tipOuter = { operator: "-", left: 0, right: clipThickness } as const;
  const low = { operator: "-", left: 0, right: halfHeight } as const;
  const lowBend = { operator: "-", left: 0, right: quarterHeight } as const;
  const capsuleZ = {
    operator: "+",
    left: clipThickness,
    right: mountLength,
  } as const;
  const bottom = {
    operator: "*",
    left: -0.5,
    right: capsuleLength,
  } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "microphone",
    name: "lavalier microphone",
    draw: {
      ...draw,
      constraints: [
        {
          terms: { mountLength: 2, windscreenDiameter: -1 },
          minimum: 0,
          reason: "The windscreen stands free of the clip's front jaw.",
        },
      ],
    },
    parts: [
      {
        id: "capsule",
        shape: {
          type: "tube",
          segments: 24,
          stations: [
            { y: 0, outer: capsuleRadius },
            { y: capsuleLength, outer: capsuleRadius },
          ],
        },
        color: "#2b2b2e",
      },
      {
        id: "windscreen",
        shape: {
          type: "ellipsoid",
          radii: {
            x: windscreenRadius,
            y: { operator: "*", left: 0.8, right: windscreenRadius },
            z: windscreenRadius,
          },
          latitudes: 8,
          longitudes: 16,
        },
        color: "#1c1c1f",
      },
      {
        id: "mount",
        shape: {
          type: "strut",
          radius: clipThickness,
          from: { part: null, offset: { z: clipThickness } },
          to: { part: null, offset: { z: capsuleZ } },
        },
        color: "#55595f",
      },
      {
        id: "jawFront",
        shape: {
          type: "extrusion",
          outer: [
            { x: 0, y: low },
            { x: clipThickness, y: low },
            { x: clipThickness, y: halfHeight },
            { x: 0, y: halfHeight },
          ],
          depth: clipWidth,
        },
        color: "#55595f",
      },
      {
        id: "jawBack",
        shape: {
          type: "extrusion",
          outer: [
            { x: 0, y: halfHeight },
            { x: tipOuter, y: halfHeight },
            { x: outer, y: quarterHeight },
            { x: outer, y: lowBend },
            { x: leverOuter, y: low },
            { x: leverInner, y: low },
            { x: inner, y: lowBend },
            { x: inner, y: quarterHeight },
          ],
          depth: clipWidth,
        },
        color: "#55595f",
      },
      {
        id: "clipSpring",
        shape: {
          type: "strut",
          radius: { operator: "*", left: 0.5, right: jawGap },
          from: {
            part: null,
            offset: {
              x: { operator: "-", left: 0, right: halfWidth },
              y: lowBend,
              z: { operator: "*", left: -0.5, right: jawGap },
            },
          },
          to: {
            part: null,
            offset: {
              x: halfWidth,
              y: lowBend,
              z: { operator: "*", left: -0.5, right: jawGap },
            },
          },
        },
        color: "#b9bcc2",
      },
      {
        // @todo A declaration has no cord that hangs from one end: a `line` is
        // taut between two anchors, and a `sheet` yield is a strip of cloth.
        // Once a hanging cord is declared, this bar becomes one of
        // `cableLength`, made fast at the capsule's lower end.
        id: "cable",
        shape: {
          type: "strut",
          radius: { operator: "*", left: 0.5, right: cableDiameter },
          from: { part: null, offset: { y: bottom, z: capsuleZ } },
          to: {
            part: null,
            offset: {
              y: { operator: "-", left: bottom, right: cableLength },
              z: capsuleZ,
            },
          },
          round: true,
        },
        color: "#1c1c1f",
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { z: capsuleZ } },
        child: { part: "capsule", align: { y: "center" } },
      },
      {
        parent: { part: "capsule", align: { y: "max" } },
        child: { part: "windscreen", align: { y: "min" } },
      },
      // Turned about +Y, the outline's +X is the model's +Z.
      {
        parent: { part: null, turn: { y: -90 } },
        child: { part: "jawFront" },
      },
      {
        parent: { part: null, turn: { y: -90 } },
        child: { part: "jawBack" },
      },
    ],
    joints: [
      {
        id: "jaw",
        kind: "hinge",
        at: {
          part: "clipSpring",
          align: { y: "center" },
          axes: "model",
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        travel: {
          point: { part: "jawBack", offset: { x: leverInner, y: low } },
          plane: {
            part: null,
            facing: { out: { x: 0, y: 0, z: 1 } },
          },
        },
        carries: ["jawBack"],
        rides: null,
      },
    ],
    sites: touching([
      {
        id: "clip",
        kind: "handle",
        symmetry: "none",
        at: {
          part: null,
          offset: { y: low, z: leverOuter },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "precision",
        // From the lever's back face to the front jaw's front face.
        aperture: {
          operator: "-",
          left: clipThickness,
          right: leverOuter,
        },
        length: clipWidth,
      },
      {
        id: "wear",
        kind: "socket",
        at: {
          part: null,
          offset: {
            y: quarterHeight,
            z: { operator: "*", left: -0.5, right: jawGap },
          },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
    ]),
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
