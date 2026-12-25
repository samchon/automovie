import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeStageWeaponProp } from "../../models/props/equipment/AutoMovieArchetypeStageWeaponProp";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";

type Dimension = AutoMovieArchetypeStageWeaponProp.Dimension;
type Laws = Readonly<
  Partial<Record<Dimension, IAutoMovieModelDeclaration.IArithmetic<Dimension>>>
>;

const height = quantity<Dimension>("height");

/**
 * How the sizes of what stands beside a head follow the prop's height where the
 * author measures none; every share is an estimate.
 */
export const STAGE_SHAFT_PART_LAWS: Readonly<
  Record<"axe" | "sideBlade", Laws>
> = {
  axe: {
    headDepth: scaled(0.024, height),
    axeReach: scaled(0.2, height),
    axeLength: scaled(0.19, height),
    axeHeight: scaled(0.83, height),
    hookReach: scaled(0.08, height),
  },
  sideBlade: {
    sideReach: scaled(0.102, height),
    sideLength: scaled(0.165, height),
  },
};
