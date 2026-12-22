import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeCannon } from "../../models/weapons/AutoMovieArchetypeCannon";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { CANNON_PIECES_ESTIMATES } from "../stage-mechanisms/CANNON_PIECES_ESTIMATES";
import { CANNON_PIECES_MORTAR_ELEVATION } from "../stage-mechanisms/CANNON_PIECES_MORTAR_ELEVATION";

type Dimension = AutoMovieArchetypeCannon.Dimension;
type Quantity =
  | number
  | IAutoMovieModelDeclaration.IQuantity<Dimension>
  | IAutoMovieModelDeclaration.IArithmetic<Dimension>;

const dim = quantity<Dimension>;

/** A mortar on its bed, its tube fixed at 45 degrees about its middle. */
export function declareMortar(
  location: IAutoMovieCompilerLocation,
  id: string | undefined,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<AutoMovieArchetypeCannon.Affordance, Dimension> {
  const length: Quantity = dim("length");
  const bedWidth: Quantity = dim("bedWidth");
  const trunnions = {
    part: "bed",
    align: { y: "max" },
    offset: { y: scaled(CANNON_PIECES_ESTIMATES.mortar, bedWidth) },
    turn: { x: 90 - CANNON_PIECES_MORTAR_ELEVATION },
  } as const;
  const half: Quantity = scaled(0.5, length);
  return {
    type: "model",
    location,
    id: id ?? "mortar",
    name: "mortar",
    draw,
    parts: [
      {
        id: "bed",
        color: "#6b5a3e",
        shape: {
          type: "box",
          width: bedWidth,
          height: scaled(CANNON_PIECES_ESTIMATES.bed, bedWidth),
          depth: dim("bedLength"),
        },
      },
      {
        id: "tube",
        color: "#3f4246",
        shape: {
          type: "strut",
          radius: scaled(0.5 * CANNON_PIECES_ESTIMATES.tube, dim("bore")),
          from: { ...trunnions, reach: { y: scaled(-1, half) } },
          to: { ...trunnions, reach: { y: half } },
        },
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "bed", align: { y: "min" } } },
    ],
    sites: [
      {
        id: "muzzle",
        kind: "socket",
        direction: "along",
        at: { part: "tube", align: { y: "max" } },
      },
      {
        id: "vent",
        kind: "socket",
        direction: "along",
        at: {
          part: "tube",
          align: { y: "min" },
          offset: { y: scaled(CANNON_PIECES_ESTIMATES.vent, length) },
          facing: { out: { x: 0, y: 0, z: -1 } },
        },
      },
    ],
    physics: { mass: dim("mass"), material: "composite", acoustic: "metal" },
  };
}
