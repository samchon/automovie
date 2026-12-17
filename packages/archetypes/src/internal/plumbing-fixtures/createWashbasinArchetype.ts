import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeSanitary } from "../../architecture/interior/AutoMovieArchetypeSanitary";
import type { AutoMovieArchetypeWashbasin } from "../../architecture/interior/AutoMovieArchetypeWashbasin";
import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { SANITARY_CONSTRUCTION_CHINA as CHINA } from "./SANITARY_CONSTRUCTION_CHINA";
import { SANITARY_CONSTRUCTION_CHROME as CHROME } from "./SANITARY_CONSTRUCTION_CHROME";
import { TAP_SPOUT } from "./TAP_SPOUT";
import { drawSanitary } from "./drawSanitary";

/**
 * The mixer lever's turn to either side of the middle and its lift from closed
 * to full flow, degrees: GROHE Eurosmart basin mixer technical guide, 50 degrees
 * each side in plan and 39 degrees in elevation
 * (https://digitalassets.reecegroup.com.au/m/17e34382c958ae5c/original/Technical-Guide-GROHE-Eurosmart-New-Basin-Mixer-Chrome-Plated-5-Star.pdf).
 */
const TURN: number = 50;
const LIFT: number = 39;

/** A wall-backed washbasin with a rim, tap lever and spout contact. */
export function createWashbasinArchetype(
  params: AutoMovieArchetypeWashbasin.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeWashbasin.Affordance,
  AutoMovieArchetypeWashbasin.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawSanitary("washbasin", params, seed),
  );
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareWashbasin(dimensions.value, params.id),
  );
}

/**
 * The basin block on a pedestal, with a single-lever mixer in the middle of the
 * deck strip between the wall and the opening's back edge, its spout reaching
 * out over the opening.
 */
function declareWashbasin(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeSanitary.Dimension,
    object
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeWashbasin.Affordance,
  AutoMovieArchetypeSanitary.Dimension
> {
  const {
    rim,
    width,
    depth,
    basinDepth,
    bowlWidth,
    bowlDepth,
    tapHeight,
    tapReach,
    tapOutlet,
    mass,
  } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeSanitary.Dimension, number>
  >;
  const deck: number = (depth - bowlDepth) / 4;

  /** A place on the mixer, above the deck and out from its body. */
  const mixer = (y: number, out: number): IAutoMovieModelAnchor => ({
    part: "basin",
    align: { y: "max", z: "min" },
    offset: { y, z: deck + out },
  });
  return {
    id,
    name: "washbasin",
    dimensions,
    parts: [
      {
        id: "basin",
        shape: { type: "box", width, height: basinDepth, depth },
        color: CHINA,
      },
      {
        id: "pedestal",
        shape: {
          type: "strut",
          radius: width / 6,
          from: { part: null, offset: { z: depth / 2 } },
          to: { part: "basin", align: { y: "min" } },
        },
        color: CHINA,
      },
      {
        id: "tap-body",
        shape: {
          type: "strut",
          radius: 0.02,
          from: mixer(0, 0),
          to: mixer(tapHeight, 0),
        },
        color: CHROME,
      },
      {
        id: "tap-spout",
        shape: {
          type: "strut",
          radius: TAP_SPOUT / 2,
          from: mixer(tapOutlet + TAP_SPOUT / 2, 0),
          to: mixer(tapOutlet + TAP_SPOUT / 2, tapReach),
        },
        color: CHROME,
      },
      {
        id: "tap-lever",
        shape: { type: "box", width: 0.015, height: 0.012, depth: 0.09 },
        color: "#b9bcc0",
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { y: rim } },
        child: { part: "basin", align: { y: "max", z: "min" } },
      },
      {
        parent: mixer(tapHeight, 0),
        child: { part: "tap-lever", align: { y: "min" } },
      },
    ],
    joints: [
      {
        id: "tap",
        kind: "knob",
        at: mixer(tapHeight, 0),
        carries: [],
        grip: "precision",
        travel: TURN,
        reverse: TURN,
      },
      {
        id: "lift",
        kind: "hinge",
        at: {
          ...mixer(tapHeight, 0),
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        carries: ["tap-lever"],
        rides: "tap",
        travel: LIFT,
      },
    ],
    sites: [
      {
        id: "rim",
        kind: "ledge",
        at: { part: "basin", align: { y: "max", z: "max" } },
        length: width,
      },
      {
        id: "bowl",
        kind: "surface",
        at: { part: "basin", align: { y: "max" } },
        width: bowlWidth,
        depth: bowlDepth,
      },
      {
        id: "spout",
        kind: "socket",
        at: {
          ...mixer(tapOutlet, tapReach),
          facing: { out: { x: 0, y: -1, z: 0 } },
        },
      },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
