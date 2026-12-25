import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeKitchenSink } from "../../models/architecture/interior/AutoMovieArchetypeKitchenSink";
import type { AutoMovieArchetypeSanitary } from "../../models/architecture/interior/AutoMovieArchetypeSanitary";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { BASIN_MIXER } from "./BASIN_MIXER";
import { SANITARY_COLORS } from "./SANITARY_COLORS";
import { basinSection } from "./basinSection";
import { declareBasinMixer } from "./declareBasinMixer";
import { drawSanitary } from "./drawSanitary";

type Dimension = AutoMovieArchetypeSanitary.Dimension;

/** A worktop on a cabinet with a bowl hung in it and a mixer behind the bowl. */
export function createKitchenSinkArchetype(
  params: AutoMovieArchetypeKitchenSink.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeKitchenSink.Affordance,
  Dimension
> {
  const { stream, ...measures } = params;
  const colors = { ...SANITARY_COLORS, ...params.colors };
  const width = quantity<Dimension>("width");
  const depth = quantity<Dimension>("depth");
  const basinDepth = quantity<Dimension>("basinDepth");
  const bowlWidth = quantity<Dimension>("bowlWidth");
  const bowlDepth = quantity<Dimension>("bowlDepth");
  const sheet = quantity<Dimension>("floorThickness");
  const worktop = quantity<Dimension>("worktop");
  const panel = quantity<Dimension>("panel");
  /** The bowl with its sheet, which fills the worktop's opening. */
  const outerWidth = sum(bowlWidth, scaled(2, sheet));
  const outerDepth = sum(bowlDepth, scaled(2, sheet));
  const cabinetHeight = difference(quantity<Dimension>("rim"), worktop);
  const cabinetDepth = difference(depth, quantity<Dimension>("knee"));
  const mixer = declareBasinMixer("worktop", colors, stream);
  return {
    type: "model",
    id: params.id ?? "sink",
    location: params.location,
    name: "kitchen sink",
    draw: drawSanitary("kitchenSink", { ...BASIN_MIXER, ...measures }, seed),
    relations: [
      { type: "above", things: ["floor"] },
      { type: "apart", things: ["basin", "floor"], from: ["cabinet"] },
      { type: "apart", things: ["tap-spout"], from: ["tap-lever"] },
    ],
    parts: [
      {
        id: "worktop",
        shape: {
          type: "loft",
          closed: true,
          outer: basinSection(width, worktop, depth),
          inner: basinSection(outerWidth, worktop, outerDepth),
        },
        color: colors.worktop,
      },
      {
        // Only its own bottom closes the bowl.
        id: "basin",
        shape: {
          type: "loft",
          closed: true,
          outer: basinSection(outerWidth, basinDepth, outerDepth),
          inner: basinSection(bowlWidth, basinDepth, bowlDepth),
        },
        color: colors.bowl,
      },
      {
        id: "floor",
        shape: { type: "box", width: outerWidth, height: sheet, depth: outerDepth },
        color: colors.bowl,
      },
      {
        // Four upright panels, open under the worktop for the bowl.
        id: "cabinet",
        shape: {
          type: "loft",
          closed: true,
          outer: basinSection(width, cabinetHeight, cabinetDepth),
          inner: basinSection(
            difference(width, scaled(2, panel)),
            cabinetHeight,
            difference(cabinetDepth, scaled(2, panel)),
          ),
        },
        color: colors.cabinet,
      },
      ...mixer.parts,
    ],
    connections: [
      {
        // Its back is against the wall, as a counter's is.
        parent: { part: null, offset: { y: quantity<Dimension>("rim") } },
        child: { part: "worktop", align: { y: "max" } },
      },
      {
        parent: { part: "worktop", align: { y: "max" } },
        child: { part: "basin", align: { y: "max" } },
      },
      {
        parent: { part: "basin", align: { y: "min" } },
        child: { part: "floor", align: { y: "max" } },
      },
      {
        parent: { part: "worktop", align: { y: "min", z: "min" } },
        child: { part: "cabinet", align: { y: "max", z: "min" } },
      },
      ...mixer.connections,
    ],
    ...mixer.pours,
    joints: mixer.joints,
    sites: touching([
      {
        id: "edge",
        at: { part: "worktop", align: { y: "max", z: "max" } },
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
      acoustic: "metal",
    },
  };
}
