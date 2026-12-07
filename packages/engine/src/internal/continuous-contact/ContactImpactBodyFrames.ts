import type { IAutoMovieResolveContactEvents } from "@automovie/interface";

/**
 * The bodies composed at one lockstep grid second, by place: a body's frame
 * at that second, or undefined at any other second or for a body that
 * composes none.
 */
export type ContactImpactBodyFrames = (
  place: number,
  t: number,
) => IAutoMovieResolveContactEvents.IBodyFrame | undefined;
