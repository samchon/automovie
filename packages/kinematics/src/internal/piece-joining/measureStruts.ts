import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
  IAutoMovieStagedMotion,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { writeSize } from "../curve-writing/writeSize";
import { findingsOf } from "../finding-placing/findingsOf";
import { placeFinding } from "../finding-placing/placeFinding";
import { stagingFinding } from "../finding-placing/stagingFinding";
import type { IMoving } from "../frame-moving/IMoving";
import { frameMotion } from "../frame-moving/frameMotion";
import { lifeOfFrames } from "../frame-moving/lifeOfFrames";
import { bendsOf } from "../frame-owners/bendsOf";
import { bodiesOfFrame } from "../frame-owners/bodiesOfFrame";
import { movesFrame } from "../frame-owners/movesFrame";
import { movesIn } from "../frame-owners/movesIn";
import type { IMovement } from "../leg-solving/IMovement";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import { followLoose } from "../loose-running/followLoose";
import { listMatter } from "../loose-running/listMatter";
import { seenSeconds } from "../motion-measuring/seenSeconds";
import { statementInterval } from "../schedule-setting/statementInterval";
import { assembleMovement } from "./assembleMovement";
import { findStrutOpen } from "./findStrutOpen";
import { groupPieces } from "./groupPieces";

/**
 * Tell how far the ways of ties that cannot be stretched are longer than these ties, between ends
 * that are led.
 *
 * Such ends are played as they are led, because a tie leads nothing. As long as something on its way moves by
 * itself the simulation holds the length, and that time is left out. The way is read at the moments of the
 * staging, at the bends of the movement, in the middle between them and at each picture. These readings show a miss and
 * prove nothing about the time between them. Where they show none, the curves of the motion have to prove it, and
 * what they leave open is told as undecided.
 *
 * A tie that nothing read depends on is left out, because its bodies were not solved for.
 *
 * @param movement The movement that is played.
 * @param motion The motion that was written from it. Absent, a draft of it is written once some tie needs a proof.
 */
