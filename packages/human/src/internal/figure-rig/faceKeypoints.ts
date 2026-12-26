import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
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
  { solids, joints, face }: Pick<IHumanFigure, "solids" | "joints" | "face">,
): ReadonlyMap<number, IAutoMovieVector3> {
  const { origin } = figurePart(solids, "head").carrier;
  const shoulder = (side: "left" | "right"): IAutoMovieVector3 => figurePart(
    solids,
    `${side}UpperArm`,
  ).carrier.origin;
  const neck: IAutoMovieVector3 = V.subtract(
    origin,
    V.scale(V.add(shoulder("left"), shoulder("right")), 0.5),
  );
  const measured = eyeCentres(joints);

  const across: IAutoMovieVector3 = V.subtract(
    ...(measured ?? [shoulder("left"), shoulder("right")] as const),
  );
  const up: IAutoMovieVector3 = V.normalize(neck);
  const side: IAutoMovieVector3 = V.normalize(
    V.subtract(across, V.scale(up, V.dot(across, up))),
  );
  const forward: IAutoMovieVector3 = V.cross(side, up);
  const spacing: number = measured
    ? V.length(across)
    : V.length(neck) * KEYPOINT_FACE.spacing;
  const offset = (
    place: { readonly side: number; readonly up: number; readonly forward: number },
  ): IAutoMovieVector3 =>
    V.scale(
      V.add(
        V.scale(side, place.side),
        V.add(V.scale(up, place.up), V.scale(forward, place.forward)),
      ),
      spacing,
    );

  const assumed: IAutoMovieVector3 = offset({ side: 0, ...KEYPOINT_FACE.eyes });
  const half: IAutoMovieVector3 = V.scale(side, spacing / 2);
  const [left, right] = measured
    ? [V.subtract(measured[0], origin), V.subtract(measured[1], origin)] as const
    : [V.add(assumed, half), V.subtract(assumed, half)] as const;
  const middle: IAutoMovieVector3 = V.scale(V.add(left, right), 0.5);
  const { nose, ear } = KEYPOINT_FACE;
  // The nose lies on the midline of the measured head. The midpoint of
  // asymmetric eyes can lie to one side of it.
  const marks: readonly IAutoMovieVector3[] = face
    ? [face.nose, { ...face.ear, x: 2 * face.nose.x - face.ear.x }, face.ear]
    : [offset(nose), offset({ ...ear, side: -ear.side }), offset(ear)];
  const [tip, rightEar, leftEar] = marks.map((mark) => V.add(middle, mark)) as
    [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3];
  return new Map([
    [0, tip],
    [14, right],
    [15, left],
    [16, rightEar],
    [17, leftEar],
  ]);
}
