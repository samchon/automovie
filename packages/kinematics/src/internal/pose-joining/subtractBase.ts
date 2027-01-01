import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedPart,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { AutoMovieKinematicsPoseJoining } from "../../services/AutoMovieKinematicsPoseJoining";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { IPoseState } from "./IPoseState";
import type { findPieces } from "./findPieces";
import { subtractAttitude } from "./subtractAttitude";
import { tellJoin } from "./tellJoin";

/** Storage for one unknown, with right-side samples valid only at the current knot. */
interface IBaseSample extends IPoseState {
  readonly interior: Uint8Array;
  right: IAutoMovieResolvedPieces | null;
}

/** Turn a local pose into a correction over the movement on one side of a knot. */
export function subtractBase(
  state: IPoseState,
  { staging }: AutoMovieKinematicsPoseJoining.IProps,
  base: ReturnType<typeof findPieces.prepare> | null,
  unknown: IAutoMovieResolvedPart.IUnknown,
  relation: number,
  second: number,
  side: AutoMovieCompilerSide,
  told: StagedFinding[],
  below: IBaseSample | null,
  previous?: Float64Array,
): Float64Array | undefined {
  if (!base || !below) return;
  const id: string = staging.bodies[unknown.body]!.id;
  const ahead: number = unknown.root ? 7 : 0;
  const width: number = state.values.length;
  const under: IAutoMovieResolvedPieces | null = base.at(
    unknown.body,
    second,
    side,
  );
  if (!under) {
    told.push(tellJoin({
      kind: "missing",
      value: second,
      expected: `A movement of ${id} below the correction at ${second} s`,
      reason: `Nothing says how ${id} moves below the correction at ${second} s, so the solved pose is the whole movement there.`,
      fix: "Hand on the curves of this body, or join without a base.",
    }, unknown.body));
    return;
  }

  const read = (curve: IAutoMovieStagedCurve, offset: number): void =>
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(
      curve,
      second,
      side,
      below.values,
      below.rates,
      offset,
    );
  const apart: boolean = unknown.root && under.holder !== relation;
  let relative: Float64Array | undefined;
  if (apart)
    told.push(tellJoin({
      kind: "conflict",
      value: second,
      expected: `A movement of the root of ${id} at ${second} s that is stated in the same frame as its correction`,
      reason: `The root of ${id} is stated in another frame below than in the correction, so their difference has no meaning. The root keeps its movement there.`,
      fix: "Correct each time with one holder by itself.",
    }, unknown.body));
  else if (unknown.root) {
    if (under.place) read(under.place, 0);
    else {
      below.values.fill(0, 0, 3);
      below.rates.fill(0, 0, 3);
    }
    if (under.attitude) {
      read(under.attitude, 3);
      relative = subtractAttitude(state, below, previous);
    }
  }
  const { locateCurvePiece, cubicValue, cubicRate } = AutoMovieGeometryCubicPieceOperations;
  const reuse = side === "left" && below.right === under;
  let times: Float64Array | undefined;
  let spot: ReturnType<typeof locateCurvePiece> | undefined;
  for (let index = 0; index < unknown.coordinates.length; ++index) {
    const offset = ahead + index;
    if (reuse && below.interior[offset]) continue;
    const coordinate = unknown.coordinates[index]!;
    const curve: IAutoMovieStagedCurve | null = under.coordinates[coordinate]!;
    if (!curve) {
      below.values[offset] = under.still[coordinate]!;
      below.rates[offset] = 0;
      below.interior[offset] = 1;
    } else if (curve.repeats || curve.width !== 1) {
      read(curve, offset);
      below.interior[offset] = 0;
    } else {
      // Joined axes share their knot array. Locate once per array and side.
      if (!spot || times !== curve.times) {
        times = curve.times;
        spot = locateCurvePiece(times, second, side);
      }
      const { piece, seconds, outside } = spot;
      const at = 4 * piece;
      const terminal = outside && seconds > 0 ? curve.terminal : undefined;
      // Keep the zero rise of a single pass, including its signed-zero effect.
      below.values[offset] = (terminal ? terminal[0]! : cubicValue(curve.coefficients, at, seconds)) + 0;
      below.rates[offset] = outside ? 0 : cubicRate(curve.coefficients, at, seconds);
      below.interior[offset] = Number(!outside && curve.times[piece]! < second &&
        second < curve.times[piece + 1]!);
    }
  }
  if (side === "right") below.right = under;
  for (let c: number = 0; c < width; ++c) {
    if (unknown.root && c >= 3 && c < 7) continue;
    state.values[c] = state.values[c]! - below.values[c]!;
    state.rates[c] = state.rates[c]! - below.rates[c]!;
  }
  if (apart) {
    state.values.fill(0, 0, 7);
    state.rates.fill(0, 0, 7);
  }
  return relative;
}
