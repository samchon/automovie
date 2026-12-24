import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeProductionGear } from "../../models/props/instrument/AutoMovieArchetypeProductionGear";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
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
 * stands on a neck above the pan base, and the compiler reports a tilt that
 * brings the plate or what it carries into that base. The legs fold in and
 * shorten for the way to the set.
 */
export function declareTripodCameraRig(
  params: AutoMovieArchetypeProductionGear.IParams,
  draw: IAutoMovieModelDraw<Dimension>,
  { leg, head, handle, lens, finder }: AutoMovieArchetypeProductionGear.IBuild,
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
  const plateTop = above(head.plate);
  const lensY = sum(plateTop, scaled(0.5, cameraHeight));
  const frontZ = scaled(0.5, cameraDepth);
  const alongLens = (share: number) => sum(frontZ, scaled(share, lensLength));
  const pivotY = difference(headHeight, scaled(0.5, legDiameter));
  const pivotZ = scaled(leg.pivot, column);
  const rod = scaled(leg.rod / 2, legDiameter);
  /** A share of the way down a leg, from its pivot to the middle of its foot. */
  const down = (share: number) => ({
    part: null,
    offset: {
      y: sum(scaled(1 - share, pivotY), scaled(share, rod)),
      z: sum(
        scaled(1 - share, pivotZ),
        scaled(share / 2, quantity<Dimension>("spread")),
      ),
    },
  });
  /** A point of the handle, by its share of the way from the plate to its end. */
  const alongHandle = (share: number) => ({
    x: difference(scaled(0.5, cameraWidth), scaled(0.25, column)),
    y: above(head.plate - head.thickness / 2 - handle.fall * share),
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
    relations: [
      {
        type: "apart",
        things: ["tiltPlate", "camera", "lensHood", "handleRod", "handleSleeve"],
        from: ["headBase"],
      },
    ],
    parts: [
      {
        id: "leg",
        shape: {
          type: "strut",
          radius: scaled(0.5, legDiameter),
          from: down(0),
          to: down(leg.upper),
          round: true,
        },
        color: "#2b2b2e",
      },
      {
        id: "legRod",
        shape: {
          type: "strut",
          radius: rod,
          from: down(leg.lower),
          to: down(1),
          round: true,
        },
        color: "#8a8f96",
      },
      roundPart(
        "hub",
        sum(pivotZ, scaled(0.5, legDiameter)),
        legDiameter,
        "#3a3d42",
      ),
      roundPart(
        "headBase",
        scaled(head.base / 2, column),
        scaled(head.baseHeight, column),
        "#3a3d42",
      ),
      bevelledBlock(
        "neck",
        {
          x: scaled(head.neck, column),
          // From just inside the base up into the drum.
          y: scaled(head.drum - head.baseHeight + 0.1, column),
          z: scaled(head.neck, column),
        },
        scaled(0.05, column),
        "#3a3d42",
      ),
      roundPart("tiltDrum", scaled(0.5, column), scaled(head.drum, column), "#55595f"),
      bevelledBlock(
        "tiltPlate",
        { x: cameraWidth, y: scaled(head.thickness, column), z: cameraDepth },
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
        scaled(lens.barrel / 2, lensDiameter),
        scaled(1 - lens.hood, lensLength),
        "#111114",
      ),
      roundPart(
        "lensGlass",
        scaled(lens.glass / 2, lensDiameter),
        scaled(0.02, lensLength),
        "#26364f",
      ),
      roundPart(
        "lensHood",
        scaled(0.5, lensDiameter),
        scaled(lens.hood, lensLength),
        "#111114",
        scaled(lens.barrel / 2, lensDiameter),
      ),
      roundPart(
        "ring",
        scaled(0.48, lensDiameter),
        scaled(lens.ringLength, lensLength),
        "#4a4d53",
        // It turns on the barrel with a hundredth of the lens's width to spare.
        scaled(lens.barrel / 2 + 0.01, lensDiameter),
      ),
      bevelledBlock(
        "focusTab",
        {
          x: scaled(0.1, lensDiameter),
          y: scaled(0.1, lensDiameter),
          z: scaled(0.6 * lens.ringLength, lensLength),
        },
        scaled(0.02, lensDiameter),
        "#8a8f96",
      ),
      bevelledBlock(
        "viewfinder",
        {
          x: scaled(finder.width, cameraWidth),
          y: scaled(finder.height, cameraHeight),
          z: scaled(finder.depth, cameraDepth),
        },
        scaled(0.03, cameraHeight),
        "#17171a",
      ),
      rodPart(
        "handleRod",
        scaled(handle.rod / 2, column),
        alongHandle(-0.05),
        alongHandle(1),
        "#8a8f96",
        false,
      ),
      {
        id: "handleSleeve",
        shape: {
          type: "strut",
          radius: scaled(handle.sleeve / 2, column),
          from: { part: "handleRod", align: { y: { share: handle.sleeveFrom } } },
          to: { part: "handleRod", align: { y: "max" } },
          round: true,
        },
        color: "#151517",
      },
    ],
    repeats: [
      {
        parts: ["leg", "legRod"],
        at: { part: null },
        course: { type: "circle" },
        count: 3,
        joints: [
          {
            id: "legFold",
            kind: "hinge",
            at: {
              part: null,
              offset: { y: pivotY, z: pivotZ },
              facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
            },
            // Until the leg hangs straight down from its pivot.
            travel: {
              point: { part: "leg", align: { y: "max" } },
              plane: { part: null, offset: { z: pivotZ }, turn: { x: 90 } },
            },
            carries: ["leg"],
            rides: null,
          },
          {
            id: "legSection",
            kind: "slider",
            at: {
              part: "legRod",
              facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: -1, z: 0 } },
            },
            // Until its upper end comes to the pivot.
            travel: {
              point: { part: "legRod", align: { y: "min" } },
              plane: { part: "leg", align: { y: "min" } },
            },
            carries: ["legRod"],
            rides: "legFold",
          },
        ],
      },
    ],
    connections: [
      placeAt("hub", { y: difference(headHeight, legDiameter) }),
      placeAt("headBase", { y: headHeight }),
      placeAt("neck", { y: above(head.baseHeight - 0.05) }, { y: "min" }),
      placeAt("tiltDrum", { y: above(head.drum) }, { y: "center" }, { z: 90 }),
      placeAt("tiltPlate", { y: plateTop }, { y: "max" }),
      placeAt("camera", { y: plateTop }, { y: "min" }),
      placeAt("lens", { y: lensY, z: frontZ }, undefined, FORWARD),
      placeAt("lensGlass", { y: lensY, z: alongLens(1 - lens.hood) }, undefined, FORWARD),
      placeAt("lensHood", { y: lensY, z: alongLens(1 - lens.hood) }, undefined, FORWARD),
      placeAt("ring", { y: lensY, z: alongLens(lens.ring) }, undefined, FORWARD),
      placeAt("focusTab", {
        y: sum(lensY, scaled(0.52, lensDiameter)),
        z: alongLens(lens.ring + lens.ringLength / 2),
      }),
      placeAt(
        "viewfinder",
        {
          x: scaled(-finder.aside, cameraWidth),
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
    sites: touching([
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
        aperture: scaled(handle.sleeve, column),
        length: scaled(1 - handle.sleeveFrom, handleLength),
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
        length: scaled(lens.ringLength, lensLength),
      },
      {
        id: "viewfinder",
        kind: "surface",
        direction: "normal",
        at: { part: "viewfinder", align: { z: "min" }, facing: back },
        rides: "tilt",
        width: scaled(finder.width, cameraWidth),
        depth: scaled(finder.height, cameraHeight),
      },
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "metal",
    },
  };
}
