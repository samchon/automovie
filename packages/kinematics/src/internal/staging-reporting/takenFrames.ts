import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRotationOperations,
  AutoMovieGeometryRotationVectorOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieQuaternion,
  IAutoMovieResolvedFrame,
  IAutoMovieStagedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { trackKnots } from "../frame-reading/trackKnots";
import type { IFramePlayer } from "../motion-measuring/IFramePlayer";
import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import { curveKnots } from "../motion-measuring/curveKnots";
import { cutFrames } from "../motion-measuring/cutFrames";
import { prepareFramePlayer } from "../motion-measuring/prepareFramePlayer";
import { curveEnd } from "../staged-motion/curveEnd";
import type { IAddedFrame } from "./IAddedFrame";
import type { ITaken } from "./ITaken";

/**
 * Find what the played motion lacks of the additions on one frame, or name what is missing.
 *
 * An addition on a frame is laid by the solves, which lead the frame to its wanted place. That
 * place holds every correction below the additions. So what the frame lacks of it along one of
 * them was taken from that one, shared by their sizes. Lengths and turns are read at the knots of
 * the motion and in the middle between them.
 *
 * @param wanted Where the additions led the frame.
 * @param parts Every addition on this frame, each in axes of its own.
 * @param during Seconds in which one of them lasts.
 */
export function takenFrames(
  context: IMeasureContext,
  { place, attitude }: Pick<AutoMovieKinematicsBaseChecking.IWanted, "place" | "attitude">,
  parts: readonly IAddedFrame[],
  during: IAutoMovieMotionInterval,
): readonly ITaken[] | string {
  const { frame } = parts[0]!;
  const curves: readonly IAutoMovieStagedCurve[] = [place, attitude].filter(
    (curve) => curve !== null,
  );
  const start: number = Math.max(
    during.start,
    ...curves.map(({ times }) => times[0]!),
  );
  const end: number = Math.min(during.end, ...curves.map(curveEnd));
  if (start > end) return [];
  const interval: IAutoMovieMotionInterval = { start, end };
  const asked: readonly IAutoMovieResolvedFrame[] = [
    frame,
    ...parts.map(({ seen }) => seen),
  ];
  const player: IFramePlayer = prepareFramePlayer(context, asked);
  const knots: readonly number[] = [
    ...parts.flatMap(({ seen }) => cutFrames(context.motion, seen, frame, interval)),
    ...trackKnots(context.tracks, asked),
    ...[...curves, ...parts.flatMap(({ move, turn }) => [move, turn])].flatMap((
      curve,
    ) => curveKnots(curve, interval)),
  ].filter((one) => one > start && one < end);
  const cuts: readonly number[] = [
    start,
    ...[...new Set(knots)].sort((a, b) => a - b),
    end,
  ];
  const seconds: readonly number[] = cuts.flatMap((one, index) => (index === 0
    ? [one]
    : [(cuts[index - 1]! + one) / 2, one]));

  const found: Record<"move" | "turn", { taken: number; size: number }>[] = parts.map(
    () => ({
      move: { taken: 0, size: 0 },
      turn: { taken: 0, size: 0 },
    }),
  );
  for (const second of seconds) {
    const side: AutoMovieCompilerSide = second === start ? "right" : "left";
    const placed = player.place(asked, second, side);
    if ("type" in placed) return placed.missing;
    const [now, ...axes] = placed.map(({ at }) => at);
    const lacks: Record<"move" | "turn", IAutoMovieVector3 | null> = {
      move: place && AutoMovieGeometryVector3.subtract(readVector(place, second, side), now!.position),
      turn: attitude && turnBetween(now!.rotation, readAttitude(attitude, second, side)),
    };
    for (const kind of ["move", "turn"] as const) {
      const lack: IAutoMovieVector3 | null = lacks[kind];
      const added: readonly IAutoMovieVector3[] = parts.map((one, number) =>
        AutoMovieGeometryQuaternion.rotateVector(
          axes[number]!.rotation,
          readVector(one[kind], second, side),
        ),
      );
      const whole: number = added.reduce(
        (total, one) => total + AutoMovieGeometryVector3.length(one),
        0,
      );
      for (const [number, one] of added.entries()) {
        const size: number = AutoMovieGeometryVector3.length(one);
        if (size === 0) continue;
        const most = found[number]![kind];
        most.size = Math.max(most.size, size);
        if (lack !== null)
          most.taken =
            Math.max(most.taken, Math.min(size, Math.max(0, AutoMovieGeometryVector3.dot(lack, one)) / whole));
      }
    }
  }
  return parts.flatMap(({ addition }, number) => [
    { addition, ...found[number]!.move },
    { addition, ...found[number]!.turn },
  ]);
}

/** The turn from one attitude to another in the axes of the world, degrees. */
function turnBetween(
  from: IAutoMovieQuaternion,
  to: IAutoMovieQuaternion,
): IAutoMovieVector3 {
  const { x, y, z, w } = AutoMovieGeometryQuaternion.multiply(
    to,
    AutoMovieGeometryQuaternion.inverse(from),
  );
  const turn: Float64Array = new Float64Array(3);
  AutoMovieGeometryRotationVectorOperations.vectorOfTurn(x, y, z, w, turn, 0);
  return AutoMovieGeometryVector3.scale(
    { x: turn[0]!, y: turn[1]!, z: turn[2]! },
    AutoMovieGeometryRotationOperations.RAD2DEG,
  );
}

function readVector(
  curve: IAutoMovieStagedCurve,
  second: number,
  side: AutoMovieCompilerSide,
): IAutoMovieVector3 {
  const values: Float64Array = new Float64Array(3);
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(
    curve,
    second,
    side,
    values,
  );
  return { x: values[0]!, y: values[1]!, z: values[2]! };
}

function readAttitude(
  curve: IAutoMovieStagedCurve,
  second: number,
  side: AutoMovieCompilerSide,
): IAutoMovieQuaternion {
  const values: Float64Array = new Float64Array(4);
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(
    curve,
    second,
    side,
    values,
  );
  return AutoMovieGeometryQuaternion.normalize({
    x: values[0]!,
    y: values[1]!,
    z: values[2]!,
    w: values[3]!,
  });
}
