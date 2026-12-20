import { AutoMovieGeometrySha256DigestPattern } from "@automovie/geometry";
import type { IAutoMovieExternalMotionSource } from "@automovie/interface";

/**
 * Copy a conversion record after checking that it names the original file, the
 * converter and the interval it converted.
 *
 * @throws At the first field that does not.
 */
export function admitMotionConversion(
  conversion: IAutoMovieExternalMotionSource.IConversion,
): IAutoMovieExternalMotionSource.IConversion {
  const {
    original,
    converter,
    stack,
    interval,
    metersPerUnit,
    losses,
  }: IAutoMovieExternalMotionSource.IConversion = conversion;
  for (const [label, text] of [
    ["original path", original.path],
    ["converter name", converter.name],
    ["converter version", converter.version],
    ["stack", stack],
  ] as const)
    if (text.trim().length === 0)
      throw new Error(`Motion conversion ${label} must be non-blank.`);
  if (AutoMovieGeometrySha256DigestPattern.test(original.digest) === false)
    throw new Error(
      `Motion conversion original digest "${original.digest}" must be a lowercase SHA-256 digest.`,
    );
  if (!Number.isSafeInteger(original.byteLength) || original.byteLength <= 0)
    throw new Error(
      `Motion conversion original byteLength ${original.byteLength} must be a positive safe integer.`,
    );
  if (
    !(
      Number.isFinite(interval.start) &&
      Number.isFinite(interval.end) &&
      interval.start < interval.end
    )
  )
    throw new Error(
      `Motion conversion interval ${interval.start} to ${interval.end} must be finite and increasing.`,
    );
  if (!(metersPerUnit > 0 && Number.isFinite(metersPerUnit)))
    throw new Error("Motion conversion metersPerUnit must be finite and positive.");
  return {
    original: {
      path: original.path,
      digest: original.digest,
      byteLength: original.byteLength,
    },
    converter: { name: converter.name, version: converter.version },
    stack,
    interval: { start: interval.start, end: interval.end },
    metersPerUnit,
    losses: [...losses],
  };
}
