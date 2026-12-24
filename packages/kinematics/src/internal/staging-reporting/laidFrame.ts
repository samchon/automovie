import type { IAutoMovieResolvedFrame, IAutoMovieResolvedFrameDerived } from "@automovie/interface";

/**
 * A frame where the motion before the corrections has it.
 *
 * @param id Id of the body that carries it.
 */
export function laidFrame(frame: IAutoMovieResolvedFrame, id: string): IAutoMovieResolvedFrameDerived {
  return {
    type: "derived",
    rule: { type: "base", frame: { type: "body", body: id } },
    of: [frame], bodies: new Int32Array(0), statements: new Int32Array(0), moment: -1,
  };
}
