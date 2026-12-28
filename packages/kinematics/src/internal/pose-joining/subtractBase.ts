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
  previous?: Float64Array,
): Float64Array | undefined {
  if (!base) return;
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

  const below: IPoseState = {
    values: new Float64Array(width),
    rates: new Float64Array(width),
  };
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
    if (under.attitude) {
      read(under.attitude, 3);
      relative = subtractAttitude(state, below, previous);
    }
  }
  unknown.coordinates.forEach((coordinate, index) => {
    const curve: IAutoMovieStagedCurve | null = under.coordinates[coordinate]!;
    if (curve) read(curve, ahead + index);
    else below.values[ahead + index] = under.still[coordinate]!;
  });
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
