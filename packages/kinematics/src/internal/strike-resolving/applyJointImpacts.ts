import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsStretchOrder } from "../../services/AutoMovieKinematicsStretchOrder";
import { fadeCurve } from "../curve-writing/fadeCurve";
import { lineCurve } from "../curve-writing/lineCurve";
import { readJointValues } from "../frame-moving/readJointValues";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { playMovement } from "../leg-solving/playMovement";
import { findPieces } from "../piece-joining/findPieces";
import type { IPosedTarget } from "../target-solving/IPosedTarget";

/**
 * Give responding joints the outgoing speed at the impact, without moving the point of contact.
 *
 * An impulse changes the rate at a single instant. Add its difference from the right-hand
 * curve, preserving the acceleration of the underlying movement. At a later target for the
 * same coordinate, join both its value and rate by cubic Hermite interpolation. Fold the
 * correction before checking limits and contacts, like the other corrections of the step.
 */
export function applyJointImpacts(
  timed: ITimed,
  movement: IMovement,
  targets: readonly IPosedTarget[],
  step: number,
  second: number,
  changed: ReadonlyMap<number, ReadonlyMap<number, number>>,
): IAutoMovieStagingResult<IMovement> {
  const { steps, schedule: { seconds } }: ITimed = timed;
  const corrections: IAutoMovieResolvedPieces[] = [];
  for (const [body, outgoing] of changed) {
    // A strike can be read in several steps. Only the one owning its right side writes it.
    const stretch: AutoMovieKinematicsStretchOrder.IStretch | undefined = steps[step]!.stretches.find(
      (one: AutoMovieKinematicsStretchOrder.IStretch): boolean =>
        one.body === body && seconds[one.from]! <= second && second < seconds[one.to]!,
    );
    if (stretch === undefined) continue;
    const piece: IAutoMovieResolvedPieces | null = findPieces(movement.pieces, body, second, "right");
    if (piece === null) continue;
    const rates: Float64Array = new Float64Array(piece.still.length);
    readJointValues(piece, second, "right", rates);
    const life: number = seconds[timed.staging.bodies[body]!.to]!;
    const until: number = seconds[stretch.to]!;
    const byEnd: Map<number, (IAutoMovieStagedCurve | null)[]> = new Map();
    for (const [coordinate, rate] of outgoing) {
      const delta: number = rate - rates[coordinate]!;
      if (delta === 0) continue;
      let end: number = until;
      let joins: boolean = until < life;
      for (const target of targets)
        if (second < target.second && target.second <= end &&
          target.laid.some((one: IPosedTarget["laid"][number]): boolean => one.body === body && one.coordinates.includes(coordinate))) {
          end = target.second;
          joins = true;
        }
      let curves: (IAutoMovieStagedCurve | null)[] | undefined = byEnd.get(end);
      if (curves === undefined) {
        curves = piece.coordinates.map((): null => null);
        byEnd.set(end, curves);
      }
      curves[coordinate] = joins
        ? fadeCurve("scalar", { values: Float64Array.of(0), rates: Float64Array.of(delta) }, second, end)
        : lineCurve("scalar", second, end, [0], [delta * (end - second)]);
    }
    for (const [end, coordinates] of byEnd)
      corrections.push({
        body, interval: { start: second, end }, coordinates, still: new Float64Array(rates.length),
        holder: -1, place: null, attitude: null,
      });
  }
  return corrections.length === 0
    ? { success: true, value: movement }
    : playMovement(timed, { ...movement, corrections: [...movement.corrections, ...corrections] });
}
