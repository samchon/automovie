import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IContactMotion } from "./IContactMotion";
import type { ILevelFrame } from "./ILevelFrame";
import type { IMassPoint } from "./IMassPoint";
import type { IMassStretch } from "./IMassStretch";
import { findSlide } from "./findSlide";
import { prepareContactTransport } from "./prepareContactTransport";

const NONE: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/**
 * Tell how far the contacts of a stretch have carried what they bear since its begin.
 *
 * It is the mean of what each has moved. One that slides or runs on its own axle follows the
 * bodies, and carries nothing.
 */
export function prepareContactCarry(
  { source: { contacts }, begin, end }: Pick<IMassStretch, "source" | "begin" | "end">,
  { enter }: ILevelFrame,
): (second: number, side: AutoMovieCompilerSide) => IMassPoint {
  const holding = contacts.filter(({ slides = [], passes }) =>
    !(passes && (passes.least || passes.most)) &&
    !findSlide(slides, { begin, end }),
  );
  const moving = holding.flatMap(({ moves, at }) => {
    if (!moves) return [];
    const motion: IContactMotion = moves;
    const centre = AutoMovieGeometryVector3.mean(at.corners);
    const original = motion.transport && prepareContactTransport(motion.transport, motion.interval);
    const read = (second: number, side: AutoMovieCompilerSide): IMassPoint | null => {
      if (!original) return readShift(motion, centre, second, side);
      const pose = original(second, side);
      if (!pose) return null;
      const arm = AutoMovieGeometryQuaternion.rotateVector(pose.at.rotation, centre);
      return {
        place: AutoMovieGeometryVector3.add(arm, pose.at.position),
        rate: AutoMovieGeometryVector3.add(AutoMovieGeometryVector3.cross(pose.angular, arm), pose.linear),
      };
    };
    const first = read(begin, "right");
    return first ? [{ first, read }] : [];
  });
  if (moving.length === 0) return () => ({ place: NONE, rate: NONE });
  return (second, side) => {
    let [place, rate]: [IAutoMovieVector3, IAutoMovieVector3] = [NONE, NONE];
    for (const { first, read } of moving) {
      const now = second === begin && side === "right" ? first : read(second, side);
      if (!now) continue;
      place =
        AutoMovieGeometryVector3.addScaled(place, AutoMovieGeometryVector3.subtract(now.place, first.place), 1 / holding.length);
      rate = AutoMovieGeometryVector3.addScaled(rate, now.rate, 1 / holding.length);
    }
    return { place: enter(place), rate: enter(rate) };
  };
}

/** Where the middle of a contact is and how fast it goes, in the world. */
function readShift(
  moves: IContactMotion,
  centre: IAutoMovieVector3,
  second: number,
  side: AutoMovieCompilerSide,
): IMassPoint {
  const read: Float64Array = Float64Array.of(0, 0, 0, 0, 0, 0, 1);
  const rates: Float64Array = new Float64Array(7);
  if (moves?.place)
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(moves.place, second, side, read, rates, 0);
  if (moves?.attitude)
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(moves.attitude, second, side, read, rates, 3);
  const [x, y, z, qx, qy, qz, w] = read;
  const attitude: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.normalize({
    x: qx!,
    y: qy!,
    z: qz!,
    w: w!,
  });
  const arm: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(attitude, centre);
  // The turn is twice the vector part of the rate times the conjugate, by the squared length.
  const own: IAutoMovieVector3 = { x: qx!, y: qy!, z: qz! };
  const change: IAutoMovieVector3 = { x: rates[3]!, y: rates[4]!, z: rates[5]! };
  const turn: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(
    AutoMovieGeometryVector3.add(
      AutoMovieGeometryVector3.addScaled(AutoMovieGeometryVector3.scale(change, w!), own, -rates[6]!),
      AutoMovieGeometryVector3.cross(own, change),
    ),
    2 / (AutoMovieGeometryVector3.dot(own, own) + w! * w!),
  );
  return {
    place: AutoMovieGeometryVector3.add(arm, { x: x!, y: y!, z: z! }),
    rate: AutoMovieGeometryVector3.add(AutoMovieGeometryVector3.cross(turn, arm), {
      x: rates[0]!,
      y: rates[1]!,
      z: rates[2]!,
    }),
  };
}
