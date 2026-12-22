import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeHandFan } from "../../models/props/equipment/AutoMovieArchetypeHandFan";
import { wornAdd } from "../worn-shared/wornAdd";
import { wornScale } from "../worn-shared/wornScale";
import { wornSize } from "../worn-shared/wornSize";
import { HAND_FAN_LIMITS } from "./HAND_FAN_LIMITS";
import { HAND_FAN_UNITS } from "./HAND_FAN_UNITS";

/** A round blade above a round handle. */
export function createPaddleFan(
  params: AutoMovieArchetypeHandFan.IPaddleParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHandFan.Affordance,
  AutoMovieArchetypeHandFan.Dimension
> {
  const { kind: _kind, location, id, ...fixed } = params;
  const handleLength = wornSize("handleLength");
  const handleDiameter = wornSize("handleDiameter");
  const bladeRadius = wornSize("bladeRadius");
  const thickness = wornSize("thickness");
  const center = wornAdd(handleLength, bladeRadius);
  return {
    type: "model",
    location,
    id: id ?? "handFan",
    name: "paddle fan",
    draw: {
      family: "handFan",
      units: HAND_FAN_UNITS,
      seed,
      fixed,
      choices: { kind: { value: "paddle", options: HAND_FAN_LIMITS } },
    },
    parts: [
      {
        id: "handle",
        shape: {
          type: "strut",
          radius: wornScale(0.5, handleDiameter),
          from: { part: null },
          to: { part: null, offset: { y: handleLength } },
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
    stands: true,
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "handle",
          align: { y: "center" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
        aperture: handleDiameter,
        length: handleLength,
      },
      {
        id: "tip",
        kind: "socket",
        at: {
          part: null,
          offset: { y: wornAdd(center, bladeRadius) },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
      {
        id: "face",
        kind: "surface",
        direction: "normal",
        at: {
          part: null,
          offset: { y: center, z: wornScale(0.5, thickness) },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: wornScale(2, bladeRadius),
        depth: wornScale(2, bladeRadius),
      },
    ],
    physics: { mass: wornSize("mass"), material: "wood" },
  };
}
