import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsApproachLaying } from "../../services/AutoMovieKinematicsApproachLaying";
import { turnBetween } from "../path-laying/turnBetween";
import { holdParted } from "../pose-joining/holdParted";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { answerWith } from "../staged-answers/answerWith";
import type { IFurthest } from "./IFurthest";
import type { INumberedTarget } from "./INumberedTarget";
import type { IUnitStep } from "./IUnitStep";
import { findBeyond } from "./findBeyond";
import { joinRunning } from "./joinRunning";
import { keepTargets } from "./keepTargets";
import { layTrack } from "./layTrack";
import { listOverTerms } from "./listOverTerms";
import { listTracks } from "./listTracks";
import { prepareUnitStep } from "./prepareUnitStep";
import { standStill } from "./standStill";
import { sumTerms } from "./sumTerms";
import { tellApproach } from "./tellApproach";

/** Lay the way of each root and coordinate through its targets, each for itself. */
export function layApproach(
  props: AutoMovieKinematicsApproachLaying.IProps,
): IAutoMovieStagingResult<AutoMovieKinematicsApproachLaying.ILaid, AutoMovieKinematicsApproachLaying.ILaid> {
  const { over, start, unknowns } = props;
  const findings: StagedFinding[] = [];
  const kept: readonly INumberedTarget[] = keepTargets(props, findings);
  const steps: Map<number, IUnitStep> = new Map();
  const stepOf = (peak: number): IUnitStep => {
    const known: IUnitStep = steps.get(peak) ?? prepareUnitStep(peak);
    steps.set(peak, known);
    return known;
  };

  const pieces: IAutoMovieResolvedPieces[] = [];
  const beyond: AutoMovieKinematicsApproachLaying.IBeyond[] = [];
  for (const unknown of unknowns) {
    const bodyOf = (
      pose: IAutoMovieResolvedPose,
    ): IAutoMovieResolvedPose.IBody | undefined => pose.bodies.find(
      (one) => one.body === unknown.body,
    );
    const targets: readonly INumberedTarget[] = kept.filter(
      ({ number, pose, second }) => {
        if (bodyOf(pose) !== undefined) return true;
        findings.push(
          tellApproach(
            {
              kind: "reference",
              value: unknown.body,
              expected: `A pose of body ${unknown.body} at each target`,
              reason: `Body ${unknown.body} moves, and the pose at ${second} s does not hold it. It passes this second without a target.`,
              fix: "Hand on solved poses with all bodies that move.",
            },
            number,
          ),
        );
        return false;
      },
    );
    const begun: IAutoMovieResolvedPose.IBody | undefined = bodyOf(props.from);
    const from: IAutoMovieResolvedPose.IBody | undefined = begun ??
      (targets[0] &&
      { ...bodyOf(targets[0].pose)!, velocity: null, rates: null });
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
      let laid = layTrack(track, new Set(), findings);
      let furthest: readonly IFurthest[] = findBeyond(track, laid);
      // A turn that is passed is laid again without an overlap, which cannot pass it.
      const passed: readonly number[] = laid.turns.filter((turn) =>
        furthest.some((one) => one.target === turn),
      );
      if (passed.length > 0) {
        laid = layTrack(track, new Set(passed), findings);
        furthest = findBeyond(track, laid);
      }
      const { curve } = laid;
      if (curve) end = Math.max(end, curve.times.at(-1)!);
      const coordinate: number | "place" | "attitude" = track.kind === "scalar"
        ? unknown.coordinates[index++]!
        : track.kind;
      if (coordinate === "place") place = curve;
      else if (coordinate === "attitude") attitude = curve;
      else coordinates[coordinate] = curve;
      for (const { amount, second, target } of furthest) {
        const met: Float64Array = track.targets[target]?.value ?? track.value;
        beyond.push({
          body: unknown.body, coordinate, target: track.targets[target]?.number ?? -1, second,
          // The four numbers of an attitude tell where it is furthest, and the turn between both how far.
          amount: coordinate === "attitude" ? turnBetween([...met], [...sumTerms(listOverTerms(curve!), curve!.width, second, "right").values]) : amount,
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
    const under: IAutoMovieResolvedPieces | null = over &&
      joinRunning(over, unknown.body, start);
    const isHeld: boolean = over?.some(({ body, holder, interval }) => body === unknown.body && holder !== -1 && interval.end > start) ??
      false;
    if (under === null || !unknown.root || !isHeld) return under;
    findings.push(tellApproach({
      kind: "conflict", value: unknown.body, expected: "The running curves of a root in the axes in which it moves on",
      reason: `The root of body ${unknown.body} moves in the world, and what still runs below it is stated in a link of another body. The root sets off from its state at ${start} s with its speed, and its acceleration jumps there. Its coordinates go on as they run.`,
      fix: "Hand on the running curves of this root in the world.",
    }, "over"));
    return { ...under, holder: -1, place: null, attitude: null };
  }
}
