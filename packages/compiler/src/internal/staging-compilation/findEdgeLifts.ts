import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { DIRECTIONS } from "./DIRECTIONS";
import type { IEdgeLift } from "./IEdgeLift";
import type { IEdgeMover } from "./IEdgeMover";
import type { IMovement } from "./IMovement";
import type { IMoving } from "./IMoving";
import type { IPasses } from "./IPasses";
import type { ITimed } from "./ITimed";
import { answerWith } from "./answerWith";
import { decidingSeconds } from "./decidingSeconds";
import { findEdgeMover } from "./findEdgeMover";
import { findingsOf } from "./findingsOf";
import { frameMotion } from "./frameMotion";
import { holdOf } from "./holdOf";
import { isOnLoose } from "./isOnLoose";
import { lifeOfFrames } from "./lifeOfFrames";
import { placeFinding } from "./placeFinding";
import { relativeMotion } from "./relativeMotion";
import { sharesUnknown } from "./sharesUnknown";
import { stagingFinding } from "./stagingFinding";
import { standLooseFrame } from "./standLooseFrame";
import { statementInterval } from "./statementInterval";

/**
 * Find where a movement stays below the height that a relation asks for just outside its time.
 *
 * The free frame goes straight away from the surface before it turns to its own way. So as far as it
 * has gone sideways by the stated distance, it is as high as that over the place at which it was
 * held. That second is looked for between the contact and the middle of the time to the next second
 * that decides the frame. One that goes less far sideways, or not at all, has the whole height in
 * that middle, where the way there and back is the gentlest.
 *
 * No other number enters. The rise takes the time in which the frame itself goes as far sideways, so
 * it asks for accelerations of the size that its own way has.
 *
 * A surface that moves by itself counts where the contact has it, because its own movement follows
 * later.
 *
 * @param step Number of the step whose bodies are looked at.
 */