export function measureStruts(
  timed: ITimed,
  movement: Pick<IMovement, "pieces" | "masses" | "runs">,
  motion?: IAutoMovieStagedMotion,
): readonly IPasses.IFinding[] {
  const { staging, schedule: { seconds }, requests } = timed;
  const { distance } = staging.staging.tolerance;
  const prepareMembers = () => requests.flatMap(({ members }) =>
    members.map((member) => ({ member, moves: movesIn(staging, [member]) })));
  let prepared: ReturnType<typeof prepareMembers> | undefined;
  let groups: ReturnType<typeof groupPieces> | undefined;
  let written: IAutoMovieStagedMotion | null | undefined = motion;
  // Whoever wrote the motion has told what its writing changed.
  const draft = (): IAutoMovieStagedMotion | null =>
    assembleMovement(
      { ...timed, passes: { ...timed.passes, tell: () => undefined } },
      movement,
      { name: null, loose: movement.runs.map(({ run }) => run) },
    ).value;
  const unread: ReadonlySet<number> = new Set(timed.demand?.unread);
  return staging.statements.flatMap((
    resolved,
    statement,
  ): readonly IPasses.IFinding[] => {
    const { statement: influence, frames } = resolved;
    if (
      influence.type !== "influence" || influence.law.type !== "tie" || influence.law.stretch !== null ||
      unread.has(statement)
    )
      return [];
    const { law } = influence;
    const tell = (
      ...findings: readonly IPasses.IFinding[]
    ): readonly IPasses.IFinding[] =>
      findings.map((finding) => placeFinding(staging, statement, finding));
    const whole: IAutoMovieMotionInterval = statementInterval(staging, seconds, statement);
    if (whole.start > whole.end) return [];
    const life: IAutoMovieMotionInterval | null = lifeOfFrames(staging, seconds, frames, whole);
    if (life === null)
      return tell(
        stagingFinding({
          kind: "missing",
          segments: ["law"],
          value: law.type,
          expected: "Bodies that exist while it acts",
          reason: `What its frames lie on does not exist between ${whole.start} s and ${whole.end} s, so it has no effect.`,
          fix: "Let these bodies exist in that time, or name other frames.",
        }),
      );
    const held = (prepared ??= prepareMembers())
      .filter(({ moves }) => frames.some((frame) => movesFrame(staging, frame, moves)))
      .map(({ member: { from, to } }) => ({ start: seconds[from]!, end: seconds[to]! }));
    const isLed = (second: number): boolean => held.every(({ start, end }) => second < start || end < second);
    const length: IAutoMovieStagedCurve | null = writeSize(seconds, resolved, law.length, life);
    // Where a run asks for the length it has told this already.
    if (length === null)
      return held.length > 0 ? [] : tell(
        stagingFinding({
          kind: "missing",
          segments: ["law", "length"],
          value: null,
          expected: "A key at a moment that comes",
          reason: "No key of this number has a second, so nothing states it. The influence is left out.",
          fix: "State a key at a moment that happens, or a plain number.",
        }),
      );
    const matter = followLoose(timed, movement, frames.flatMap(listMatter));
    const findings: IPasses.IFinding[] = findingsOf(matter).map((finding) => ({
      ...finding,
      segments: ["law", ...finding.segments],
    }));
    if (matter.value === null) return tell(...findings);

    const own: Float64Array = new Float64Array(1);
    let worst: { readonly second: number; readonly over: number } | null = null;
    const tieBodies = frames.flatMap(bodiesOfFrame);
    for (
      const second of
      seenSeconds(life, [
        ...seconds,
        ...bendsOf(
          staging,
          groups ??= groupPieces(movement.pieces),
          tieBodies,
          null,
          life,
        ),
        ...matter.value.bends,
      ])
    ) {
      if (!isLed(second)) continue;
      const side = second === life.start ? "right" : "left";
      const placed: IAutoMovieStagingResult<readonly IMoving[]> = frameMotion(timed, movement.pieces, frames, second, side, matter.value.placeAt);
      for (const finding of findingsOf(placed))
        findings.push({ ...finding, segments: ["law", ...finding.segments] });
      if (!placed.success) return tell(...findings);
      const [a, b, ...over] = placed.value.map(({ at }) => at.position);
      const way = [a!, ...over, b!];
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(length, second, side, own);
      const beyond: number = way.slice(1).reduce(
        (sum, place, index) => sum + AutoMovieGeometryVector3.distance(way[index]!, place),
        -own[0]!,
      );
      if (worst === null || beyond > worst.over)
        worst = { second, over: beyond };
    }
    // Where something moves by itself at every reading, nothing is led that could be judged.
    if (worst === null) return tell(...findings);
    if (worst.over <= distance) {
      written ??= written === null ? null : draft();
      const [from, to, ...between] = frames;
      const open: number | null = written === null ? life.start : findStrutOpen({
        motion: written,
        way: [from!, ...between, to!],
        length,
        life,
        moments: seconds,
        isLed,
        distance,
        shortest: staging.staging.tolerance.time,
      });
      if (open === null) return tell(...findings);
      return tell(
        ...findings,
        stagingFinding({
          kind: "undecided",
          severity: "warning",
          segments: ["law", "length"],
          value: open,
          expected: "A motion that proves how far its ends stay apart",
          reason: `No second that was read has its way longer than the tie, but from ${open} s on the motion between these seconds does not prove it. What it ties is led, and a tie leads nothing.`,
          fix: "Lead its ends with more room below the length, name sites of links for them, or let one move by itself.",
        }),
      );
    }
    return tell(
      ...findings,
      stagingFinding({
        kind: "missed",
        severity: "warning",
        segments: ["law", "length"],
        value: worst.over,
        expected: "Ends that are led no farther apart than the tie is long",
        reason: `Its way is ${worst.over} m longer than the tie at ${worst.second} s, where it is most of the seconds that were read. What it ties is led, and a tie leads nothing.${law.breaks === undefined ? "" : " Nor is it read there when it would break."}`,
        fix: "Lead one of the ends by a goal on the distance to the other one, or let one move by itself.",
      }),
    );
  });
}
