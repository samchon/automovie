import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeHandFan } from "../../models/props/equipment/AutoMovieArchetypeHandFan";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { HAND_FAN_LIMITS } from "./HAND_FAN_LIMITS";
import { HAND_FAN_UNITS } from "./HAND_FAN_UNITS";

/** Share of the blade's radius that the handle's spine runs up into it. */
const SPINE = 0.7;

/** A round blade held by the spine of the handle below it. */
export function createPaddleFan(
  params: AutoMovieArchetypeHandFan.IPaddleParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHandFan.Affordance,
  AutoMovieArchetypeHandFan.Dimension
> {
  const handleLength = quantity("handleLength");
  const handleDiameter = quantity("handleDiameter");
  const bladeRadius = quantity("bladeRadius");
  const thickness = quantity("thickness");
  const center = sum(handleLength, bladeRadius);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "handFan",
    name: "paddle fan",
    draw: {
      family: "handFan",
      units: HAND_FAN_UNITS,
      seed,
      fixed: params,
      choices: { kind: { value: "paddle", options: HAND_FAN_LIMITS } },
    },
    parts: [
      {
        id: "handle",
        shape: {
          type: "strut",
          radius: scaled(0.5, handleDiameter),
          from: { part: null },
          to: { part: null, offset: { y: handleLength } },
        },
        color: "#6b4a2f",
        surface: "wood",
      },
      {
        id: "spine",
        shape: {
          type: "strut",
          section: {
            width: scaled(0.5, handleDiameter),
            depth: scaled(3, thickness),
          },
          from: { part: null, offset: { y: handleLength } },
          to: {
            part: null,
            offset: { y: sum(handleLength, scaled(SPINE, bladeRadius)) },
          },
        },
        color: "#6b4a2f",
        surface: "wood",
      },
      {
        id: "blade",
        shape: { type: "cylinder", radius: bladeRadius, height: thickness },
        color: "#c9b48a",
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { y: center }, turn: { x: 90 } },
        child: { part: "blade" },
      },
    ],
    sites: touching([
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "handle",
          axes: "model",
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
        aperture: handleDiameter,
        length: handleLength,
      },
      {
        id: "tip",
        kind: "handle",
        symmetry: "half",
        at: {
          part: null,
          offset: { y: sum(center, bladeRadius) },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "precision",
        aperture: thickness,
        length: handleDiameter,
      },
      {
        id: "face",
        kind: "surface",
        direction: "normal",
        at: {
          part: null,
          offset: { y: center, z: scaled(0.5, thickness) },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: scaled(2, bladeRadius),
        depth: scaled(2, bladeRadius),
      },
    ]),
    physics: { mass: quantity("mass"), material: "wood" },
  };
}
