import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedPart,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsPoseJoining } from "../../services/AutoMovieKinematicsPoseJoining";
import { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import { refuseWay } from "../path-laying/refuseWay";
import type { IPoseHolder } from "./IPoseHolder";
import type { IPoseState } from "./IPoseState";
import { findPieces } from "./findPieces";
import { localizeRoot } from "./localizeRoot";
import { subtractAttitude } from "./subtractAttitude";

const PRODUCER = "AutoMovieKinematicsPoseJoining.join";
const WORLD_FRAME: Float64Array = Float64Array.of(0, 0, 0, 0, 0, 0, 1);
const WORLD_VELOCITY: Float64Array = new Float64Array(6);

/**
 * The unknown numbers of one body in a solved pose, less those of the base at that
 * second and side.
 *
 * @param holder The link in whose axes the root is stated, `null` for the world.
 */
export function readPoseState(
  { staging, base, holders }: AutoMovieKinematicsPoseJoining.IProps,
  unknown: IAutoMovieResolvedPart.IUnknown,
  holder: IPoseHolder | null,
  pose: IAutoMovieResolvedPose,
  second: number,
  side: AutoMovieCompilerSide,
): IAutoMovieStagingResult<IPoseState> {
  const id: string = staging.bodies[unknown.body]!.id;
  const body = pose.bodies.find((one) => one.body === unknown.body);
  if (!body || !body.rates || (unknown.root && !body.velocity))
    return refuseWay(PRODUCER, {
      kind: "missing",
      value: second,
      expected: `The pose of ${id} at ${second} s with its rates`,
      reason: body
        ? `The solved pose of ${id} at ${second} s has no rates, and two values alone do not tell how the way bends between them.`
        : `The solved pose at ${second} s does not hold ${id}.`,
      fix: "Solve this moment with its rates.",
    }, ["bodies", unknown.body]);

  const ahead: number = unknown.root ? 7 : 0;
  const state: IPoseState = {
    values: new Float64Array(ahead + unknown.coordinates.length),
    rates: new Float64Array(ahead + unknown.coordinates.length),
  };
  unknown.coordinates.forEach((coordinate, index) => {
    state.values[ahead + index] = body.values[coordinate]!;
    state.rates[ahead + index] = body.rates![coordinate]!;
  });

  if (unknown.root) {
    let frame: Float64Array = WORLD_FRAME;
    let velocity: Float64Array = WORLD_VELOCITY;
    if (holder) {
      const carrier = pose.bodies.find((one) => one.body === holder.body);
      if (!carrier)
        return refuseWay(PRODUCER, {
          kind: "missing",
          value: second,
          expected: `The pose of ${staging.bodies[holder.body]!.id} at ${second} s`,
          reason: `The root of ${id} is stated in a link of ${staging.bodies[holder.body]!.id}, and the solved pose at ${second} s does not hold that body.`,
          fix: "Hand on the pose of the holder with that of the held body.",
        }, ["bodies", holder.body]);
      const swept = AutoMovieKinematicsTreeSweep.sweep({
        rig: staging.bodies[holder.body]!.rig,
        pose: carrier,
        want: { links: Int32Array.of(holder.link), velocities: true },
      });
      if (!swept.success) return swept;
      frame = swept.value.frames.subarray(7 * holder.link, 7 * holder.link + 7);
      velocity = swept.value.velocities!.subarray(6 * holder.link, 6 * holder.link + 6);
    }
    localizeRoot(body.root, body.velocity!, frame, velocity, state);
  }
  if (!base) return { success: true, value: state };

  const under: IAutoMovieResolvedPieces | null = findPieces(base, unknown.body, second, side);
  if (!under || (unknown.root && under.holder !== holders[unknown.body]))
    return refuseWay(PRODUCER, {
      kind: under ? "conflict" : "missing",
      value: second,
      expected: `A movement of ${id} below the correction at ${second} s, stated in the same frame`,
      reason: under
        ? `The root of ${id} is stated in another frame below than in the correction, so their difference has no meaning.`
        : `Nothing says how ${id} moves below the correction at ${second} s.`,
      fix: under ? "Correct each time with one holder by itself." : "Hand on the curves of this body, or join without a base.",
    }, ["bodies", unknown.body]);

  const below: IPoseState = {
    values: new Float64Array(state.values.length),
    rates: new Float64Array(state.values.length),
  };
  const read = (curve: IAutoMovieStagedCurve, offset: number): void =>
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, side, below.values, below.rates, offset);
  if (unknown.root && under.place) read(under.place, 0);
  if (unknown.root && under.attitude) {
    read(under.attitude, 3);
    subtractAttitude(state, below);
  }
  unknown.coordinates.forEach((coordinate, index) => {
    const curve: IAutoMovieStagedCurve | null = under.coordinates[coordinate]!;
    if (curve) read(curve, ahead + index);
    else below.values[ahead + index] = under.still[coordinate]!;
  });
  for (let c: number = 0; c < state.values.length; ++c) {
    if (unknown.root && c >= 3 && c < 7) continue;
    state.values[c] = state.values[c]! - below.values[c]!;
    state.rates[c] = state.rates[c]! - below.rates[c]!;
  }
  return { success: true, value: state };
}
