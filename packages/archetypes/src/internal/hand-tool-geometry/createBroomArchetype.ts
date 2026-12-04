import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import * as LongImplementDraw from "./LongImplementDraw";

import { AutoMovieArchetypeBroom } from "../../props/AutoMovieArchetypeBroom";

/** Broom with a low brushing head and a two-hand shaft. */
export function createBroomArchetype(
  params: Pick<
    LongImplementDraw.IParams,
    "id" | "length" | "shaftDiameter" | "mass"
  > = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeBroom.Affordance,
  AutoMovieArchetypeBroom.Dimension
> {
  const {
    builder,
    d,
  }: ReturnType<
    typeof LongImplementDraw.prepare<AutoMovieArchetypeBroom.Affordance>
  > = LongImplementDraw.prepare<AutoMovieArchetypeBroom.Affordance>(
    "broom",
    params,
    seed,
  );
  const radius: number = d.shaftDiameter! / 2;

  LongImplementDraw.groundTool(
    builder,
    {
      width: LongImplementDraw.HEAD_WIDTH,
      height: 0.08,
      depth: 0.05,
      color: "#c9a24a",
      density: 1,
    },
    { radius, top: d.length! },
  );
  return builder.build(d.mass!);
}
