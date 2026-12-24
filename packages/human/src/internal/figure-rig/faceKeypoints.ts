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
 * eyes are the measured ones. Nose and ears follow from them by the proportions of one
 * head, and so do the eyes of a person whose eyes nobody measured.
 */
export function faceKeypoints(
  { solids, joints }: Pick<IHumanFigure, "solids" | "joints">,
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
  return new Map([
    [0, V.add(middle, offset(nose))],
    [14, right],
    [15, left],
    [16, V.add(middle, offset({ ...ear, side: -ear.side }))],
    [17, V.add(middle, offset(ear))],
  ]);
}
