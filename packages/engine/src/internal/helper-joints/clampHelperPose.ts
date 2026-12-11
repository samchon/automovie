import type {
  IAutoMovieAngleRange,
  IAutoMovieHelperBone,
  IAutoMovieHelperPose,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Clamp a helper's pose to the helper's constraint and slide range, axis by
 * axis.
 *
 * An angle axis the constraint closes (`null`) holds the helper at zero, and a
 * helper without a slide range does not slide; a null angle stays null, the
 * neutral zero. A scale has no range and is carried as it is.
 *
 * @param helper The declared helper, with its constraint and slide range.
 * @param pose The helper's pose.
 * @returns `pose` itself when it lies in range, else a clamped copy.
 */
export function clampHelperPose(
  helper: Pick<IAutoMovieHelperBone, "constraint" | "slide">,
  pose: IAutoMovieHelperPose,
): IAutoMovieHelperPose {
  const flexion: number | null = clampAngle(
    pose.flexion,
    helper.constraint.flexion,
  );
  const abduction: number | null = clampAngle(
    pose.abduction,
    helper.constraint.abduction,
  );
  const twist: number | null = clampAngle(pose.twist, helper.constraint.twist);
  const translation: IAutoMovieVector3 | null | undefined = clampSlide(
    pose.translation,
    helper.slide ?? null,
  );
  return flexion === pose.flexion &&
    abduction === pose.abduction &&
    twist === pose.twist &&
    translation === pose.translation
    ? pose
    : {
        bone: pose.bone,
        flexion,
        abduction,
        twist,
        ...(translation === undefined ? {} : { translation }),
        ...(pose.scale === undefined ? {} : { scale: pose.scale }),
      };
}

function clampAngle(
  angle: number | null,
  range: IAutoMovieAngleRange | null,
): number | null {
  if (angle === null) return null;
  if (range === null) return angle === 0 ? angle : 0;
  return Math.min(range.max, Math.max(range.min, angle));
}

function clampSlide(
  translation: IAutoMovieVector3 | null | undefined,
  slide: { min: IAutoMovieVector3; max: IAutoMovieVector3 } | null,
): IAutoMovieVector3 | null | undefined {
  if (translation === undefined || translation === null) return translation;
  if (slide === null)
    return translation.x === 0 && translation.y === 0 && translation.z === 0
      ? translation
      : null;
  const x: number = Math.min(slide.max.x, Math.max(slide.min.x, translation.x));
  const y: number = Math.min(slide.max.y, Math.max(slide.min.y, translation.y));
  const z: number = Math.min(slide.max.z, Math.max(slide.min.z, translation.z));
  return x === translation.x && y === translation.y && z === translation.z
    ? translation
    : { x, y, z };
}
