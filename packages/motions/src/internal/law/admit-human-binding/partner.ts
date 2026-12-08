import type {
  IAutoMovieMotionHumanBindPartner,
  IAutoMovieMotionHumanBindPartnerLink,
} from "@automovie/interface";

/**
 * The tagged link of a partner binding, read before the receiving bone is
 * written.
 */
export function partner(
  link: IAutoMovieMotionHumanBindPartner.ILink,
): IAutoMovieMotionHumanBindPartnerLink {
  if (link.type !== undefined) return link;
  return link.region === undefined
    ? { ...link, type: "target" }
    : { ...link, type: "region" };
}
