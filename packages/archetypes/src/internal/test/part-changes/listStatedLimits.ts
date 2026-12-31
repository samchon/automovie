import { AutoMovieGeometryModel } from "@automovie/geometry";
import type { IAutoMovieModelDraw, IAutoMoviePartUse } from "@automovie/interface";

/** The ranges and limits that each draw of a part states, by the uses that lead to the draw. */
export function listStatedLimits(
  use: Pick<IAutoMoviePartUse, "part" | "draw">,
  at: string = "thing",
  expand = AutoMovieGeometryModel.createPartGroupReader(),
): Readonly<Record<string, unknown>> {
  const out: Record<string, unknown> = {};
  const { draw, part } = use;
  if (draw !== undefined) {
    const { bands, limits, constraints }: IAutoMovieModelDraw = draw;
    const options = Object.entries(draw.choices ?? {}).flatMap(([axis, choice]) =>
      Object.entries(choice.options).map(([option, row]) => [`${axis}=${option}`, row] as const),
    );
    const stated: Record<string, unknown> = {
      ...(bands !== undefined ? { bands } : {}),
      ...(limits !== undefined ? { limits } : {}),
      ...(constraints !== undefined ? { constraints } : {}),
      ...(options.length ? { options: Object.fromEntries(options) } : {}),
    };
    if (Object.keys(stated).length) out[at] = stated;
  }
  // readPartProducts already records the compiler's findings, including rejected groups.
  if (part.type === "assembly")
    for (const [key, child] of Object.entries(expand(part).uses))
      Object.assign(out, listStatedLimits(child, `${at}/${key}`, expand));
  return out;
}
