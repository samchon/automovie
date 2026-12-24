import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedSpan,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import type { AutoMovieKinematicsBaseChecking } from "@automovie/kinematics";

import type { ICorrected } from "./ICorrected";
import type { ILook } from "./ILook";
import type { IMovement } from "./IMovement";
import type { IPosedTarget } from "./IPosedTarget";
import type { ISpanWork } from "./ISpanWork";
import type { ITimed } from "./ITimed";
import { checkMovement } from "./checkMovement";
import { coversSpan } from "./coversSpan";
import { cutSpans } from "./cutSpans";
import { holdLocks } from "./holdLocks";
import { planSpans } from "./planSpans";
import { playMovement } from "./playMovement";
import { sharedSolves } from "./sharedSolves";
import { solveSpan } from "./solveSpan";
import { spansOfRaised } from "./spansOfRaised";
import { tellAt } from "./tellAt";

/**
 * Correct what one step may move until no further solve would mend anything.
 *
 * Each round tests the movement as it would be played, chooses what is solved and lays the
 * difference on the movement. Within the step a correction never lies on another one of the
 * same joints: the spans are united first and are solved again from what was there before
 * the step. Spans that ask the same of the same movement are solved once.
 *
 * It ends by itself, because each time between two solved seconds is divided a counted number
 * of times, and spans grow a counted number of times. Each movement is laid on from the last one, so a
 * round lays only what its own spans change. What is then left is told. When a solve
 * finds nothing at all, the movement stays as the round before has left it. Of what the joining of
 * a span tells, only that of the corrections which stay is told.
 *
 * @param step Number of the step. What earlier ones have finished is read and not moved.
 * @param targets The poses through which the movement was led.
 */
export function correctSpans(
  timed: ITimed,
  start: IMovement,
  step: number,
  targets: readonly IPosedTarget[],
  { growths, known, settled }: IFrom,
): IAutoMovieStagingResult<ICorrected> {
  const ids: readonly string[] = timed.staging.bodies.map(({ id }) => id);
  const layer: "corrections" | "raised" = settled === undefined
    ? "corrections"
    : "raised";
  const moved: IMovement["moved"] = settled === undefined ? [] : start.moved;
  const larger: IAutoMovieResolvedSpan[] = [];
  let works: readonly ISpanWork[] = [];
  let movement: IMovement = start;
  let last: ILook | null = settled ?? null;
  for (let grown: number = 0; ; ) {
    const looked: ReturnType<typeof checkMovement> = checkMovement(
      timed,
      movement,
      step,
      last,
      moved,
    );
    if (!looked.success) return looked;
    const look: ILook = looked.value;
    last = look;
    const { checked } = look;
    const found: AutoMovieKinematicsBaseChecking.IChecked =
      settled === undefined
        ? checked
        : {
            ...checked,
            spans: spansOfRaised(checked, settled.checked.answers, moved, works),
          };
    const spans: readonly IAutoMovieResolvedSpan[] = cutSpans(
      timed,
      step,
      found,
      holdLocks(timed, movement.pieces),
      moved,
    );
    const plan: ReturnType<typeof planSpans> = planSpans(
      works,
      spans,
      checked,
      grown < growths,
      ids,
      known,
    );
    const end = (): IAutoMovieStagingResult<ICorrected> => {
      works.forEach(({ findings }) =>
        findings.forEach((finding) => timed.passes.tell(finding)),
      );
      return {
        success: true,
        value: { movement, works, look, grown, larger, rounds: plan.ended },
      };
    };
    if (plan.works === null) return end();
    if (plan.grown) {
      ++grown;
      larger.push(
        ...plan.works.map(({ span }) => span).filter((span) => works.some((
          one,
        ) => one.span !== span && coversSpan(span, one.span))),
      );
    }
    const stop = (
      failed: Extract<IAutoMovieStagingResult<unknown>, { readonly success: false }>,
      { span }: ISpanWork,
    ): IAutoMovieStagingResult<ICorrected> => {
      failed.errors.forEach(
        tellAt(timed.passes, ["bodies", span.unknowns[0]!.body]),
      );
      return end();
    };

    const next: ISpanWork[] = [...plan.works];
    const from: IMovement = movement.made === undefined
      ? start
      : { ...start, made: movement.made };
    // What frames ask for beside a finished movement is not among what is compared.
    const shared: ReturnType<typeof sharedSolves> = settled === undefined
      ? sharedSolves(timed, start, plan.works, found)
      : () => null;
    for (const [index, work] of plan.works.entries()) {
      if (works.includes(work)) continue;
      const taken: ISpanWork | null = shared(index, next);
      if (taken !== null) {
        next[index] = taken;
        continue;
      }
      const below: IAutoMovieStagingResult<IMovement> = playMovement(timed, {
        ...from,
        [layer]: [
          ...start[layer],
          ...correctionsOf(next.filter((one) => one !== work)),
        ],
      });
      if (!below.success) return stop(below, work);
      const solved: IAutoMovieStagingResult<ISpanWork> = solveSpan(
        timed,
        below.value,
        { ...work, copied: false },
        targets,
        layer,
      );
      if (!solved.success) return stop(solved, work);
      next[index] = solved.value;
    }
    const played: IAutoMovieStagingResult<IMovement> = playMovement(timed, {
      ...from,
      [layer]: [...start[layer], ...correctionsOf(next)],
    });
    if (!played.success) return stop(played, next[0]!);
    works = next;
    movement = played.value;
  }
}

/** From where the work on the spans of a step sets off. */
interface IFrom {
  /** How often a span may still grow after it was chosen first. */
  readonly growths: number;

  /** Larger spans that earlier rounds of the step have found. */
  readonly known: readonly IAutoMovieResolvedSpan[];

  /**
   * The look at the settled movement, where the frames in `moved` are led to where additions want them.
   * Then the differences go to `raised`, and only what is worse than there asks for a solve. Absent,
   * they are the corrections of the step, and no addition on a frame is asked for.
   */
  readonly settled?: ILook;
}

function correctionsOf(
  works: readonly ISpanWork[],
): readonly IAutoMovieResolvedPieces[] {
  return works.flatMap(({ corrections }) => corrections);
}
