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
import { PRODUCTION_COLORS } from "./PRODUCTION_COLORS";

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
  {
    leg,
    head,
    handle,
    lens,
    finder,
    edge,
  }: AutoMovieArchetypeProductionGear.IBuild,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeProductionGear.Affordance,
  Dimension
> {
  const painted = { ...PRODUCTION_COLORS, ...params.colors };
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
    x: difference(scaled(0.5, cameraWidth), scaled(handle.inset, column)),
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
    fits: [
      { parts: ["hub", "leg"], depth: scaled(0.5, legDiameter) },
      { parts: ["leg", "legRod"], depth: rod },
      { parts: ["neck", "tiltDrum"], depth: scaled(head.drumDiameter / 2, column) },
      { parts: ["ring", "focusTab"], depth: scaled(lens.tab.edge, lensDiameter) },
      {
        parts: ["tiltPlate", "handleRod"],
        depth: {
          operator: "min",
          left: scaled(handle.root, handleLength),
          right: scaled((head.thickness + handle.rod) / 2, column),
        },
      },
      { parts: ["handleRod", "handleSleeve"], depth: scaled(handle.rod / 2, column) },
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
        color: painted.tube,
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
        color: painted.steel,
      },
      roundPart(
        "hub",
        sum(pivotZ, scaled(0.5, legDiameter)),
        legDiameter,
        painted.head,
      ),
      roundPart(
        "headBase",
        scaled(head.base / 2, column),
        scaled(head.baseHeight, column),
        painted.head,
      ),
      bevelledBlock(
        "neck",
        {
          x: scaled(head.neck, column),
          // From the base's top to the middle of the drum.
          y: scaled(head.drum - head.baseHeight, column),
          z: scaled(head.neck, column),
        },
        scaled(edge.head, column),
        painted.head,
      ),
      roundPart(
        "tiltDrum",
        scaled(head.drumDiameter / 2, column),
        scaled(head.drumWidth, column),
        painted.drum,
      ),
      bevelledBlock(
        "tiltPlate",
        { x: cameraWidth, y: scaled(head.thickness, column), z: cameraDepth },
        scaled(edge.head, column),
        painted.plate,
      ),
      bevelledBlock(
        "camera",
        { x: cameraWidth, y: cameraHeight, z: cameraDepth },
        scaled(edge.camera, cameraHeight),
        painted.camera,
      ),
      roundPart(
        "lens",
        scaled(lens.barrel / 2, lensDiameter),
        scaled(1 - lens.hood, lensLength),
        painted.lens,
      ),
      roundPart(
        "lensGlass",
        scaled(lens.glass / 2, lensDiameter),
        scaled(lens.glassThickness, lensLength),
        painted.glass,
      ),
      roundPart(
        "lensHood",
        scaled(0.5, lensDiameter),
        scaled(lens.hood, lensLength),
        painted.lens,
        scaled(lens.barrel / 2, lensDiameter),
      ),
      roundPart(
        "ring",
        scaled(lens.ringWidth / 2, lensDiameter),
        scaled(lens.ringLength, lensLength),
        painted.ring,
        scaled(lens.barrel / 2 + lens.clear, lensDiameter),
      ),
      bevelledBlock(
        "focusTab",
        {
          x: scaled(lens.tab.width, lensDiameter),
          y: scaled(lens.tab.width, lensDiameter),
          z: scaled(lens.tab.length * lens.ringLength, lensLength),
        },
        scaled(lens.tab.edge, lensDiameter),
        painted.steel,
      ),
      bevelledBlock(
        "viewfinder",
        {
          x: scaled(finder.width, cameraWidth),
          y: scaled(finder.height, cameraHeight),
          z: scaled(finder.depth, cameraDepth),
        },
        scaled(edge.finder * finder.height, cameraHeight),
        painted.finder,
      ),
      rodPart(
        "handleRod",
        scaled(handle.rod / 2, column),
        alongHandle(-handle.root),
        alongHandle(1),
        painted.steel,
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
        color: painted.sleeve,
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
      placeAt("neck", { y: above(head.baseHeight) }, { y: "min" }),
      placeAt("tiltDrum", { y: above(head.drum) }, { y: "center" }, { z: 90 }),
      placeAt("tiltPlate", { y: plateTop }, { y: "max" }),
      placeAt("camera", { y: plateTop }, { y: "min" }),
      placeAt("lens", { y: lensY, z: frontZ }, undefined, FORWARD),
      placeAt("lensGlass", { y: lensY, z: alongLens(1 - lens.hood) }, undefined, FORWARD),
      placeAt("lensHood", { y: lensY, z: alongLens(1 - lens.hood) }, undefined, FORWARD),
      placeAt("ring", { y: lensY, z: alongLens(lens.ring) }, undefined, FORWARD),
      placeAt("focusTab", {
        // Its foot is let into the ring by its own bevel.
        y: sum(
          lensY,
          scaled(
            (lens.ringWidth + lens.tab.width) / 2 - lens.tab.edge,
            lensDiameter,
          ),
        ),
        z: alongLens(lens.ring + lens.ringLength / 2),
      }),
      placeAt(
        "viewfinder",
        {
          x: scaled(-finder.aside, cameraWidth),
          y: sum(plateTop, cameraHeight),
          z: scaled(-finder.behind, cameraDepth),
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
        kind: "hinge",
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
        id: "panGrip",
        symmetry: "round",
        at: {
          part: "handleSleeve",
          align: { y: "center" },
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: "y" },
        },
        rides: "tilt",
        aperture: scaled(handle.sleeve, column),
        length: scaled(1 - handle.sleeveFrom, handleLength),
      },
      {
        id: "focusGrip",
        // The tab on the ring's top leaves the hand one turn: from below.
        symmetry: "none",
        at: {
          part: "ring",
          align: { y: "center" },
          axes: "model",
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        rides: "focusRing",
        aperture: scaled(lens.ringWidth, lensDiameter),
        length: scaled(lens.ringLength, lensLength),
      },
      {
        id: "viewfinder",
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
