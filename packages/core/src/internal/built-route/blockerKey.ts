import type { IAutoMovieBuiltRoute } from "@automovie/interface";

/**
 * A blocker's sort and identity key: type, then the id it names, then space.
 */
export function blockerKey(blocker: IAutoMovieBuiltRoute.IBlocker): string {
  switch (blocker.type) {
    case "narrow-connector":
    case "low-connector":
    case "closed-connector":
    case "one-way-connector":
      return `${blocker.type}\u0000${blocker.connector}`;
    case "landing-off-floor":
    case "cramped-landing":
    case "unavailable-landing":
    case "low-landing":
      return `${blocker.type}\u0000${blocker.connector}\u0000${blocker.space}`;
    case "floor-split":
      return `${blocker.type}\u0000${blocker.space}`;
    case "opening-without-connector":
      return `${blocker.type}\u0000${blocker.opening}`;
  }
}
