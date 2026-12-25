import type { IAutoMovieResolvedStaging } from "@automovie/interface";

/**
 * The link in whose axes a relation states the root of a body.
 *
 * It is the link of the relation's other frame. A body of -1 is the world. `null` says
 * that this frame is rigid in no link, so no root can be stated in it. The frame of the body itself
 * may be one that a rule makes.
 */
export function holderLink(
  staging: IAutoMovieResolvedStaging,
  body: number,
  relation: number,
): { readonly body: number; readonly link: number } | null {
  for (const frame of staging.statements[relation]!.frames.slice(0, 2))
    if (frame.type === "fixed" && frame.body !== body)
      return { body: frame.body, link: frame.link };
  return null;
}
