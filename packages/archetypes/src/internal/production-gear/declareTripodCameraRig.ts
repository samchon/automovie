import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeProductionGear } from "../../models/props/instrument/AutoMovieArchetypeProductionGear";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { bevelledBlock } from "../device-parts/bevelledBlock";
import { placeAt } from "../device-parts/placeAt";
import { rodPart } from "../device-parts/rodPart";
import { roundPart } from "../device-parts/roundPart";

type Dimension = AutoMovieArchetypeProductionGear.Dimension;

/** Turns a round part's own `+Y` to the model's `+Z`. */
const FORWARD = { x: 90 } as const;

/**
 * An operator's camera on a fluid head over a tripod, lens toward `+Z`, the pan
 * handle reaching back and down toward the operator at `-Z`. The tilt drum
 * stands on a neck above the pan base, so the plate tips clear of both.
 */
export function declareTripodCameraRig(
  params: AutoMovieArchetypeProductionGear.IParams,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeProductionGear.Affordance,
  Dimension
> {
  const headHeight = quantity<Dimension>("headHeight");
  const legDiameter = quantity<Dimension>("legDiameter");
  const column = quantity<Dimension>("columnDiameter");
  const cameraWidth = quantity<Dimension>("cameraWidth");
  const cameraHeight = quantity<Dimension>("cameraHeight");
  const cameraDepth = quantity<Dimension>("cameraDepth");
  const lensDiameter = quantity<Dimension>("lensDiameter");
  const lensLength = quantity<Dimension>("lensLength");
  const handleLength = quantity<Dimension>("handleLength");
  const focusTravel = quantity<Dimension>("focusTravel");
  const panTravel = quantity<Dimension>("panTravel");

  /** A height above the tripod's head, in column diameters. */
  const above = (share: number) => sum(headHeight, scaled(share, column));
  const plateTop = above(2);
  const lensY = sum(plateTop, scaled(0.5, cameraHeight));
  const frontZ = scaled(0.5, cameraDepth);
  const alongLens = (share: number) => sum(frontZ, scaled(share, lensLength));
  /** A point of the handle, by its share of the way from plate to end. */
  const alongHandle = (share: number) => ({
    x: difference(scaled(0.5, cameraWidth), scaled(0.25, column)),
    y: above(1.85 - 2 * share),
    z: scaled(-1, sum(frontZ, scaled(share, handleLength))),
  });
  const back = {
    out: { x: 0, y: 0, z: -1 },
    along: { x: 1, y: 0, z: 0 },
  } as const;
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
          radius: scaled(0.5, legDiameter),
          from: { part: null, offset: { y: headHeight } },
          to: {
            part: null,
            offset: { y: scaled(0.5, legDiameter) },
            reach: { z: scaled(0.5, quantity<Dimension>("spread")) },
          },
          round: true,
        },
        color: "#2b2b2e",
      },
      roundPart("headBase", scaled(0.7, column), scaled(0.6, column), "#3a3d42"),
      bevelledBlock(
        "neck",
        {
          x: scaled(0.7, column),
          y: scaled(0.7, column),
          z: scaled(0.7, column),
        },
        scaled(0.05, column),
        "#3a3d42",
      ),
      roundPart("tiltDrum", scaled(0.5, column), scaled(1.2, column), "#55595f"),
      bevelledBlock(
        "tiltPlate",
        { x: cameraWidth, y: scaled(0.3, column), z: cameraDepth },
        scaled(0.05, column),
        "#1c1c1f",
      ),
      bevelledBlock(
        "camera",
        { x: cameraWidth, y: cameraHeight, z: cameraDepth },
        scaled(0.06, cameraHeight),
        "#202226",
      ),
      roundPart(
        "lens",
        scaled(0.42, lensDiameter),
        scaled(0.8, lensLength),
        "#111114",
      ),
      roundPart(
        "lensGlass",
        scaled(0.38, lensDiameter),
        scaled(0.02, lensLength),
        "#26364f",
      ),
      roundPart(
        "lensHood",
        scaled(0.5, lensDiameter),
        scaled(0.2, lensLength),
        "#111114",
        scaled(0.42, lensDiameter),
      ),
      roundPart(
        "ring",
        scaled(0.48, lensDiameter),
        scaled(0.25, lensLength),
        "#4a4d53",
        scaled(0.43, lensDiameter),
      ),
      bevelledBlock(
        "focusTab",
        {
          x: scaled(0.1, lensDiameter),
          y: scaled(0.1, lensDiameter),
          z: scaled(0.15, lensLength),
        },
        scaled(0.02, lensDiameter),
        "#8a8f96",
      ),
      bevelledBlock(
        "viewfinder",
        {
          x: scaled(0.3, cameraWidth),
          y: scaled(0.3, cameraHeight),
          z: scaled(0.4, cameraDepth),
        },
        scaled(0.03, cameraHeight),
        "#17171a",
      ),
      rodPart(
        "handleRod",
        scaled(0.15, column),
        alongHandle(-0.05),
        alongHandle(1),
        "#8a8f96",
        false,
      ),
      {
        id: "handleSleeve",
        shape: {
          type: "strut",
          radius: scaled(0.28, column),
          from: { part: "handleRod", align: { y: { share: 0.64 } } },
          to: { part: "handleRod", align: { y: "max" } },
          round: true,
        },
        color: "#151517",
      },
    ],
    repeats: [
      {
        parts: ["leg"],
        at: { part: null },
        course: { type: "circle" },
        count: 3,
      },
    ],
    connections: [
      placeAt("headBase", { y: headHeight }),
      placeAt("neck", { y: above(0.55) }, { y: "min" }),
      placeAt("tiltDrum", { y: above(1.2) }, { y: "center" }, { z: 90 }),
      placeAt("tiltPlate", { y: plateTop }, { y: "max" }),
      placeAt("camera", { y: plateTop }, { y: "min" }),
      placeAt("lens", { y: lensY, z: frontZ }, undefined, FORWARD),
      placeAt("lensGlass", { y: lensY, z: alongLens(0.8) }, undefined, FORWARD),
      placeAt("lensHood", { y: lensY, z: alongLens(0.8) }, undefined, FORWARD),
      placeAt("ring", { y: lensY, z: alongLens(0.35) }, undefined, FORWARD),
      placeAt("focusTab", {
        y: sum(lensY, scaled(0.52, lensDiameter)),
        z: alongLens(0.475),
      }),
      placeAt(
        "viewfinder",
        {
          x: scaled(-0.35, cameraWidth),
          y: sum(plateTop, cameraHeight),
          z: scaled(-0.4, cameraDepth),
        },
        { y: "min" },
      ),
    ],
    joints: [
      {
        id: "pan",
        kind: "hinge",
        at: {
          part: "headBase",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        travel: panTravel,
        reverse: panTravel,
        carries: ["headBase", "neck"],
        rides: null,
      },
      {
        id: "tilt",
        kind: "hinge",
        at: {
          part: "tiltDrum",
          align: { y: "center" },
          axes: "model",
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: quantity<Dimension>("tiltDown"),
        reverse: quantity<Dimension>("tiltUp"),
        carries: [
          "tiltDrum",
          "tiltPlate",
          "camera",
          "lens",
          "lensGlass",
          "lensHood",
          "viewfinder",
          "handleRod",
          "handleSleeve",
        ],
        rides: "pan",
      },
      {
        id: "focusRing",
        kind: "knob",
        at: {
          part: "ring",
          align: { y: "center" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        travel: focusTravel,
        reverse: focusTravel,
        carries: ["ring", "focusTab"],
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
          align: { y: "center" },
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: "y" },
        },
        rides: "tilt",
        grip: "power",
        aperture: scaled(0.56, column),
        length: scaled(0.3, handleLength),
      },
      {
        id: "focusGrip",
        kind: "handle",
        // The tab on the ring's top leaves the hand one turn: from below.
        symmetry: "none",
        at: {
          part: "ring",
          align: { y: "center" },
          axes: "model",
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        rides: "focusRing",
        grip: "precision",
        aperture: scaled(0.96, lensDiameter),
        length: scaled(0.25, lensLength),
      },
      {
        id: "viewfinder",
        kind: "surface",
        direction: "normal",
        at: { part: "viewfinder", align: { z: "min" }, facing: back },
        rides: "tilt",
        width: scaled(0.3, cameraWidth),
        depth: scaled(0.3, cameraHeight),
      },
    ],
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "metal",
    },
  };
}
