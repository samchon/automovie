import {
  AutoMovieGeometryCubicPieceOperations as Cubic,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieQuaternion,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import type { ILevelFrame } from "./ILevelFrame";
import type { IMassPoint } from "./IMassPoint";
import type { IMassStretch } from "./IMassStretch";

const NONE: Vector = { x: 0, y: 0, z: 0 };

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
  const middle: number = (begin + end) / 2;
  const holding = contacts.filter(({ slides = [], passes }) =>
    !(passes && (passes.least || passes.most)) &&
    !slides.some(({ interval: { start, end } }) => start <= middle && middle <= end),
  );
  const moving = holding.filter(({ moves }) => moves);
  if (moving.length === 0) return () => ({ place: NONE, rate: NONE });
  const from: readonly Vector[] = moving.map(
    (contact) => readShift(contact, begin, "right").place,
  );
  return (second, side) => {
    let [place, rate]: [Vector, Vector] = [NONE, NONE];
    for (const [index, contact] of moving.entries()) {
      const now: IMassPoint = readShift(contact, second, side);
      place =
        V.addScaled(place, V.subtract(now.place, from[index]!), 1 / holding.length);
      rate = V.addScaled(rate, now.rate, 1 / holding.length);
    }
    return { place: enter(place), rate: enter(rate) };
  };
}

/** Where the middle of a contact is and how fast it goes, in the world. */
function readShift(
  { at: { corners }, moves }: AutoMovieKinematicsMassMovement.IContact,
  second: number,
  side: AutoMovieCompilerSide,
): IMassPoint {
  const read: Float64Array = Float64Array.of(0, 0, 0, 0, 0, 0, 1);
  const rates: Float64Array = new Float64Array(7);
  if (moves?.place)
    Cubic.readStagedCurve(moves.place, second, side, read, rates, 0);
  if (moves?.attitude)
    Cubic.readStagedCurve(moves.attitude, second, side, read, rates, 3);
  const [x, y, z, qx, qy, qz, w] = read;
  const attitude: IAutoMovieQuaternion = Q.normalize({
    x: qx!,
    y: qy!,
    z: qz!,
    w: w!,
  });
  const arm: Vector = Q.rotateVector(attitude, V.mean(corners));
  // The turn is twice the vector part of the rate times the conjugate, by the squared length.
  const own: Vector = { x: qx!, y: qy!, z: qz! };
  const change: Vector = { x: rates[3]!, y: rates[4]!, z: rates[5]! };
  const turn: Vector = V.scale(
    V.add(
      V.addScaled(V.scale(change, w!), own, -rates[6]!),
      V.cross(own, change),
    ),
    2 / (V.dot(own, own) + w! * w!),
  );
  return {
    place: V.add(arm, { x: x!, y: y!, z: z! }),
    rate: V.add(V.cross(turn, arm), {
      x: rates[0]!,
      y: rates[1]!,
      z: rates[2]!,
    }),
  };
}
