import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionChain,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { ZERO } from "../../reference-frames/ZERO";
import { STRAIGHT } from "./STRAIGHT";
import { prepareAdvance } from "./prepareAdvance";

/**
 * The side the pair before a chain's bent link bends to at rest, a unit
 * direction in the frame that carries the pair: ozz's pole_vector. The pair
 * is the two links before the next-to-last, or the first two of three.
 */
export function readLeggedArticulationSide(
  chain: readonly IAutoMovieMotionChain.ILink[],
  advances?: readonly ReturnType<typeof prepareAdvance>[],
): IAutoMovieVector3 | null {
  const n: number = chain.length;
  const first: number = n === 3 ? 0 : n - 4;
  const end: number = n === 3 ? 2 : n - 2;
  const frames: IAutoMovieRigidTransform[] = [];
  let frame: IAutoMovieRigidTransform = {
    position: ZERO,
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  for (let j: number = 0; j <= end; ++j) {
    const advance: ReturnType<typeof prepareAdvance> =
      advances?.[j] ?? prepareAdvance(chain[j]!.rest);
    frame = advance(frame, {
      x: 0,
      y: 0,
      z: 0,
      w: 1,
    });
    frames.push(frame);
  }
  const root: IAutoMovieVector3 = frames[first]!.position;
  const line: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    frames[end]!.position,
    root,
  );
  const offset: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    frames[first + 1]!.position,
    root,
  );
  const squared: number = AutoMovieEngineVector3.dot(line, line);
  if (squared === 0) return null;
  const across: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    offset,
    AutoMovieEngineVector3.scale(
      line,
      AutoMovieEngineVector3.dot(offset, line) / squared,
    ),
  );
  const length: number = AutoMovieEngineVector3.length(across);
  if (length <= STRAIGHT * AutoMovieEngineVector3.length(offset)) return null;
  const carrier: IAutoMovieQuaternion =
    first === 0 ? { x: 0, y: 0, z: 0, w: 1 } : frames[first - 1]!.rotation;
  return AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.inverse(carrier),
    AutoMovieEngineVector3.scale(across, 1 / length),
  );
}
