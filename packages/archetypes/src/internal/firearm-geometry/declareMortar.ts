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
import { CANNON_PIECES_MORTAR_ELEVATION } from "../stage-mechanisms/CANNON_PIECES_MORTAR_ELEVATION";
import { CANNON_PIECES_SIZES } from "../stage-mechanisms/CANNON_PIECES_SIZES";
import { declareBoredTube } from "./declareBoredTube";

type Dimension = AutoMovieArchetypeCannon.Dimension;
type Quantity =
  | number
  | IAutoMovieModelDeclaration.IQuantity<Dimension>
  | IAutoMovieModelDeclaration.IArithmetic<Dimension>;

const dim = quantity<Dimension>;

/** A mortar on its bed, its tube fixed at 45 degrees about its middle. */
export function declareMortar(
  location: IAutoMovieCompilerLocation | undefined,
  id: string | undefined,
  draw: IAutoMovieModelDraw<Dimension>,
  own?: Partial<AutoMovieArchetypeCannon.IMortarBuild>,
): IAutoMovieModelDeclaration<AutoMovieArchetypeCannon.Affordance, Dimension> {
  const { tube, bottom, vent, mortar, bed, tubeColor, woodColor } = {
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
    turn: { x: 90 - CANNON_PIECES_MORTAR_ELEVATION },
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
        color: woodColor,
        shape: {
          type: "box",
          width: bedWidth,
          height: scaled(bed, bedWidth),
          depth: dim("bedLength"),
        },
      },
      declareBoredTube(
        "tube",
        tubeColor,
        outer,
        dim("bore"),
        scaled(bottom, dim("bore")),
        length,
      ),
    ],
    connections: [
      { parent: { part: null }, child: { part: "bed", align: { y: "min" } } },
      { parent: trunnions, child: { part: "tube", align: { y: "center" } } },
    ],
    sites: touching([
      {
        id: "muzzle",
        kind: "socket",
        direction: "along",
        at: { part: "tube", align: { y: "max" } },
        depth: difference(length, scaled(bottom, dim("bore"))),
      },
      {
        id: "vent",
        kind: "socket",
        direction: "along",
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
