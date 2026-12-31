import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
  IAutoMovieWorkObserver,
} from "@automovie/interface";

import type { AutoMovieKinematicsApproachLaying } from "../../services/AutoMovieKinematicsApproachLaying";
import { turnBetween } from "../path-laying/turnBetween";
import { holdParted } from "../pose-joining/holdParted";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { answerWith } from "../staged-answers/answerWith";
import type { IFurthest } from "./IFurthest";
import type { INumberedTarget } from "./INumberedTarget";
import type { ITrack } from "./ITrack";
import type { ITrackLimits } from "./ITrackLimits";
import type { IUnitStep } from "./IUnitStep";
import { countPassed } from "./countPassed";
import { findBeyond } from "./findBeyond";
import { joinRunning } from "./joinRunning";
import { keepTargets } from "./keepTargets";
import { layTrack } from "./layTrack";
import { levelTracks } from "./levelTracks";
import { listOverTerms } from "./listOverTerms";
import { listTracks } from "./listTracks";
import { prepareUnitStep } from "./prepareUnitStep";
import { standStill } from "./standStill";
import { sumTerms } from "./sumTerms";
import { tellApproach } from "./tellApproach";

/**
 * Lay the way of each root and coordinate through its targets, each for itself.
 *
 * @param work Charged the targets of each body before they are looked up, and each track before it is laid or read.
 */
