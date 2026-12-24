import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsApproachLaying } from "../../services/AutoMovieKinematicsApproachLaying";
import { refuseWay } from "../path-laying/refuseWay";
import { findPieces } from "../pose-joining/findPieces";
import type { IFurthest } from "./IFurthest";
import type { ILaidTrack } from "./ILaidTrack";
import type { IUnitStep } from "./IUnitStep";
import { findBeyond } from "./findBeyond";
import { layTrack } from "./layTrack";
import { listTracks } from "./listTracks";
import { prepareUnitStep } from "./prepareUnitStep";

const PRODUCER = "AutoMovieKinematicsApproachLaying.lay";

/** Lay the way of each root and coordinate through its targets, each for itself. */
export function layApproach(
  props: AutoMovieKinematicsApproachLaying.IProps,
): IAutoMovieStagingResult<AutoMovieKinematicsApproachLaying.ILaid> {
  const { over, start, targets, unknowns } = props;
  const refuse = (value: number, expected: string, reason: string, fix: string, k: number) =>
    refuseWay(PRODUCER, { kind: "conflict", value, expected, reason, fix }, ["targets", k]);
  const steps: Map<number, IUnitStep> = new Map();
  for (const [k, target] of targets.entries()) {
    const before: number = k === 0 ? start : targets[k - 1]!.second;
    if (target.second <= before)
      return refuse(target.second, `A second behind ${before} s`, `The target at ${target.second} s does not follow the one at ${before} s.`, "Make one target of both, or meet it later.", k);
    for (const time of [target.time, ...target.own]) {
      if (time.stop !== null && k < targets.length - 1)
        return refuse(time.stop, "A stop at the last target alone", `The target at ${target.second} s has a stop, and another target follows it.`, "Begin a new list of targets behind the stop.", k);
      if (time.stop !== null && time.stop <= 0)
        return refuse(time.stop, "Seconds above 0", `The stop behind the target at ${target.second} s has no seconds.`, "State the seconds that it takes.", k);
      if (time.share !== null && (time.share <= 0 || time.share > 1))
        return refuse(time.share, "A share above 0 and up to 1", `The target at ${target.second} s shall be met at a share of ${time.share} of its movement.`, "State a share up to 1.", k);
    }
    for (const one of target.beside)
      if (one.begin < start || one.end <= one.begin)
        return refuse(one.begin, `A begin from ${start} s on and an end behind it`, `A movement beside the one to ${target.second} s runs from ${one.begin} s to ${one.end} s.`, "State the seconds in which it runs.", k);
    const twice = target.own.find((own) =>
      target.half && target.half.bodies.some((body) => body.body === own.body && body.values[own.coordinate] !== undefined)
      && unknowns.some((one) => one.body === own.body && one.coordinates.includes(own.coordinate)));
    if (twice)
      return refuse(twice.coordinate, "One time for all coordinates of a pose half way", `Coordinate ${twice.coordinate} of body ${twice.body} has a time of its own, and the pose half way to ${target.second} s has one second for all.`, "Leave out the own time or the pose half way.", k);
    for (const { peak } of [target.time, ...target.own, ...target.beside]) {
      if (steps.has(peak)) continue;
      const step = prepareUnitStep(peak);
      if (!step.success) return step;
      steps.set(peak, step.value);
    }
  }

  const pieces: IAutoMovieResolvedPieces[] = [];
  // @todo A root that is led past a target is corrected and not told here yet.
  const beyond: (AutoMovieKinematicsApproachLaying.IBeyond & { readonly coordinate: number })[] = [];
  for (const unknown of unknowns) {
    const under: IAutoMovieResolvedPieces | null = over && findPieces(over, unknown.body, start, "right");
    const curves = under ? [under.place, under.attitude, ...under.coordinates] : [];
    if (
      over?.some((one) => one.body === unknown.body && one !== under && one.interval.end > start)
      || curves.some((curve) => curve?.repeats)
      || (unknown.root && under && under.holder !== -1)
    )
      return refuseWay(PRODUCER, {
        kind: "unsupported",
        value: unknown.body,
        expected: "One running curve for each body, in the world and without passes",
        reason: `What still runs below body ${unknown.body} has several times, comes again or is stated in a link of another body.`,
        fix: "Cut the running movement at the begin and hand on one span in the world.",
      }, ["over"]);
    const tracks = listTracks(props, unknown, under, steps);
    if (!tracks.success) return tracks;
    let end: number = targets.at(-1)!.second;
    let [place, attitude]: (IAutoMovieStagedCurve | null)[] = [null, null];
    const coordinates: (IAutoMovieStagedCurve | null)[] = [...props.from.bodies.find((one) => one.body === unknown.body)!.values].map(() => null);
    let index: number = 0;
    for (const track of tracks.value) {
      let laid = layTrack(track, new Set());
      if (!laid.success) return laid;
      let furthest: readonly IFurthest[] = findBeyond(track, laid.value);
      // A turn that is passed is laid again without an overlap, which cannot pass it.
      const passed: readonly number[] = laid.value.turns.filter((turn) => furthest.some((one) => one.target === turn));
      if (passed.length > 0) {
        laid = layTrack(track, new Set(passed));
        if (!laid.success) return laid;
        furthest = findBeyond(track, laid.value);
      }
      const { curve }: ILaidTrack = laid.value;
      if (curve) end = Math.max(end, curve.times.at(-1)!);
      if (track.kind === "place") place = curve;
      else if (track.kind === "attitude") attitude = curve;
      else {
        const coordinate: number = unknown.coordinates[index++]!;
        coordinates[coordinate] = curve;
        for (const one of furthest) beyond.push({ body: unknown.body, coordinate, ...one });
      }
    }
    pieces.push({
      body: unknown.body, interval: { start, end }, holder: -1, place: place!, attitude: attitude!, coordinates,
      still: props.from.bodies.find((one) => one.body === unknown.body)!.values.slice(),
    });
  }
  return {
    success: true,
    value: { pieces, beyond: beyond.sort((a, b) => a.body - b.body || a.coordinate - b.coordinate || a.target - b.target) },
  };
}
