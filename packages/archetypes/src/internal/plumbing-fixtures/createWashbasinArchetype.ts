import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeSanitary } from "../../models/architecture/interior/AutoMovieArchetypeSanitary";
import type { AutoMovieArchetypeWashbasin } from "../../models/architecture/interior/AutoMovieArchetypeWashbasin";
import { SANITARY_CONSTRUCTION_CHINA as CHINA } from "./SANITARY_CONSTRUCTION_CHINA";
import { SANITARY_CONSTRUCTION_CHROME as CHROME } from "./SANITARY_CONSTRUCTION_CHROME";
import { drawSanitary } from "./drawSanitary";

/**
 * The mixer lever's turn to either side of the middle, degrees.
 *
 * @reference GROHE Eurosmart basin mixer 23993003, technical guide, p. 1,
 *   https://digitalassets.reecegroup.com.au/m/17e34382c958ae5c/original/Technical-Guide-GROHE-Eurosmart-New-Basin-Mixer-Chrome-Plated-5-Star.pdf:
 *   the 50 degrees drawn on each side in plan.
 */
const TURN: number = 50;

/** The mixer lever's authored lift from closed to full flow, degrees. */
const LIFT: number = 39;

/** A wall-backed washbasin with a rim, tap lever and spout contact. */
export function createWashbasinArchetype(
  params: AutoMovieArchetypeWashbasin.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeWashbasin.Affordance,
  AutoMovieArchetypeSanitary.Dimension
> {
  const rim = { dimension: "rim" } as const;
  const width = { dimension: "width" } as const;
  const depth = { dimension: "depth" } as const;
  const basinDepth = { dimension: "basinDepth" } as const;
  const bowlWidth = { dimension: "bowlWidth" } as const;
  const bowlDepth = { dimension: "bowlDepth" } as const;
  const tapHeight = { dimension: "tapHeight" } as const;
  const tapReach = { dimension: "tapReach" } as const;
  const tapOutlet = { dimension: "tapOutlet" } as const;
  const mass = { dimension: "mass" } as const;
  type D = AutoMovieArchetypeSanitary.Dimension;
  type Value = IAutoMovieModelDeclaration.IBind<number, D>;
  const { floorThickness, tapDiameter, spoutDiameter, leverWidth, leverHeight, leverDepth } = params;
  const half = (right: Value): Value => ({ operator: "*", left: 0.5, right });
  const deck = half(half({ operator: "-", left: depth, right: bowlDepth }));
  const mouth: Value = { operator: "+", left: deck, right: tapReach };
  const spoutAxis: Value = { operator: "+", left: tapOutlet, right: spoutDiameter / 2 };
  const mixer = (y: Value, z: Value): IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, D> => ({
    part: "basin",
    align: { y: "max", z: "min" },
    offset: { y, z },
  });
  // The wall hanger leaves the floor clear. Only the bottom closes the bowl.
  const rectangle = (w: Value, d: Value) => [
    { x: { operator: "*", left: -0.5, right: w }, z: { operator: "*", left: -0.5, right: d } },
    { x: half(w), z: { operator: "*", left: -0.5, right: d } },
    { x: half(w), z: half(d) },
    { x: { operator: "*", left: -0.5, right: w }, z: half(d) },
  ] as const;
  const section = (w: Value, d: Value) =>
    [0, basinDepth].map((y) => rectangle(w, d).map((point) => ({ ...point, y })));
  return {
    type: "model",
    id: params.id ?? "washbasin",
    location: params.location,
    name: "washbasin",
    draw: drawSanitary("washbasin", params, seed),
    parts: [
      {
        id: "basin",
        shape: {
          type: "loft", closed: true,
          outer: section(width, depth),
          inner: section(bowlWidth, bowlDepth),
        },
        color: CHINA,
      },
      {
        id: "floor",
        shape: { type: "box", width, height: floorThickness, depth },
        color: CHINA,
      },
      {
        id: "tap-body",
        shape: {
          type: "strut",
          radius: tapDiameter / 2,
          from: mixer(0, deck),
          to: mixer(tapHeight, deck),
        },
        color: CHROME,
      },
      {
        id: "tap-spout",
        shape: {
          type: "strut",
          radius: spoutDiameter / 2,
          from: mixer(spoutAxis, { operator: "+", left: deck, right: tapDiameter / 2 }),
          to: mixer(spoutAxis, mouth),
        },
        color: CHROME,
      },
      {
        id: "tap-lever",
        shape: { type: "box", width: leverWidth, height: leverHeight, depth: leverDepth },
        color: "#b9bcc0",
      },
    ],
    connections: [
      {
        parent: { part: "basin", align: { y: "min" } },
        child: { part: "floor", align: { y: "max" } },
      },
      {
        parent: { part: null, offset: { y: rim } },
        child: { part: "basin", align: { y: "max", z: "min" } },
      },
      {
        parent: mixer(tapHeight, deck),
        child: { part: "tap-lever", align: { y: "min" } },
      },
    ],
    joints: [
      {
        id: "tap",
        kind: "knob",
        at: mixer(tapHeight, deck),
        carries: [],
        grip: "precision",
        travel: TURN,
        reverse: TURN,
      },
      {
        id: "lift",
        kind: "hinge",
        at: {
          ...mixer(tapHeight, deck),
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
          ...mixer(tapOutlet, mouth),
          facing: { out: { x: 0, y: -1, z: 0 } },
        },
      },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
