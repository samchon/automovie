import type { IAutoMovieResolvedStaging } from "@automovie/interface";

import type { IPoseHolder } from "./IPoseHolder";

/**
 * The link that a relation gives to a held body, `null` for the world, or `undefined`
 * when the relation holds that body on nothing that carries a rigid frame. The frame of the body
 * itself may be one that a rule makes.
 */
export function findPoseHolder(
  staging: IAutoMovieResolvedStaging,
  body: number,
  relation: number,
): IPoseHolder | null | undefined {
  if (relation === -1) return null;
  for (const frame of staging.statements[relation]?.frames.slice(0, 2) ?? [])
    if (frame.type === "fixed" && frame.body !== body)
      return frame.body === -1 ? null : { body: frame.body, link: frame.link };
  return undefined;
}
