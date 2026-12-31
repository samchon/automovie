import { AutoMovieGeometryTextDigest } from "@automovie/geometry";

/** Identify a projection by the full rig and the omitted links in follower order. */
export function withoutFollowers(digest: string, omitted: readonly string[]): string {
  return `${digest}/without/${AutoMovieGeometryTextDigest.sha256(JSON.stringify(omitted))}`;
}
