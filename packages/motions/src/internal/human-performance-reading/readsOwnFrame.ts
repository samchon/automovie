import type { IAutoMovieMotionFrameTarget } from "@automovie/interface";

import { readHumanPersonSite } from "../reference-frames/readHumanPersonSite";

/**
 * Whether a frame target reads the acting performer's own body: one of its
 * frames names no entity, which is the acting one, or names them. A surface
 * patch centred on a person target reads that subject's body, as its region's
 * site does.
 */
export function readsOwnFrame(
  target: IAutoMovieMotionFrameTarget,
  subject: string,
): boolean {
  switch (target.type) {
    case "root":
    case "link":
    case "site":
    case "segment":
      return target.entity === undefined || target.entity === subject;
    case "held":
    case "worn":
      return true;
    case "offset":
    case "ring":
      return readsOwnFrame(target.of, subject);
    case "surfacePatch":
      return (
        ("kind" in target.of
          ? target.of.kind === "person"
            ? readsOwnFrame(readHumanPersonSite(target.of), subject)
            : target.of.kind === "none" ||
              target.of.frame !== "world" ||
              target.of.normal === undefined
          : readsOwnFrame(target.of, subject)) ||
        (target.placement.type === "nearest" &&
          readsOwnFrame(target.placement.toward, subject))
      );
    case "mirror":
      return (
        readsOwnFrame(target.of, subject) ||
        readsOwnFrame(target.plane, subject)
      );
    case "turn":
      return (
        readsOwnFrame(target.of, subject) ||
        readsOwnFrame(target.from, subject) ||
        readsOwnFrame(target.to, subject)
      );
    case "between":
      return (
        readsOwnFrame(target.a, subject) || readsOwnFrame(target.b, subject)
      );
    case "aimed":
      return (
        readsOwnFrame(target.at, subject) ||
        readsOwnFrame(target.toward, subject) ||
        readsOwnFrame(target.roll, subject)
      );
    case "world":
    case "place":
    case "surface":
      return false;
  }
}
