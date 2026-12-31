import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanFigure } from "./IHumanFigure";
import { KEYPOINT_FACE } from "./KEYPOINT_FACE";
import { eyeCentres } from "./eyeCentres";
import { figurePart } from "./figurePart";

/**
 * Nose, eyes and ears in the frame of the head, by the number of their body keypoint.
 *
 * They are fixed to the skull, so a neck that bends does not move them on the face. The
 * eyes are the measured ones, and nose and ears stand from them by the measures of the
 * head. What is not known of a person has the proportions of one other head.
 */
export function faceKeypoints(
  { solids, joints, face }: {
    solids: Parameters<typeof figurePart>[0];
    joints: Parameters<typeof eyeCentres>[0];
    face: IHumanFigure["face"];
  },
): ReadonlyMap<number, IAutoMovieVector3> {
  const { origin } = figurePart(solids, "head").carrier;
  const shoulders = [
    figurePart(solids, "leftUpperArm").carrier.origin,
    figurePart(solids, "rightUpperArm").carrier.origin,
  ] as const;
  const neck = AutoMovieGeometryVector3.subtract(origin, AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.add(...shoulders), 0.5));
  const measured = eyeCentres(joints);

  const across = AutoMovieGeometryVector3.subtract(...(measured ?? shoulders));
  const up: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(neck);
  const side: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(
    AutoMovieGeometryVector3.subtract(across, AutoMovieGeometryVector3.scale(up, AutoMovieGeometryVector3.dot(across, up))),
  );
  const forward: IAutoMovieVector3 = AutoMovieGeometryVector3.cross(side, up);
  const spacing: number = measured
    ? AutoMovieGeometryVector3.length(across)
    : AutoMovieGeometryVector3.length(neck) * KEYPOINT_FACE.spacing;
  const offset = (
    place: { readonly side: number; readonly up: number; readonly forward: number },
  ): IAutoMovieVector3 =>
    AutoMovieGeometryVector3.scale(
      AutoMovieGeometryVector3.add(
        AutoMovieGeometryVector3.scale(side, place.side),
        AutoMovieGeometryVector3.add(AutoMovieGeometryVector3.scale(up, place.up), AutoMovieGeometryVector3.scale(forward, place.forward)),
      ),
      spacing,
    );

  const [left, right] = measured
    ? [AutoMovieGeometryVector3.subtract(measured[0], origin), AutoMovieGeometryVector3.subtract(measured[1], origin)] as const
    : assumedEyes();
  function assumedEyes() {
    const assumed = offset({ side: 0, ...KEYPOINT_FACE.eyes });
    const half = AutoMovieGeometryVector3.scale(side, spacing / 2);
    return [AutoMovieGeometryVector3.add(assumed, half), AutoMovieGeometryVector3.subtract(assumed, half)] as const;
  }
  const middle: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.add(left, right), 0.5);
  const { nose, ear } = KEYPOINT_FACE;
  // The nose lies on the midline of the measured head. The midpoint of
  // asymmetric eyes can lie to one side of it.
  const marks: readonly IAutoMovieVector3[] = face
    ? [face.nose, { ...face.ear, x: 2 * face.nose.x - face.ear.x }, face.ear]
    : [offset(nose), offset({ ...ear, side: -ear.side }), offset(ear)];
  const [tip, rightEar, leftEar] = marks.map((mark) => AutoMovieGeometryVector3.add(middle, mark)) as
    [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3];
  return new Map([
    [0, tip],
    [14, right],
    [15, left],
    [16, rightEar],
    [17, leftEar],
  ]);
}
