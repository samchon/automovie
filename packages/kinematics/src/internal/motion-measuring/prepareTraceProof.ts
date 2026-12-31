import type { IAutoMovieMotionInterval } from "@automovie/interface";

import { SHORTER } from "../least-work/SHORTER";
import { lengthOf } from "../least-work/lengthOf";
import type { IMeasureContext } from "./IMeasureContext";
import type { IMeasureReader } from "./IMeasureReader";
import type { IMeasureSource } from "./IMeasureSource";
import type { ITraceProof } from "./ITraceProof";
import type { ITrack } from "./ITrack";
import { boundSeen } from "./boundSeen";
import { boundTrack } from "./boundTrack";

/**
 * Prepare what bounds a measure between the seconds at which a trace reads it.
 *
 * @param track The two frames of the measure, where it has them.
 * @returns `null` where nothing does, as for a numerically estimated second rate or a force.
 */
export function prepareTraceProof(
  context: IMeasureContext,
  reader: IMeasureReader,
  source: IMeasureSource,
  track: ITrack | undefined,
  interval: IAutoMovieMotionInterval,
): ITraceProof | null {
  if (source.proof !== undefined) return source.proof;
  if (track === undefined) return null;
  const base = reader.type === "rate" ? reader.of : reader;
  if (reader.type === "rate" && base.type === "travel") {
    // A reversal can give the speed a corner. The reverse triangle
    // inequality still bounds its change by the relative acceleration.
    const begun = context.schedule.seconds[base.since]!;
    const seen = boundSeen(context, base.in, base.frame, interval);
    if (seen === null) return null;
    return {
      knots: seen.knots,
      rates: (start, end) => {
        if (end <= begun) return new Float64Array(5);
        if (start < begun) return SHORTER;
        const first = track.read(start, "right");
        if ("type" in first) return null;
        const rates = seen.rates(start, end, lengthOf(first.place));
        if (rates === null) return null;
        return rates === "shorter" ? SHORTER : Float64Array.of(0, rates.place[2]!, Infinity, Infinity, Infinity);
      },
    };
  }
  if (reader.type === "speed") return boundTrack(context, reader, track, interval);
  if (base.type === "rate") {
    const original = base.of;
    if ((original.type !== "distance" && original.type !== "direction") || !track.directBend?.())
      return null;
    const proof = boundTrack(context, original, track, interval);
    if (!proof) return null;
    return {
      knots: proof.knots,
      rates: (start, end) => {
        const rates = proof.rates(start, end);
        return rates === null ? null : Float64Array.of(0, rates[3]!, rates[4]!, Infinity, Infinity);
      },
    };
  }
  if (base.type !== "distance" && base.type !== "angle" && base.type !== "direction") return null;
  const proof = boundTrack(context, base, track, interval);
  if (reader.type !== "rate" || proof === null) return proof;
  // A first rate is read from the two velocities. Its first three
  // derivatives are the second through fourth of the original measure.
  // The fitted slopes can be numerical estimates, so the value and chord
  // checks apply but no fourth derivative or Hermite remainder is assumed.
  return {
    knots: proof.knots,
    rates: (start, end) => {
      const bounds = proof.rates(start, end);
      return bounds === null ? null : Float64Array.of(0, bounds[2]!, bounds[3]!, bounds[4]!, Infinity);
    },
  };
}
