import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";

import type { IHumanEyeConstructionParams } from "../../head/eye-construction/IHumanEyeConstructionParams";
import { readHumanEyeChamberLandmarks } from "../../head/eye-construction/readHumanEyeChamberLandmarks";
import { computeHumanEyeChamberShift } from "./computeHumanEyeChamberShift";

/**
 * Seat the eye by its two chamber landmarks and the external ear by tragion,
 * the ear frame origin. Each offset travels with its own mesh and landmarks.
 * Return the original map when no placed origin changes.
 */
export function placeHumanHeadAttachments(
  frames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>,
  params: IHumanEyeConstructionParams,
  skinPoint: (point: AutoMovieVector3Tuple) => AutoMovieVector3Tuple,
): {
  readonly frames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>;
  readonly eyeShift: AutoMovieVector3Tuple;
  readonly earShift: AutoMovieVector3Tuple;
} {
  const [apex, lens]: readonly [AutoMovieVector3Tuple, AutoMovieVector3Tuple] =
    readHumanEyeChamberLandmarks({ frames }, params);
  // Landmark resolution has admitted both frames, including the head axes.
  const eyeShift: AutoMovieVector3Tuple = computeHumanEyeChamberShift(
    apex,
    lens,
    skinPoint,
    frames.get("head")!.axes[0],
  );
  const ear: IAutoMovieHumanSegmentFrame | undefined = frames.get("ear");
  if (ear === undefined)
    throw new Error("ear attachment requires a tragion frame");
  const tragion: AutoMovieVector3Tuple = skinPoint(ear.origin);
  const earShift: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(
    tragion,
    ear.origin,
  );
  if (!earShift.every(Number.isFinite))
    throw new Error("ear attachment requires a finite tragion displacement");
  const movedEye: boolean =
    eyeShift[0] !== 0 || eyeShift[1] !== 0 || eyeShift[2] !== 0;
  const movedEar: boolean =
    earShift[0] !== 0 || earShift[1] !== 0 || earShift[2] !== 0;
  if (!movedEye && !movedEar) return { frames, eyeShift, earShift };
  const shifted: Map<string, IAutoMovieHumanSegmentFrame> = new Map(frames);
  if (movedEye) {
    const eye: IAutoMovieHumanSegmentFrame = frames.get("eye")!;
    shifted.set("eye", {
      ...eye,
      origin: AutoMovieGeometrySolidVector.add(eye.origin, eyeShift),
    });
  }
  if (movedEar) shifted.set("ear", { ...ear, origin: tragion });
  return { frames: shifted, eyeShift, earShift };
}
