import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";

/**
 * Apply linear segment rest-origin offsets (in millimetres, as produced by
 * Mode-B shape basis `jointDeltas`) onto a neutral segment-frame map without
 * mutating the input map (#5154).
 *
 * When `offsets` is empty, returns `baseFrames` unchanged.
 */
export function offsetHumanSegmentFrames(
  baseFrames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>,
  offsets: ReadonlyMap<string, AutoMovieVector3Tuple>,
): ReadonlyMap<string, IAutoMovieHumanSegmentFrame> {
  if (offsets.size === 0) return baseFrames;
  const shifted: Map<string, IAutoMovieHumanSegmentFrame> = new Map(baseFrames);
  for (const [name, delta] of offsets) {
    const base: IAutoMovieHumanSegmentFrame | undefined = baseFrames.get(name);
    if (base === undefined) continue;
    shifted.set(name, {
      origin: [
        base.origin[0] + delta[0],
        base.origin[1] + delta[1],
        base.origin[2] + delta[2],
      ],
      axes: [
        [base.axes[0][0], base.axes[0][1], base.axes[0][2]],
        [base.axes[1][0], base.axes[1][1], base.axes[1][2]],
        [base.axes[2][0], base.axes[2][1], base.axes[2][2]],
      ],
    });
  }
  return shifted;
}
