import {
  AutoMovieGeometryCanonicalJson,
  AutoMovieGeometryPicture,
} from "@automovie/geometry";

import type { IHumanAppearanceSource } from "./IHumanAppearanceSource";

/**
 * Identify an authored appearance by the whole of its record.
 *
 * Its fields are not named here, so one that is added later counts too. The order in which
 * they were written does not.
 *
 * @param appearance The authored record.
 * @returns Lower-case hexadecimal digits.
 */
export function digestHumanAppearance(
  appearance: IHumanAppearanceSource,
): string {
  return AutoMovieGeometryPicture.digestAutoMovieBytes(
    Uint8Array.from(AutoMovieGeometryPicture.utf8Bytes(AutoMovieGeometryCanonicalJson.canonicalize(appearance))),
  ).slice("sha256:".length);
}
