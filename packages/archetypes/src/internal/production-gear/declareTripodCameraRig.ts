import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeProductionGear } from "../../models/props/instrument/AutoMovieArchetypeProductionGear";
import { boxPart } from "../device-parts/boxPart";
import { placeAt } from "../device-parts/placeAt";
import { roundPart } from "../device-parts/roundPart";
import { add, mul, sub } from "../hobby-geometry/hobbyGeometry";

type Dimension = AutoMovieArchetypeProductionGear.Dimension;

/** Head and ring travel, degrees; authored, not measured. */
const PAN = 180;
const TILT_DOWN = 45;
const TILT_UP = 60;
const FOCUS = 135;

/**
 * An operator's camera on a fluid head over a tripod, lens toward `+Z`, the pan
 * handle reaching back toward the operator at `-Z`.
 */
export function declareTripodCameraRig(
  params: AutoMovieArchetypeProductionGear.IParams,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeProductionGear.Affordance,
  Dimension
> {
  const headHeight = { dimension: "headHeight" } as const;
  const spread = { dimension: "spread" } as const;
  const legDiameter = { dimension: "legDiameter" } as const;
  const columnDiameter = { dimension: "columnDiameter" } as const;
  const cameraWidth = { dimension: "cameraWidth" } as const;
  const cameraHeight = { dimension: "cameraHeight" } as const;
  const cameraDepth = { dimension: "cameraDepth" } as const;
  const lensDiameter = { dimension: "lensDiameter" } as const;
  const lensLength = { dimension: "lensLength" } as const;
  const handleLength = { dimension: "handleLength" } as const;
  const mass = { dimension: "mass" } as const;
  const plateY = add(headHeight, columnDiameter);
  const cameraMiddle = add(plateY, mul(0.5, cameraHeight));
  const frontZ = mul(0.5, cameraDepth);
  const backZ = mul(-0.5, cameraDepth);
  const handleY = sub(plateY, mul(2, columnDiameter));
  const handleZ = sub(backZ, handleLength);
  const handleSide = mul(0.5, cameraWidth);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "tripodCameraRig",
    name: "tripod camera rig",
    draw,
    stands: true,
    parts: [
      {
        id: "leg",
        shape: {
          type: "strut",
          radius: mul(0.5, legDiameter),
          from: { part: null, offset: { y: headHeight } },
          to: { part: null, offset: { y: mul(0.5, legDiameter) }, reach: { z: mul(0.5, spread) } },
          round: true,
        },
        color: "#2b2b2e",
      },
      roundPart("headBase", mul(0.7, columnDiameter), mul(0.6, columnDiameter), "#3a3d42"),
      boxPart("tiltPlate", cameraWidth, mul(0.4, columnDiameter), cameraDepth, "#1c1c1f"),
      boxPart("camera", cameraWidth, cameraHeight, cameraDepth, "#202226"),
      roundPart("lens", mul(0.45, lensDiameter), lensLength, "#111114"),
      roundPart("ring", mul(0.5, lensDiameter), mul(0.3, lensLength), "#4a4d53", mul(0.45, lensDiameter)),
      boxPart("viewfinder", mul(0.3, cameraWidth), mul(0.3, cameraHeight), mul(0.3, cameraDepth), "#17171a"),
      {
        id: "handleRod",
        shape: {
          type: "strut",
          radius: mul(0.25, columnDiameter),
          from: { part: null, offset: { x: handleSide, y: plateY, z: backZ } },
          to: { part: null, offset: { x: handleSide, y: handleY, z: handleZ } },
          round: true,
        },
        color: "#55595f",
      },
      {
        id: "handleSleeve",
        shape: { type: "sphere", radius: mul(0.6, columnDiameter) },
        color: "#151517",
      },
    ],
    repeats: [
      { parts: ["leg"], at: { part: null, turn: { y: 180 } }, course: { type: "circle" }, count: 3 },
    ],
    connections: [
      placeAt("headBase", { y: headHeight }, { y: "min" }),
      placeAt("tiltPlate", { y: plateY }, { y: "max" }),
      placeAt("camera", { y: plateY }, { y: "min" }),
      placeAt("lens", { y: cameraMiddle, z: frontZ }, undefined, { x: 90 }),
      placeAt("ring", { y: cameraMiddle, z: add(frontZ, mul(0.35, lensLength)) }, undefined, { x: 90 }),
      placeAt("viewfinder", { x: mul(-0.35, cameraWidth), y: add(plateY, cameraHeight), z: backZ }, { y: "min" }),
      placeAt("handleSleeve", { x: handleSide, y: handleY, z: handleZ }),
    ],
    joints: [
      {
        id: "pan",
        kind: "hinge",
        at: {
          part: "headBase",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        travel: PAN,
        reverse: PAN,
        carries: ["headBase"],
        rides: null,
      },
      {
        id: "tilt",
        kind: "hinge",
        at: {
          part: "tiltPlate",
          axes: "model",
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: TILT_DOWN,
        reverse: TILT_UP,
        carries: ["tiltPlate", "camera", "lens", "ring", "viewfinder", "handleRod", "handleSleeve"],
        rides: "pan",
      },
      {
        id: "focusRing",
        kind: "knob",
        at: {
          part: "ring",
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        travel: FOCUS,
        reverse: FOCUS,
        carries: ["ring"],
        rides: "tilt",
      },
    ],
    sites: [
      {
        id: "panHandle",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "handleSleeve",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "power",
        aperture: mul(1.2, columnDiameter),
        length: mul(1.2, columnDiameter),
      },
      {
        id: "viewfinder",
        kind: "surface",
        direction: "normal",
        at: {
          part: "viewfinder",
          align: { z: "min" },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: mul(0.3, cameraWidth),
        depth: mul(0.3, cameraHeight),
      },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
