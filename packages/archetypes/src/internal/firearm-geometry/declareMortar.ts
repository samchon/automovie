import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeCannon } from "../../models/weapons/AutoMovieArchetypeCannon";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { CANNON_PIECES_SIZES } from "../stage-mechanisms/CANNON_PIECES_SIZES";
import { declareBoredTube } from "./declareBoredTube";

type Dimension = AutoMovieArchetypeCannon.Dimension;
type Quantity =
  | number
  | IAutoMovieModelDeclaration.IQuantity<Dimension>
  | IAutoMovieModelDeclaration.IArithmetic<Dimension>;

const dim = quantity<Dimension>;

/** A mortar on its bed, its tube fixed at its angle about its middle. */
export function declareMortar(
  location: IAutoMovieCompilerLocation | undefined,
  id: string | undefined,
  draw: IAutoMovieModelDraw<Dimension>,
  colors: Readonly<Record<AutoMovieArchetypeCannon.Colored, string>>,
  own?: AutoMovieArchetypeCannon.IOwnBuild<"mortar">,
): IAutoMovieModelDeclaration<AutoMovieArchetypeCannon.Affordance, Dimension> {
  const { tube, muzzle, bottom, vent, mortar, bed, laid } = {
    ...CANNON_PIECES_SIZES,
    ...own,
  };
  const length: Quantity = dim("length");
  const outer: Quantity = scaled(scaled<Dimension>(0.5, tube), dim("bore"));
  const bedWidth: Quantity = dim("bedWidth");
  const trunnions = {
    part: "bed",
    align: { y: "max" },
    offset: { y: scaled(mortar, bedWidth) },
    turn: { x: difference<Dimension>(90, laid) },
  } as const;
  return {
    type: "model",
    location,
    id: id ?? "mortar",
    name: "mortar",
    draw,
    parts: [
      {
        id: "bed",
        color: colors.wood,
        shape: {
          type: "box",
          width: bedWidth,
          height: scaled(bed, bedWidth),
          depth: dim("bedLength"),
        },
      },
      declareBoredTube(
        "tube",
        colors.tube,
        outer,
        dim("bore"),
        scaled(bottom, dim("bore")),
        length,
        scaled(muzzle, outer),
      ),
    ],
    // Measure the seat of the laid tube along the bed's upward normal.
    fits: [{ parts: ["bed", "tube"], contact: { x: 0, y: 1, z: 0 } }],
    connections: [
      { parent: { part: null }, child: { part: "bed", align: { y: "min" } } },
      { parent: trunnions, child: { part: "tube", align: { y: "center" } } },
    ],
    sites: touching([
      {
        id: "mouth",
        at: { part: "tube", align: { y: "max" } },
        depth: difference(length, scaled(bottom, dim("bore"))),
      },
      {
        id: "vent",
        at: {
          part: "tube",
          align: { y: "min" },
          offset: { y: scaled(vent, length), z: scaled(-1, outer) },
          facing: { out: { x: 0, y: 0, z: -1 } },
        },
      },
    ]),
    physics: { mass: dim("mass"), material: "composite", acoustic: "metal" },
  };
}
