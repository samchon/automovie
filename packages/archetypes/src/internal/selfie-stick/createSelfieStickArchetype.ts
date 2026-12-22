import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeSelfieStick } from "../../models/props/equipment/AutoMovieArchetypeSelfieStick";
import { authoredDraw } from "../device-parts/authoredDraw";
import { boxPart } from "../device-parts/boxPart";
import { placeAt } from "../device-parts/placeAt";
import { roundPart } from "../device-parts/roundPart";
import { add, mul, sub } from "../hobby-geometry/hobbyGeometry";
import { SELFIE_UNITS } from "./SELFIE_UNITS";

type Dimension = AutoMovieArchetypeSelfieStick.Dimension;

/** Pitch of the phone clamp either way, degrees; authored, not measured. */
const PITCH = 90;

/** A telescoping selfie stick standing along `+Y` from its grip's end. */
export function createSelfieStickArchetype(
  params: AutoMovieArchetypeSelfieStick.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSelfieStick.Affordance,
  Dimension
> {
  const gripLength = { dimension: "gripLength" } as const;
  const gripDiameter = { dimension: "gripDiameter" } as const;
  const shaftDiameter = { dimension: "shaftDiameter" } as const;
  const shaftLength = { dimension: "shaftLength" } as const;
  const extension = { dimension: "extension" } as const;
  const clampWidth = { dimension: "clampWidth" } as const;
  const clampHeight = { dimension: "clampHeight" } as const;
  const jawThickness = { dimension: "jawThickness" } as const;
  const buttonDiameter = { dimension: "buttonDiameter" } as const;
  const buttonTravel = { dimension: "buttonTravel" } as const;
  const strapRadius = { dimension: "strapRadius" } as const;
  const mass = { dimension: "mass" } as const;
  const shaftTop = add(gripLength, shaftLength);
  const headY = add(shaftTop, mul(0.5, shaftDiameter));
  const jawY = add(headY, mul(0.5, shaftDiameter));
  const gripFront = mul(0.5, gripDiameter);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "selfieStick",
    name: "selfie stick",
    draw: authoredDraw<Dimension>("selfieStick", SELFIE_UNITS, params, seed, [
      {
        terms: { gripLength: 1, shaftLength: 1, extension: -1 },
        minimum: 0,
        reason: "The drawn-out shaft stays in the handle.",
      },
    ]),
    parts: [
      roundPart("gripBody", mul(0.5, gripDiameter), gripLength, "#1c1c1f"),
      roundPart("shaft", mul(0.5, shaftDiameter), shaftLength, "#b9bcc2"),
      {
        id: "head",
        shape: { type: "sphere", radius: mul(0.8, shaftDiameter) },
        color: "#2b2b2e",
      },
      boxPart("clampBack", clampWidth, jawThickness, jawThickness, "#2b2b2e"),
      boxPart("lowerJaw", clampWidth, jawThickness, clampHeight, "#2b2b2e"),
      boxPart("shutterCap", buttonDiameter, buttonDiameter, mul(0.3, buttonDiameter), "#c9ccd0"),
      {
        id: "wristStrap",
        shape: { type: "torus", radius: strapRadius, tube: mul(0.1, strapRadius), segments: 24 },
        color: "#2b2b2e",
      },
    ],
    connections: [
      placeAt("gripBody", {}, { y: "min" }),
      placeAt("shaft", { y: gripLength }, { y: "min" }),
      placeAt("head", { y: headY }),
      placeAt("clampBack", { y: jawY, z: mul(-0.5, jawThickness) }, { y: "min" }),
      placeAt("lowerJaw", { y: jawY, z: mul(0.5, clampHeight) }, { y: "min" }),
      placeAt(
        "shutterCap",
        { y: mul(0.8, gripLength), z: add(gripFront, mul(0.15, buttonDiameter)) },
      ),
      placeAt("wristStrap", { y: sub(0, strapRadius) }, undefined, { x: 90 }),
    ],
    joints: [
      {
        id: "extension",
        kind: "slider",
        at: {
          part: "shaft",
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        travel: extension,
        carries: ["shaft", "head"],
        rides: null,
      },
      {
        id: "clampPitch",
        kind: "hinge",
        at: {
          part: "head",
          axes: "model",
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: PITCH,
        reverse: PITCH,
        carries: ["clampBack", "lowerJaw"],
        rides: "extension",
      },
      {
        id: "shutterButton",
        kind: "button",
        at: {
          part: "shutterCap",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        travel: buttonTravel,
        carries: ["shutterCap"],
        rides: null,
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "gripBody",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
        aperture: gripDiameter,
        length: gripLength,
      },
      {
        id: "phoneMount",
        kind: "socket",
        at: {
          part: "lowerJaw",
          align: { y: "max" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
      {
        id: "wristStrap",
        kind: "hook",
        at: {
          part: "wristStrap",
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
          axes: "model",
        },
      },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
