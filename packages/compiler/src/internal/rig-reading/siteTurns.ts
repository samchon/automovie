import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieAffordance,
  IAutoMovieRigSite,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Tell how the site of a contact repeats that fits after half a turn as well, or `null` for any
 * other contact.
 *
 * What is gripped turns about its length, `+X` of the contact: it touches along a line, or states the
 * width that a grip closes on or the grip itself. Every other surface turns about its normal, `+Y` of
 * the contact. The turn of a site goes through its own origin. So `null` is also the answer where the
 * surface lies beside that line, because half a turn would then bring another surface there.
 */
export function siteTurns(
  { symmetry, surface, surfaceFrame, aperture, grip }: IAutoMovieAffordance,
): IAutoMovieRigSite.ITurns | null {
  if (symmetry !== "half") return null;
  const gripped: boolean =
    surface?.type === "line" || aperture !== undefined || grip !== undefined;
  const about: IAutoMovieVector3 = gripped
    ? { x: 1, y: 0, z: 0 }
    : { x: 0, y: 1, z: 0 };
  if (surface === undefined || surfaceFrame === undefined)
    return { about, count: 2 };
  const { position, rotation } = surfaceFrame;
  const beside: number = AutoMovieGeometryVector3.length(
    AutoMovieGeometryVector3.cross(about, position),
  );
  return beside > ROUNDING * AutoMovieGeometryVector3.length(position)
    ? null
    : {
        about: AutoMovieGeometryQuaternion.rotateVector(
          AutoMovieGeometryQuaternion.inverse(rotation),
          about,
        ),
        count: 2,
      };
}

/** The share of a length that counts as rounding. */
const ROUNDING: number = 1e-9;
