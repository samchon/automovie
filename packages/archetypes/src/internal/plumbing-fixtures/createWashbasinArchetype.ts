import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeSanitary } from "../../models/architecture/interior/AutoMovieArchetypeSanitary";
import type { AutoMovieArchetypeWashbasin } from "../../models/architecture/interior/AutoMovieArchetypeWashbasin";
import { quantity } from "../authored-measures/quantity";
import { touching } from "../contact-surfaces/touching";
import { BASIN_MIXER } from "./BASIN_MIXER";
import { SANITARY_COLORS } from "./SANITARY_COLORS";
import { basinSection } from "./basinSection";
import { declareBasinMixer } from "./declareBasinMixer";
import { drawSanitary } from "./drawSanitary";

/** A wall-backed washbasin with a rim, tap lever and spout contact. */
export function createWashbasinArchetype(
  params: AutoMovieArchetypeWashbasin.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeWashbasin.Affordance,
  Dimension
> {
  const { stream, ...measures } = params;
  const colors = { ...SANITARY_COLORS, ...params.colors };
  const width = quantity<Dimension>("width");
  const depth = quantity<Dimension>("depth");
  const basinDepth = quantity<Dimension>("basinDepth");
  const bowlWidth = quantity<Dimension>("bowlWidth");
  const bowlDepth = quantity<Dimension>("bowlDepth");
  const mixer = declareBasinMixer("basin", colors, stream);
  return {
    type: "model",
    id: params.id ?? "washbasin",
    location: params.location,
    name: "washbasin",
    draw: drawSanitary(
      "washbasin",
      { ...BASIN_MIXER, ...measures },
      seed,
    ),
    relations: [
      { type: "above", things: ["floor"] },
      { type: "apart", things: ["tap-spout"], from: ["tap-lever"] },
    ],
    parts: [
      {
        // The wall carries it. Only its own bottom closes the bowl.
        id: "basin",
        shape: {
          type: "loft",
          closed: true,
          outer: basinSection(width, basinDepth, depth),
          inner: basinSection(bowlWidth, basinDepth, bowlDepth),
        },
        color: colors.body,
      },
      {
        id: "floor",
        shape: {
          type: "box",
          width,
          height: quantity<Dimension>("floorThickness"),
          depth,
        },
        color: colors.body,
      },
      ...mixer.parts,
    ],
    connections: [
      {
        parent: { part: "basin", align: { y: "min" } },
        child: { part: "floor", align: { y: "max" } },
      },
      {
        parent: { part: null, offset: { y: quantity<Dimension>("rim") } },
        child: { part: "basin", align: { y: "max", z: "min" } },
      },
      ...mixer.connections,
    ],
    ...mixer.pours,
    joints: mixer.joints,
    sites: touching([
      {
        id: "edge",
        at: { part: "basin", align: { y: "max", z: "max" } },
        length: width,
      },
      {
        id: "bowl",
        at: { part: "basin", align: { y: "max" } },
        width: bowlWidth,
        depth: bowlDepth,
      },
      ...mixer.sites,
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "stone",
    },
  };
}
type Dimension = AutoMovieArchetypeSanitary.Dimension;
