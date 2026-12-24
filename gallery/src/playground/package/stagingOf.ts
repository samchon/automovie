import type {
  IAutoMovieCompilerLocation,
  IAutoMovieStaging,
  IAutoMovieStagingInstant,
} from "@automovie/interface";

/**
 * The staging of some bodies and statements as every page of the gallery compiles it.
 *
 * @param props.opens Id of its first moment.
 * @param props.closes Id and second of its end. Absent, it ends with the last moment that a
 *   statement names.
 */
export function stagingOf(
  { id, location, bodies, statements, opens, closes }: Pick<IAutoMovieStaging, "id" | "location" | "bodies" | "statements"> & {
    readonly opens: string;
    readonly closes?: { readonly id: string; readonly second: number };
  },
): IAutoMovieStaging {
  return {
    type: "staging", id, location, bodies,
    statements: [momentAt(opens, 0, location), ...(closes === undefined ? [] : [momentAt(closes.id, closes.second, location)]), ...statements],
    // A held place may be wrong by 5 mm, and a moment by a twentieth part of a frame at 50 per second.
    tolerance: { distance: 0.005, angle: 1, time: 0.001 },
    gravity: { x: 0, y: -9.81, z: 0 },
    // Surfaces that nothing joins sink into each other by less than 2 mm.
    clearance: { margin: 0, tolerance: 0.002 },
    ...(closes === undefined ? {} : { end: { type: "instant", id: closes.id } }),
  };
}

function momentAt(id: string, second: number, location: IAutoMovieCompilerLocation): IAutoMovieStagingInstant {
  return { type: "instant", id, location, at: { type: "second", second } };
}
