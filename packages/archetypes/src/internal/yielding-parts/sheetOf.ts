import type { IAutoMovieModelYieldSheet } from "@automovie/interface";

import type { ITextilePanel } from "./ITextilePanel";

/**
 * The limp sheet of a part from its measured cloth, or nothing for a rigid part.
 *
 * It asks for a simulation, so it is only for a picture that a joint or a table cannot
 * show. No cloth is ever filled in.
 *
 * @param cloth What the author measured of the cloth; absent, the part is rigid.
 * @param along The axis of the part's own frame that the warp runs along.
 * @param held Ids of the sites where the part is fast to the rigid rest.
 * @param on Ids of the parts that lie on the sheet and the open share of a net, if any.
 */
export function sheetOf(
  cloth: ITextilePanel.Sheet | undefined,
  along: IAutoMovieModelYieldSheet["along"],
  held: readonly string[],
  on?: Pick<IAutoMovieModelYieldSheet, "carries" | "open">,
): { readonly yields?: IAutoMovieModelYieldSheet } {
  if (cloth === undefined) return {};
  const { fabric, source } = cloth;
  return { yields: { type: "sheet", fabric, along, held, ...on, source } };
}
