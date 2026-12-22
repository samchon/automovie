import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDeskBoomMic } from "../../models/music/AutoMovieArchetypeDeskBoomMic";
import { authoredDraw } from "../device-parts/authoredDraw";
import { boxPart } from "../device-parts/boxPart";
import { placeAt } from "../device-parts/placeAt";
import { roundPart } from "../device-parts/roundPart";
import { add, mul, sub } from "../hobby-geometry/hobbyGeometry";
import { BOOM_MIC_UNITS } from "./BOOM_MIC_UNITS";

type Dimension = AutoMovieArchetypeDeskBoomMic.Dimension;

/** Arm and head travel either way, degrees; authored, not measured. */
const YAW = 90;
const PITCH = 40;

/**
 * A scissor arm clamped to the back edge of a desk, reaching toward `+Z` with a
 * shock-mounted microphone and a pop filter. The origin is on the desk top at
 * the clamp.
 */
export function createDeskBoomMicArchetype(
  params: AutoMovieArchetypeDeskBoomMic.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeDeskBoomMic.Affordance,
  Dimension
> {
  const clampWidth = { dimension: "clampWidth" } as const;
  const clampDepth = { dimension: "clampDepth" } as const;
  const jawThickness = { dimension: "jawThickness" } as const;
  const tableThickness = { dimension: "tableThickness" } as const;
  const postHeight = { dimension: "postHeight" } as const;
  const armDiameter = { dimension: "armDiameter" } as const;
  const lowerRise = { dimension: "lowerRise" } as const;
  const lowerReach = { dimension: "lowerReach" } as const;
  const upperDrop = { dimension: "upperDrop" } as const;
  const upperReach = { dimension: "upperReach" } as const;
  const micDiameter = { dimension: "micDiameter" } as const;
  const micLength = { dimension: "micLength" } as const;
  const popDiameter = { dimension: "popDiameter" } as const;
  const popThickness = { dimension: "popThickness" } as const;
  const popGap = { dimension: "popGap" } as const;
  const mass = { dimension: "mass" } as const;
  const armRadius = mul(0.5, armDiameter);
  const elbowY = add(postHeight, lowerRise);
  const headY = sub(elbowY, upperDrop);
  const headZ = add(lowerReach, upperReach);
  const shoulder = { part: null, offset: { y: postHeight } };
  const elbow = { part: null, offset: { y: elbowY, z: lowerReach } };
  const head = { part: null, offset: { y: headY, z: headZ } };
  const micZ = add(headZ, mul(0.5, micLength));
  const popZ = add(add(headZ, micLength), popGap);
  const xHinge = {
    out: { x: 1, y: 0, z: 0 },
    along: { x: 0, y: 0, z: 1 },
  };
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "deskBoomMic",
    name: "desk boom microphone",
    draw: authoredDraw<Dimension>("deskBoomMic", BOOM_MIC_UNITS, params, seed, [
      {
        terms: { lowerRise: 1, upperDrop: -1 },
        minimum: 0,
        reason: "The head stays above the shoulder.",
      },
      {
        terms: { clampDepth: 1, jawThickness: -2 },
        minimum: 0,
        reason: "The jaws reach past the clamp's spine.",
      },
    ]),
    parts: [
      boxPart("topJaw", clampWidth, jawThickness, clampDepth, "#2b2b2e"),
      boxPart("bottomJaw", clampWidth, jawThickness, clampDepth, "#2b2b2e"),
      boxPart("spine", clampWidth, add(tableThickness, mul(2, jawThickness)), jawThickness, "#2b2b2e"),
      roundPart("post", mul(0.7, armDiameter), postHeight, "#3a3d42"),
      {
        id: "lowerArm",
        shape: { type: "strut", radius: armRadius, from: shoulder, to: elbow, round: true },
        color: "#2b2b2e",
      },
      {
        id: "upperArm",
        shape: { type: "strut", radius: armRadius, from: elbow, to: head, round: true },
        color: "#2b2b2e",
      },
      {
        id: "shockRing",
        shape: {
          type: "torus",
          radius: mul(0.75, micDiameter),
          tube: mul(0.08, micDiameter),
          segments: 24,
        },
        color: "#55595f",
      },
      roundPart("microphone", mul(0.5, micDiameter), micLength, "#1c1c1f"),
      roundPart("popFilter", mul(0.5, popDiameter), popThickness, "#15161a"),
      {
        id: "popArm",
        shape: {
          type: "strut",
          radius: mul(0.3, armDiameter),
          from: head,
          to: { part: null, offset: { y: sub(headY, mul(0.5, popDiameter)), z: popZ } },
        },
        color: "#55595f",
      },
    ],
    connections: [
      placeAt("topJaw", { z: mul(0.5, clampDepth) }, { y: "min", z: "center" }),
      placeAt(
        "bottomJaw",
        { y: sub(0, tableThickness), z: mul(0.5, clampDepth) },
        { y: "max", z: "center" },
      ),
      placeAt("spine", { y: mul(-0.5, tableThickness) }, { z: "max" }),
      placeAt("post", { y: jawThickness, z: mul(0.25, clampDepth) }, { y: "min" }),
      placeAt("shockRing", { y: headY, z: micZ }, undefined, { x: 90 }),
      placeAt("microphone", { y: headY, z: headZ }, { y: "min" }, { x: 90 }),
      placeAt("popFilter", { y: headY, z: popZ }, { y: "min" }, { x: 90 }),
    ],
    joints: [
      {
        id: "baseYaw",
        kind: "hinge",
        at: {
          part: "post",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        travel: YAW,
        reverse: YAW,
        carries: ["post"],
        rides: null,
      },
      {
        id: "lowerPitch",
        kind: "hinge",
        at: { part: null, offset: { y: postHeight }, facing: xHinge },
        travel: PITCH,
        reverse: PITCH,
        carries: ["lowerArm"],
        rides: "baseYaw",
      },
      {
        id: "upperPitch",
        kind: "hinge",
        at: { part: null, offset: { y: elbowY, z: lowerReach }, facing: xHinge },
        travel: PITCH,
        reverse: PITCH,
        carries: ["upperArm"],
        rides: "lowerPitch",
      },
      {
        id: "headTilt",
        kind: "hinge",
        at: { part: null, offset: { y: headY, z: headZ }, facing: xHinge },
        travel: PITCH,
        reverse: PITCH,
        carries: ["shockRing", "microphone", "popFilter", "popArm"],
        rides: "upperPitch",
      },
    ],
    sites: [
      {
        id: "deskClamp",
        kind: "surface",
        direction: "normal",
        at: {
          part: "topJaw",
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: clampWidth,
        depth: clampDepth,
      },
      {
        id: "armGrip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "lowerArm",
          facing: { out: { x: 1, y: 0, z: 0 }, along: "y" },
        },
        grip: "power",
        aperture: armDiameter,
        length: mul(0.5, lowerReach),
      },
      {
        id: "micClip",
        kind: "socket",
        at: {
          part: "shockRing",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
      {
        id: "popFilterFace",
        kind: "surface",
        direction: "normal",
        at: {
          part: "popFilter",
          align: { y: "max" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: popDiameter,
        depth: popDiameter,
      },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
