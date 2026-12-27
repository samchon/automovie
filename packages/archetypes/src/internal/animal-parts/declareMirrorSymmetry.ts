import type { IAutoMovieRigSymmetry } from "@automovie/interface";

/**
 * Declare an explicit sagittal-plane (`X = 0`) mirror symmetry over paired left/right names.
 */
export function declareMirrorSymmetry(
  pairs: readonly (readonly [left: string, right: string])[],
  invertedJoints: readonly string[] = [],
): IAutoMovieRigSymmetry {
  return {
    id: "mirror",
    map: {
      type: "mirror",
      point: { x: 0, y: 0, z: 0 },
      normal: { x: 1, y: 0, z: 0 },
    },
    parts: pairs.flatMap(([left, right]) => [
      { from: left, to: right },
      { from: right, to: left },
    ]),
    values: invertedJoints.map((of: string) => ({
      coordinate: { of },
      factor: -1,
      offset: 0,
    })),
  };
}
