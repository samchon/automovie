import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { requireStockArchetype } from "../seeded-parameters/requireStockArchetype";
import { AutoMovieArchetypeToothbrush } from "../../props/AutoMovieArchetypeToothbrush";
import type { IGroomingPropDrawParams } from "./IGroomingPropDrawParams";
import { addHeadGroomingPropDraw } from "./addHeadGroomingPropDraw";
import { prepareGroomingPropDraw } from "./prepareGroomingPropDraw";

/** Build a toothbrush with its butt at Z zero and bristles toward `+Z`. */
export function createToothbrushArchetype(
  params: Pick<
    IGroomingPropDrawParams,
    "id" | "length" | "width" | "mass"
  > = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeToothbrush.Affordance,
  AutoMovieArchetypeToothbrush.Dimension
> {
  const admitted = prepareGroomingPropDraw<AutoMovieArchetypeToothbrush.Affordance>(
    "toothbrush",
    params,
    seed,
  );
  if (!admitted.success) return { ...admitted, value: null };
  const { builder, d } = requireStockArchetype(admitted);
  const length: number = d.length!;
  const width: number = d.width!;

  addHeadGroomingPropDraw(
    builder,
    { length, width, head: 0.028, across: width },
    { handle: "#3f8fc4", head: "#eef2f5" },
  );
  return { success: true, value: builder.build(d.mass!) };
}
