import { AutoMovieGeometryCubicPieceOperations as Cubic } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IHeldFrame } from "./IHeldFrame";
import { changesDuring } from "./changesDuring";
import { findBodyPieces } from "./findBodyPieces";
import { holdFrame } from "./holdFrame";
import { refuseMass } from "./refuseMass";

/**
 * Tell how a contact goes with the link that bears it, from the second at which it was
 * read, or `null` where that link rests over the interval.
 *
 * A link that shifts without a turn carries every point of itself by the same curve, so
 * the answer is exact.
 */
export function moveContactBearer(
  producer: string,
  staging: IAutoMovieResolvedStaging,
  pieces: readonly IAutoMovieResolvedPieces[],
  interval: IAutoMovieMotionInterval,
  second: number,
  { body, link }: Pick<IHeldFrame, "body" | "link">,
): IAutoMovieStagingResult<IAutoMovieResolvedPieces | null> {
  if (body < 0) return { success: true, value: null };
  const own: IAutoMovieResolvedPieces | undefined = findBodyPieces(pieces, body, interval);
  if (!own?.place || !own.attitude) return { success: true, value: null };

  const { id, rig } = staging.bodies[body]!;
  let turns: boolean = changesDuring(own.attitude, interval);
  for (let above: number = link; above >= 0; above = rig.links[above]!.parent) {
    const { first, count } = rig.links[above]!;
    for (const curve of own.coordinates.slice(Math.max(first, 0), Math.max(first, 0) + count))
      turns ||= curve !== null && changesDuring(curve, interval);
  }
  const shifts: boolean = changesDuring(own.place, interval);

  let lead: IAutoMovieResolvedPieces | null = null;
  if (own.holder >= 0)
    for (const frame of staging.statements[own.holder]!.frames.slice(0, 2)) {
      const held: IAutoMovieStagingResult<IHeldFrame> = holdFrame(producer, staging, frame);
      if (!held.success) return held;
      if (held.value.body === body || held.value.body < 0) continue;
      const before: IAutoMovieStagingResult<IAutoMovieResolvedPieces | null> = moveContactBearer(producer, staging, pieces, interval, second, held.value);
      if (!before.success) return before;
      lead = before.value;
      turns ||= shifts;
    }
  if (turns)
    return refuseMass(producer, "unsupported", body, "Something that bears at rest or by a shift without a turn", `${id} bears the bodies on a link that turns or moves by its joints between ${interval.start} and ${interval.end} s, and a contact that turns is not implemented yet.`, `Let ${id} rest while it bears, or wait for a version that has it.`);
  if (!shifts) return { success: true, value: lead };

  const { times, coefficients, repeats } = own.place;
  const there: Float64Array = new Float64Array(3);
  Cubic.readStagedCurve(own.place, second, second < interval.end ? "right" : "left", there);
  const place: IAutoMovieStagedCurve = {
    kind: "place", width: 3, times, ...(repeats ? { repeats } : {}),
    coefficients: coefficients.map((value, index) => (index % 4 ? value : value - there[(index / 4) % 3]!)),
  };
  return { success: true, value: { body, interval, holder: -1, place, attitude: null, coordinates: [], still: new Float64Array() } };
}
