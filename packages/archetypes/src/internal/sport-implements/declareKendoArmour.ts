import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeKendoArmour } from "../../models/sport/equipment/AutoMovieArchetypeKendoArmour";
import { quantity } from "../authored-measures/quantity";
import type { IKendoPiece } from "./IKendoPiece";
import { declareKendoDo } from "./declareKendoDo";
import { declareKendoKote } from "./declareKendoKote";
import { declareKendoMen } from "./declareKendoMen";
import { declareKendoTare } from "./declareKendoTare";

type Dimension = AutoMovieArchetypeKendoArmour.Dimension;

const PIECES: Readonly<
  Record<
    AutoMovieArchetypeKendoArmour.Kind,
    (params: AutoMovieArchetypeKendoArmour.IParams) => IKendoPiece
  >
> = {
  men: declareKendoMen,
  do: declareKendoDo,
  kote: declareKendoKote,
  tare: declareKendoTare,
};

/** A piece of kendo armour, each kind in the frame of the region that wears it. */
export function declareKendoArmour(
  draw: IAutoMovieModelDraw<Dimension>,
  params: AutoMovieArchetypeKendoArmour.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeKendoArmour.Affordance,
  Dimension
> {
  const { kind } = params;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "kendoArmour",
    name: `kendo ${kind}`,
    draw,
    ...PIECES[kind](params),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "soft",
    },
  };
}
