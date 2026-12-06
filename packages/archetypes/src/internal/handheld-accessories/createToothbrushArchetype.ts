import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import type { IGroomingPropDrawParams } from "./IGroomingPropDrawParams";
import { addHeadGroomingPropDraw } from "./addHeadGroomingPropDraw";
import { prepareGroomingPropDraw } from "./prepareGroomingPropDraw";

import { AutoMovieArchetypeToothbrush } from "../../props/AutoMovieArchetypeToothbrush";

/** Build a toothbrush with its butt at Z zero and bristles toward `+Z`. */
export function createToothbrushArchetype(
  params: Pick<
    IGroomingPropDrawParams,
    "id" | "length" | "width" | "mass"
  > = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeToothbrush.Affordance,
  AutoMovieArchetypeToothbrush.Dimension
> {
  const {
    builder,
    d,
  }: ReturnType<
    typeof prepareGroomingPropDraw<AutoMovieArchetypeToothbrush.Affordance>
  > = prepareGroomingPropDraw<AutoMovieArchetypeToothbrush.Affordance>(
    "toothbrush",
    params,
    seed,
  );
  const length: number = d.length!;
  const width: number = d.width!;

  addHeadGroomingPropDraw(
    builder,
    { length, width, head: 0.028, across: width },
    { handle: "#3f8fc4", head: "#eef2f5" },
  );
  return builder.build(d.mass!);
}
