import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameDerived,
} from "@automovie/interface";

/**
 * A frame where the motion before the corrections has it.
 *
 * No body has an empty id, so no frame that an author states says the same.
 */
export function laidFrame(
  frame: IAutoMovieResolvedFrame,
): IAutoMovieResolvedFrameDerived {
  return {
    type: "derived",
    rule: { type: "base", frame: { type: "body", body: "" } },
    of: [frame],
    bodies: new Int32Array(0),
    statements: new Int32Array(0),
    moment: -1,
  };
}