export function findEdgeLifts(
  timed: ITimed,
  movement: Pick<IMovement, "pieces" | "runs">,
  step: number,
): IAutoMovieStagingResult<readonly IEdgeLift[], readonly IEdgeLift[]> {
  const { pieces } = movement;
  const { staging, schedule: { seconds }, steps } = timed;
  const { distance, time } = staging.staging.tolerance;
  const lifts: IEdgeLift[] = [];
  const findings: IPasses.IFinding[] = [];
  for (const [number, { statement, frames }] of staging.statements.entries()) {
    if (statement.type !== "relation") continue;
    const during: IAutoMovieMotionInterval = statementInterval(
      staging,
      seconds,
      number,
    );
    for (const edge of ["begin", "end"] as const) {
      const clear: number = statement[edge]?.clear ?? 0;
      const contact: number = edge === "begin" ? during.start : during.end;
      if (clear <= 0 || Number.isNaN(contact)) continue;
      const pair: readonly IAutoMovieResolvedFrame[] = frames.slice(0, 2);
      const loose: number = pair.findIndex(isOnLoose);
      const mover: IEdgeMover | null = findEdgeMover(timed, number);
      if (mover === null) {
        // Two bodies of which none may move ask for nothing. What moves by itself goes where its laws lead it.
        if (loose !== -1)
          findings.push(
            placeFinding(staging, number, stagingFinding({
              kind: "missed",
              severity: "warning",
              segments: [edge, "clear"],
              value: clear,
              expected: "A frame that the relation may move, on something that is led",
              reason: "One side moves by itself and nothing may move the other one, so no way is lifted. How far both part follows from their movement.",
              fix: "Let the relation move the body on the other side, or leave the clearance out.",
            })),
          );
        continue;
      }
      const { moving, body, last } = mover;
      const gap: IAutoMovieMotionInterval | null = gapOf(
        number,
        edge,
        contact,
        mover,
      );
      if (gap === null) continue;
      const outside: AutoMovieCompilerSide = edge === "end" ? "right" : "left";
      let stood: readonly IAutoMovieResolvedFrame[] = pair;
      if (loose === 0 || loose === 1) {
        const stands: ReturnType<typeof standLooseFrame> = standLooseFrame(
          timed,
          movement,
          number,
          loose,
          contact,
          outside,
        );
        if (!stands.success) {
          findings.push(...findingsOf(stands));
          continue;
        }
        stood =
          pair.map((frame, place) => (place === loose ? stands.value : frame));
      }

      const placeAt = (
        second: number,
        side: AutoMovieCompilerSide,
      ): IAutoMovieStagingResult<Float64Array> => {
        const read: IAutoMovieStagingResult<readonly IMoving[]> = frameMotion(
          timed,
          pieces,
          stood,
          second,
          side,
        );
        return read.success
          ? {
              success: true,
              value: relativeMotion(read.value[0]!, read.value[1]!).place.values,
            }
          : read;
      };
      const held: IAutoMovieStagingResult<Float64Array> = placeAt(
        contact,
        outside,
      );
      if (!held.success) {
        findings.push(...findingsOf(held));
        continue;
      }
      const [x = 0, y = 0, z = 0] = held.value;
      /** The sideways way at a second and the height that is missing there. */
      const look = (
        second: number,
      ): IAutoMovieStagingResult<readonly [sideways: number, missing: number]> => {
        const there: IAutoMovieStagingResult<Float64Array> = placeAt(
          second,
          "left",
        );
        if (!there.success) return there;
        const [across = 0, height = 0, along = 0] = there.value;
        return {
          success: true,
          value: [
            Math.sqrt((across - x) ** 2 + (along - z) ** 2),
            Math.max(y, 0) + clear - height,
          ],
        };
      };
      let near: number = contact;
      let second: number = (gap.start + gap.end) / 2;
      let there: ReturnType<typeof look> = look(second);
      for (
        let count: number = 0;
        there.success &&
          there.value[0] > clear &&
          Math.abs(second - near) > time &&
          count < HALVINGS;
        ++count
      ) {
        const middle: number = (near + second) / 2;
        const between: ReturnType<typeof look> = look(middle);
        if (between.success && between.value[0] < clear) near = middle;
        else [second, there] = [middle, between];
      }
      if (!there.success) {
        findings.push(...findingsOf(there));
        continue;
      }
      const height: number = there.value[1];
      if (height <= distance) continue;
      lifts.push({
        statement: number,
        edge,
        moving,
        frames: stood,
        interval: gap,
        second,
        height,
        lasts: edge === "end" && gap.end === seconds[staging.bodies[body]!.to]! && !decidingSeconds(timed, [last]).some((
          one,
        ) => one > contact),
      });
    }
  }
  return answerWith(lifts, findings);

  /** From a contact to the next second that decides its frame, or `null` when it does not move away in this step. */
  function gapOf(
    relation: number,
    edge: "begin" | "end",
    contact: number,
    { body, last }: IEdgeMover,
  ): IAutoMovieMotionInterval | null {
    const life: IAutoMovieMotionInterval | null = lifeOfFrames(
      staging,
      seconds,
      staging.statements[relation]!.frames.slice(0, 2),
      { start: seconds[0]!, end: seconds[1]! },
    );
    if (life === null) return null;
    const own: IAutoMovieMotionInterval | undefined = steps[step]!.stretches
      .filter((one) => one.body === body)
      .map(({ from, to }) => ({ start: Math.max(life.start, seconds[from]!), end: Math.min(life.end, seconds[to]!) }))
      .find(({ start, end }) => (edge === "end" ? start <= contact && contact < end : start < contact && contact <= end));
    if (own === undefined) return null;
    const borders: readonly number[] = decidingSeconds(timed, [last]);
    const gap: IAutoMovieMotionInterval =
      edge === "end"
        ? {
            start: contact,
            end: Math.min(
              own.end,
              ...borders.filter((second) => second > contact),
            ),
          }
        : {
            start: Math.max(
              own.start,
              ...borders.filter((second) => second < contact),
            ),
            end: contact,
          };
    // Another relation that holds the frame in every direction leaves nothing to lift.
    const middle: number = (gap.start + gap.end) / 2;
    const isHeld: boolean = staging.statements.some((other, number) => {
      if (
        number === relation || other.statement.type !== "relation" || !sharesUnknown(timed.reads.statements[number]!.may, [last])
      )
        return false;
      const { start, end }: IAutoMovieMotionInterval = statementInterval(staging, seconds, number);
      const hold: ReturnType<typeof holdOf> = holdOf(staging, number);
      return start <= middle && middle <= end && holdsSame(number, relation) && DIRECTIONS.every((
        name,
      ) => {
        const type: string | undefined = hold[name]?.type;
        return type === undefined || type === "held" || type === "kept";
      });
    });
    return isHeld ? null : gap;
  }

  /** Whether two relations are between the same bodies. What holds a carried thing elsewhere may lift it. */
  function holdsSame(one: number, other: number): boolean {
    const bodiesOf = (relation: number): readonly number[] =>
      staging.statements[relation]!.frames.slice(0, 2).map((frame) => (frame.type === "derived" ? -2 : frame.body)).sort(
        (a, b) => a - b,
      );
    const [first, second]: readonly [readonly number[], readonly number[]] = [
      bodiesOf(one),
      bodiesOf(other),
    ];
    return first[0] === second[0] && first[1] === second[1];
  }
}

/** Halvings after which a second between two others is no longer told apart from them. */
const HALVINGS: number = 52;
