import type { IAutoMovieResolvedFrame, IAutoMovieResolvedStaging } from "@automovie/interface";

/**
 * The link in whose axes a relation states the root of a body.
 *
 * It is the link of the relation's other frame. A body of -1 is the world. `null` says
 * that this frame is rigid in no link, so no root can be stated in it.
 */
export function holderLink(
  staging: IAutoMovieResolvedStaging,
  body: number,
  relation: number,
): { readonly body: number; readonly link: number } | null {
  const other: IAutoMovieResolvedFrame | undefined = staging.statements[relation]!.frames
    .slice(0, 2)
    .find((frame) => frame.type !== "fixed" || frame.body !== body);
  return other?.type === "fixed" ? { body: other.body, link: other.link } : null;
}
