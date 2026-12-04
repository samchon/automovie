import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import * as GroomingPropDraw from "./GroomingPropDraw";

import { AutoMovieArchetypeToothbrush } from "../../props/AutoMovieArchetypeToothbrush";

/** Build a toothbrush with its butt at Z zero and bristles toward `+Z`. */
export function createToothbrushArchetype(
  params: Pick<
    GroomingPropDraw.IParams,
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
    typeof GroomingPropDraw.prepare<AutoMovieArchetypeToothbrush.Affordance>
  > = GroomingPropDraw.prepare<AutoMovieArchetypeToothbrush.Affordance>(
    "toothbrush",
    params,
    seed,
  );
  const length: number = d.length!;
  const width: number = d.width!;

  GroomingPropDraw.addHead(
    builder,
    { length, width, head: 0.028, across: width },
    { handle: "#3f8fc4", head: "#eef2f5" },
  );
  return builder.build(d.mass!);
}
