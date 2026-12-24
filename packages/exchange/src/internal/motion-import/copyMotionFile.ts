import { AutoMovieGeometrySha256DigestPattern } from "@automovie/geometry";
import type {
  IAutoMovieExternalMotionSource,
  IAutoMovieMotionImport,
} from "@automovie/interface";

/**
 * Copy the identity of a motion file with the conversion that wrote it, and tell what
 * keeps the original or the conversion from being found again.
 *
 * The record moves nothing, so it is kept as it was stated.
 *
 * @param path Place of the file in the request.
 */
export function copyMotionFile(
  file: IAutoMovieExternalMotionSource,
  path: string,
  findings: IAutoMovieMotionImport.IFinding[],
): IAutoMovieExternalMotionSource {
  const tell = (holds: boolean, field: string, reason: string): void => {
    if (!holds) findings.push({ path: `${path}.${field}`, reason });
  };
  const identify = (
    { path: name, digest, byteLength }: IAutoMovieExternalMotionSource.IConversion["original"],
    field: string,
  ): void => {
    tell(
      name.trim().length > 0,
      `${field}path`,
      "The path is blank, so the file cannot be found.",
    );
    tell(
      AutoMovieGeometrySha256DigestPattern.test(digest),
      `${field}digest`,
      `${JSON.stringify(digest)} is no lowercase SHA-256 digest.`,
    );
    tell(
      byteLength % 1 === 0 && byteLength > 0,
      `${field}byteLength`,
      `${byteLength} is no number of bytes.`,
    );
  };
  identify(file, "");
  const { conversion } = file;
  if (conversion === undefined)
    return { path: file.path, digest: file.digest, byteLength: file.byteLength };
  const { original, converter, stack, interval, metersPerUnit }: IAutoMovieExternalMotionSource.IConversion = conversion;
  identify(original, "conversion.original.");
  tell(
    converter.name.trim().length > 0,
    "conversion.converter.name",
    "The converter has no name, so the conversion cannot be repeated.",
  );
  tell(
    converter.version.trim().length > 0,
    "conversion.converter.version",
    "The converter has no version, so the conversion cannot be repeated.",
  );
  tell(
    stack.trim().length > 0,
    "conversion.stack",
    "The converted take of the original has no name.",
  );
  tell(
    interval.start < interval.end,
    "conversion.interval",
    `The seconds ${interval.start} to ${interval.end} do not rise.`,
  );
  tell(
    metersPerUnit > 0,
    "conversion.metersPerUnit",
    `${metersPerUnit} m is no length unit.`,
  );
  return {
    path: file.path,
    digest: file.digest,
    byteLength: file.byteLength,
    conversion: structuredClone(conversion),
  };
}
