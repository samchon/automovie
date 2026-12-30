import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelOutlinePoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeShovel } from "../../models/props/tool/AutoMovieArchetypeShovel";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { extrudedPart } from "../device-parts/extrudedPart";
import type { LongImplementDrawDimension } from "./LongImplementDrawDimension";
import { SHOVEL_COLORS } from "./SHOVEL_COLORS";
import { declareGroundTool } from "./declareGroundTool";
import { drawLongImplement } from "./drawLongImplement";

/**
 * A shovel standing on its blade's edge, the blade dished toward `+Z` with a
 * tread behind its top. An open yoke on the shaft's end carries the cross bar of
 * the D grip, which is held from above.
 */
export function createShovelArchetype(
  { colors: chosen, ...params }: AutoMovieArchetypeShovel.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeShovel.Affordance,
  LongImplementDrawDimension
> {
  const colors = { ...SHOVEL_COLORS, ...chosen };
  const length = quantity<LongImplementDrawDimension>("length");
  const width = quantity<LongImplementDrawDimension>("width");
  const crossbar = quantity<LongImplementDrawDimension>("crossbar");
  const shaftDiameter = quantity<LongImplementDrawDimension>("shaftDiameter");
  const bladeHeight = quantity<LongImplementDrawDimension>("bladeHeight");
  const gripHeight = quantity<LongImplementDrawDimension>("gripHeight");
  const sheet = quantity<LongImplementDrawDimension>("sheet");
  const dish = quantity<LongImplementDrawDimension>("dish");
  const step = quantity<LongImplementDrawDimension>("step");
  const tread = sum<LongImplementDrawDimension>(step, dish);
  const barDiameter = quantity<LongImplementDrawDimension>("barDiameter");
  const radius = scaled<LongImplementDrawDimension>(0.5, barDiameter);
  const bar = difference<LongImplementDrawDimension>(length, radius);
  const yoke = difference<LongImplementDrawDimension>(gripHeight, barDiameter);
  const fork = quantity<LongImplementDrawDimension>("forkHeight");
  /** One side of the yoke from the shaft out and up to the bar and back in. */
  const arm = (side: 1 | -1): readonly Point[] => {
    const outside = scaled<LongImplementDrawDimension>(scaled<LongImplementDrawDimension>(0.5, side), crossbar);
    const inside = difference<LongImplementDrawDimension>(
      outside,
      scaled(side, quantity("armThickness")),
    );
    return [
      { x: scaled(scaled<LongImplementDrawDimension>(0.5, side), shaftDiameter), y: 0 },
      { x: outside, y: fork },
      { x: outside, y: yoke },
      { x: inside, y: yoke },
      { x: inside, y: fork },
    ];
  };
  const tool = declareGroundTool(
    { part: "head", align: { z: "min" } },
    bladeHeight,
    difference(length, gripHeight),
    MATERIAL_DENSITIES.ash,
    colors.shaft,
  );
  return {
    type: "model",
    id: params.id ?? "longTool",
    location: params.location,
    name: "shovel",
    draw: drawLongImplement("shovel", params, seed),
    parts: [
      {
        // A curved sheet, its outline's `+Y` toward the model's `-Z` and its wall
        // on the hollow side.
        id: "head",
        shape: {
          type: "extrusion",
          outer: [1, 0.75, 0.5, 0.25, 0, -0.25, -0.5, -0.75, -1].map(
            (side): Point => ({
              x: scaled(scaled<LongImplementDrawDimension>(0.5, side), width),
              y: scaled(scaled<LongImplementDrawDimension>(-side, side), dish),
            }),
          ),
          wall: { thickness: sheet, open: true },
          depth: bladeHeight,
        },
        color: colors.blade,
        density: MATERIAL_DENSITIES.steel,
      },
      {
        // The blade's top, folded over for a foot.
        id: "tread",
        shape: { type: "box", width, height: scaled(2, sheet), depth: tread },
        color: colors.blade,
        density: MATERIAL_DENSITIES.steel,
      },
      tool.part,
      {
        id: "grip",
        shape: {
          type: "strut",
          radius,
          from: { part: null, offset: { x: scaled(-0.5, crossbar), y: bar } },
          to: { part: null, offset: { x: scaled(0.5, crossbar), y: bar } },
        },
        color: colors.grip,
        density: MATERIAL_DENSITIES.ash,
      },
      {
        ...extrudedPart<LongImplementDrawDimension>(
          "yoke",
          [...arm(1), ...[...arm(-1)].reverse()],
          quantity("armDepth"),
          colors.grip,
        ),
        density: MATERIAL_DENSITIES.ash,
      },
    ],
    // The tread is folded over the blade's top edge.
    fits: [{ parts: ["head", "tread"], depth: sheet }],
    connections: [
      {
        parent: { part: null, turn: { x: -90 } },
        child: { part: "head", align: { z: "min" } },
      },
      {
        parent: { part: null, offset: { y: bladeHeight, z: scaled(-1, step) } },
        child: { part: "tread", align: { y: "max", z: "min" } },
      },
      {
        parent: { part: "shaft", align: { y: "max" } },
        child: { part: "yoke" },
      },
    ],
    sites: touching([
      tool.face,
      { id: "supportGrip", ...tool.hold },
      {
        id: "step",
        at: { part: "tread", align: { y: "max" } },
        width,
        depth: tread,
      },
      {
        id: "grip",
        symmetry: "round",
        at: {
          part: "grip",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        aperture: barDiameter,
        length: crossbar,
      },
    ]),
    physics: { mass: quantity("mass"), material: "composite", acoustic: "wood" },
  };
}

type Point = IAutoMovieModelDeclaration.IBind<
  IAutoMovieModelOutlinePoint,
  LongImplementDrawDimension
>;
