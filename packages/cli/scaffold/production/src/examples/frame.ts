import type {
  IAutoMovieFrameOffset,
  IAutoMovieFrameReference,
  IAutoMovieInstantNamed,
  IAutoMovieInstantReference,
  IAutoMovieStagingRotation,
} from "@automovie/interface";

/**
 * A place on somebody or something: a named site, and a shift in its axes.
 *
 * The `+Y` of a site points out of the surface.
 *
 * @param body Id of the person or the thing.
 * @param site Its site, joint or part. Absent, its root.
 * @param by How far beside it. Absent, on it.
 */
export function frame(
  body: string,
  site?: string,
  by?: IBeside,
): IAutoMovieFrameReference {
  const on: IAutoMovieFrameReference =
    site === undefined
      ? { type: "body", body }
      : { type: "body", body, frame: site };
  return by === undefined ? on : beside(on, by);
}

/** A shift from a frame in its own axes. */
export interface IBeside {
  /** Metres along each axis, 0 when absent. */
  readonly x?: number;
  readonly y?: number;
  readonly z?: number;

  /** Degrees about `+Y` by which it is then turned, 0 when absent. */
  readonly turn?: number;
}

/** A frame beside another one. */
export function beside(
  from: IAutoMovieFrameReference,
  { x = 0, y = 0, z = 0, turn = 0 }: IBeside,
): IAutoMovieFrameOffset {
  return {
    type: "offset",
    from,
    by: { position: { x, y, z }, rotation: turned("y", turn) },
  };
}

/** Axes that are turned by degrees about one of their own. */
export function turned(
  axis: "x" | "y" | "z",
  degrees: number,
): IAutoMovieStagingRotation {
  return { x: 0, y: 0, z: 0, w: 1, turns: [{ axis, degrees }] };
}

/** The same place with other axes. */
export function rotated(
  from: IAutoMovieFrameReference,
  rotation: IAutoMovieStagingRotation,
): IAutoMovieFrameOffset {
  return {
    type: "offset",
    from,
    by: { position: { x: 0, y: 0, z: 0 }, rotation },
  };
}

/**
 * The frame that lies on a site and looks into it, which a hold needs: two
 * surfaces that touch look at each other.
 */
export function facing(site: IAutoMovieFrameReference): IAutoMovieFrameOffset {
  return rotated(site, { x: 0, y: 0, z: 1, w: 0 });
}

/** Where a frame was at a moment. It stays there. */
export function stood(
  site: IAutoMovieFrameReference,
  at: IAutoMovieInstantReference,
): IAutoMovieFrameReference {
  return { type: "held", frame: site, at };
}

/**
 * A moment of an act, such as `picks/lifts`, and seconds after it, negative for
 * before it.
 */
export function moment(id: string, offset?: number): IAutoMovieInstantNamed {
  return offset === undefined
    ? { type: "instant", id }
    : { type: "instant", id, offset };
}
