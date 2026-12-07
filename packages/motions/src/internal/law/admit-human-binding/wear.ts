import type {
  IAutoMovieMotionPropWear,
  IAutoMovieMotionPropWearLink,
} from "@automovie/interface";

/**
 * The tagged link of a worn binding, which registered laws and older plans
 * can supply directly.
 */
export function wear(
  link: IAutoMovieMotionPropWear.ILink,
): IAutoMovieMotionPropWearLink {
  if (link.type !== undefined) return link;
  return link.bone === undefined
    ? { ...link, type: "target" }
    : { ...link, type: "bone" };
}