export function layApproach(
  props: AutoMovieKinematicsApproachLaying.IProps,
  work?: IAutoMovieWorkObserver,
): IAutoMovieStagingResult<AutoMovieKinematicsApproachLaying.ILaid, AutoMovieKinematicsApproachLaying.ILaid> {
  const { over, start, unknowns } = props;
  work?.debit("dependencies", props.targets.length + props.from.bodies.length + (over?.length ?? 0));
  const findings: StagedFinding[] = [];
  const kept: readonly INumberedTarget[] = keepTargets(props, findings);
  const steps: Map<number, IUnitStep> = new Map();
  const stepOf = (peak: number): IUnitStep => {
    const known: IUnitStep = steps.get(peak) ?? prepareUnitStep(peak);
    steps.set(peak, known);
    return known;
  };

  const fromByBody: ReadonlyMap<number, IAutoMovieResolvedPose.IBody> = new Map(
    props.from.bodies.map((one) => [one.body, one]),
  );
  const targetBodies = unknowns.length > 1
    ? kept.map(({ pose }) => new Map(pose.bodies.map((one) => [one.body, one])))
    : undefined;
  const running = over && unknowns.length > 1 ? new Map<number, IAutoMovieResolvedPieces[]>() : null;
  if (over && running)
    for (const entry of over) {
      const rows = running.get(entry.body);
      if (rows) rows.push(entry);
      else running.set(entry.body, [entry]);
    }

  const pieces: IAutoMovieResolvedPieces[] = [];
  const beyond: AutoMovieKinematicsApproachLaying.IBeyond[] = [];
  for (const unknown of unknowns) {
    const targets: INumberedTarget[] = [];
    let firstTargetBody: IAutoMovieResolvedPose.IBody | undefined;
    // Each root and coordinate reads all targets.
    work?.debit("dependencies", kept.length * ((unknown.root ? 2 : 0) + unknown.coordinates.length));
    for (let k: number = 0; k < kept.length; ++k) {
      const target: INumberedTarget = kept[k]!;
      let found = targetBodies ? targetBodies[k]!.get(unknown.body) : undefined;
      if (!targetBodies)
        for (let i = target.pose.bodies.length - 1; i >= 0; --i) {
          const one = target.pose.bodies[i]!;
          if (one.body === unknown.body) {
            found = one;
            break;
          }
        }
      if (found !== undefined) {
        if (firstTargetBody === undefined) firstTargetBody = found;
        targets.push(target);
      } else {
        findings.push(
          tellApproach(
            {
              kind: "reference",
              value: unknown.body,
              expected: `A pose of body ${unknown.body} at each target`,
              reason: `Body ${unknown.body} moves, and the pose at ${target.second} s does not hold it. It passes this second without a target.`,
              fix: "Hand on solved poses with all bodies that move.",
            },
            target.number,
          ),
        );
      }
    }
    const begun: IAutoMovieResolvedPose.IBody | undefined = fromByBody.get(unknown.body);
    const from: IAutoMovieResolvedPose.IBody | undefined = begun ??
      (firstTargetBody && { ...firstTargetBody, velocity: null, rates: null });
    if (begun === undefined)
      findings.push(tellApproach({
        kind: from ? "missing" : "reference", value: unknown.body, expected: `Body ${unknown.body} at the begin`,
        reason: `Body ${unknown.body} moves, and the state at ${start} s does not hold it. ${from ? "It stands at its first target until then." : "No pose holds it, so it gets no way."}`, fix: "Hand on solved poses with all bodies that move.",
      }, "from"));
    if (from === undefined) continue;

    const under: IAutoMovieResolvedPieces | null = settleUnder(unknown);
    if (targets.length === 0) {
      pieces.push(under ?? standStill(from, start, unknown.root));
      continue;
    }
    let end: number = targets.at(-1)!.second;
    let place: IAutoMovieStagedCurve | null = null;
    let attitude: IAutoMovieStagedCurve | null = null;
    const coordinates: (IAutoMovieStagedCurve | null)[] = Array.from(
      from.values,
      () => null,
    );
    let index: number = 0;
    for (
      const track of
      listTracks(props, unknown, from, targets, under, stepOf, findings)
    ) {
      let { curve, furthest, told } = layWhole(track, work);
      let coordinate: number | "place" | "attitude";
      if (track.kind === "scalar") {
        const limits: ITrackLimits = {
          speed: unknown.speeds?.[index] ?? Infinity,
          acceleration: unknown.accelerations?.[index] ?? Infinity,
          least: unknown.leasts?.[index] ?? -Infinity,
          most: unknown.mosts?.[index] ?? Infinity,
        };
        coordinate = unknown.coordinates[index++]!;
        let passed: number = curve === null
          ? 0
          : countPassed(curve, limits, track.tolerance, work);
        // A speed that is not met here is added over the whole way later on, whatever the coordinate can do.
        const isShort = (): boolean => told.length > 0 &&
          limits.acceleration < Infinity;
        for (
          const level of
          passed > 0 || isShort() ? levelTracks(track, limits) : []
        ) {
          if (passed === 0 && !isShort()) break;
          const other: IWhole = layWhole(level, work);
          const left: number = countPassed(
            other.curve!,
            limits,
            track.tolerance,
            work,
          );
          // It takes the place of the eased way only where it costs nothing else, but it may go back for a speed.
          if (left > passed || other.told.length > told.length) continue;
          if (
            other.told.length === told.length &&
            (left === passed ||
            other.furthest.length > furthest.length)
          )
            continue;
          ({ curve, furthest, told } = other);
          passed = left;
        }
      } else coordinate = track.kind;
      findings.push(...told);
      if (curve) end = Math.max(end, curve.times.at(-1)!);
      if (coordinate === "place") place = curve;
      else if (coordinate === "attitude") attitude = curve;
      else coordinates[coordinate] = curve;
      const terms = coordinate === "attitude" && furthest.length ? listOverTerms(curve!) : null;
      for (const { amount, second, target } of furthest) {
        const met: Float64Array = track.targets[target]?.value ?? track.value;
        beyond.push({
          body: unknown.body, coordinate, target: track.targets[target]?.number ?? -1, second,
          // The four numbers of an attitude tell where it is furthest, and the turn between both how far.
          amount: terms ? turnBetween([...met], [...sumTerms(terms, curve!.width, second, "right").values]) : amount,
        });
      }
    }
    pieces.push({
      body: unknown.body,
      interval: { start, end },
      holder: -1,
      place,
      attitude,
      coordinates,
      still: from.values.slice(),
      ...(under?.parted
        ? { parted: under.parted }
        : holdParted(from, start)),
    });
  }
  const rank = (
    { coordinate }: AutoMovieKinematicsApproachLaying.IBeyond,
  ): number => (coordinate === "place"
    ? -2
    : coordinate === "attitude"
      ? -1
      : coordinate);
  return answerWith(
    {
      pieces,
      beyond: beyond.sort(
        (a, b) => a.body - b.body || rank(a) - rank(b) || a.target - b.target,
      ),
    },
    findings,
  );

  /** The curves that still run below a body, or `null` where nothing runs. */
  function settleUnder(
    unknown: AutoMovieKinematicsApproachLaying.IUnknown,
  ): IAutoMovieResolvedPieces | null {
    const rows = running ? running.get(unknown.body) : over;
    if (!rows) return null;
    const under = joinRunning(rows, unknown.body, start);
    if (under === null || !unknown.root || !rows.some(({ body, holder, interval }) =>
      body === unknown.body && holder !== -1 && interval.end > start)) return under;
    findings.push(tellApproach({
      kind: "conflict", value: unknown.body, expected: "The running curves of a root in the axes in which it moves on",
      reason: `The root of body ${unknown.body} moves in the world, and what still runs below it is stated in a link of another body. The root sets off from its state at ${start} s with its speed, and its acceleration jumps there. Its coordinates go on as they run.`,
      fix: "Hand on the running curves of this root in the world.",
    }, "over"));
    return { ...under, holder: -1, place: null, attitude: null };
  }
}

/** The way of one track, with what it passes and what cannot be laid as it was asked. */
interface IWhole {
  readonly curve: IAutoMovieStagedCurve | null;
  readonly furthest: readonly IFurthest[];
  readonly told: readonly StagedFinding[];
}

/** Lay one track. A turn that is passed is laid again without an overlap, which cannot pass it. */
function layWhole(track: ITrack, work: IAutoMovieWorkObserver | undefined): IWhole {
  const told: StagedFinding[] = [];
  const first = layTrack(track, new Set(), told, work);
  const beyond: readonly IFurthest[] = findBeyond(track, first, work);
  const passed: readonly number[] = first.turns.filter((turn) =>
    beyond.some((one) => one.target === turn),
  );
  if (passed.length === 0)
    return { curve: first.curve, furthest: beyond, told };
  const again = layTrack(track, new Set(passed), told, work);
  return { curve: again.curve, furthest: findBeyond(track, again, work), told };
}
