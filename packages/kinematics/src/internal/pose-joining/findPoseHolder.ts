import type { IAutoMovieResolvedStaging } from "@automovie/interface";

import type { IPoseHolder } from "./IPoseHolder";

/**
 * The link that a relation gives to a held body, `null` for the world, or `undefined`
 * when the relation holds that body on nothing that carries a rigid frame.
 */
export function findPoseHolder(
  staging: IAutoMovieResolvedStaging,
  body: number,
  relation: number,
): IPoseHolder | null | undefined {
  if (relation === -1) return null;
  const [a, b] = staging.statements[relation]?.frames ?? [];
  if (!a || !b) return undefined;
  const other = a.type !== "derived" && a.body === body ? b : a;
  if (other.type !== "fixed" || other.body === body) return undefined;
  return other.body === -1 ? null : { body: other.body, link: other.link };
}
