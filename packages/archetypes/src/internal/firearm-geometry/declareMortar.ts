import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeCannon } from "../../models/weapons/AutoMovieArchetypeCannon";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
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
  const outer: Quantity = scaled(0.5 * tube, dim("bore"));
  const bedWidth: Quantity = dim("bedWidth");
  const trunnions = {
    part: "bed",
    align: { y: "max" },
    offset: { y: scaled(mortar, bedWidth) },
    turn: { x: 90 - laid },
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
    // The breech lies in the bed as far as it reaches down from the trunnions.
    // @todo Name the bed and the tube alone once the engine offers a fit whose depth is
    // that at which a round breech, laid at the trunnions, rests in the part below it.
    fits: [
      {
        parts: ["bed", "tube"],
        depth: {
          operator: "max",
          left: 0,
          right: difference(
            sum(
              {
                operator: "*",
                left: { function: "sin", of: laid },
                right: scaled(0.5, length),
              },
              {
                operator: "*",
                left: { function: "cos", of: laid },
                right: outer,
              },
            ),
            scaled(mortar, bedWidth),
          ),
        },
      },
    ],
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
