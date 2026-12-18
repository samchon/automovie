import type {
  IAutoMovieComposition,
  IAutoMovieInteractionEvent,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanContinuation,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPlayback,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSegment,
  IAutoMoviePose,
  IAutoMovieRigidTransform,
  IAutoMovieScheduleEntry,
} from "@automovie/interface";

import { checkFlights } from "../../continuation/checkFlights";
import { checkTail } from "../../continuation/checkTail";
import { count } from "../../continuation/count";
import { entryState } from "../../continuation/entryState";
import { joinEntry } from "../../continuation/joinEntry";
import { refuse } from "../../continuation/refuse";
import { same } from "../../continuation/same";
import { timing } from "../../continuation/timing";
import type { IMotionFilmJoin } from "./IMotionFilmJoin";
import { compileMotionFilm } from "./compileMotionFilm";

/**
 * Rebuild a film with a replacement after complete leading action groups.
 *
 * The source film owns seconds before the join. The branch owns the join and
 * later seconds on the same clock. Soft props and physical airborne rotation
 * require another route. Film-wide and retained-action events keep their exact
 * join time in the branch.
 *
 * @param input The source film's authored input.
 * @param source The source film's playback.
 * @param props Where to join and what follows.
 * @returns Both playbacks and the second of the join, or the findings with the
 *   source.
 */
export function continueMotionFilm(
  input: IAutoMovieMotionHumanPerformance.IInput,
  source: IAutoMovieMotionHumanPlayback,
  props: IMotionFilmJoin,
): IAutoMovieMotionHumanContinuation.Outcome {
  const { sourceTime, retainedParts, suffix }: IMotionFilmJoin = props;
  const { composition }: IAutoMovieMotionHumanPerformance.IInput = input;
  const unjoined: IAutoMovieMotionHumanContinuation.IFallback = {
    source,
    branch: null,
  };
  if (
    composition.type !== "sequence" ||
    !Number.isInteger(retainedParts) ||
    retainedParts < 1 ||
    retainedParts >= composition.parts.length
  )
    return failure(
      refuse(
        "retainedParts",
        retainedParts,
        "choose complete leading groups of a source sequence with an existing tail",
        "give a count that keeps at least one group and leaves at least one in the original tail",
      ),
      unjoined,
    );
  if (!(sourceTime >= 0))
    return failure(
      refuse(
        "sourceTime",
        sourceTime,
        "the source second must be nonnegative",
        "give a film second at or after zero",
      ),
      unjoined,
    );
  const soft: IAutoMovieMotionHumanProp | undefined = input.props?.find(
    (prop: IAutoMovieMotionHumanProp): boolean => prop.soft !== undefined,
  );
  if (soft !== undefined)
    return failure(
      refuse(
        "props",
        soft.subject,
        "soft props require a different continuation route",
        "use the continuation route that supports deforming props",
      ),
      unjoined,
    );

  const parts: readonly IAutoMovieComposition[] = composition.parts.slice(
    0,
    retainedParts,
  );
  let retained: number = 0;
  for (const part of parts) {
    const found: ReturnType<typeof count> = count(part, false);
    if (!found.success) return { ...found, value: unjoined };
    retained += found.value;
  }
  const replacing: ReturnType<typeof count> = count(suffix, true);
  if (!replacing.success) return { ...replacing, value: unjoined };
  if (retained === 0 || replacing.value === 0)
    return failure(
      refuse(
        "suffix",
        { retained, replacing: replacing.value },
        "the retained groups and replacement must both place actions",
        "retain one source action and supply one replacement action",
      ),
      unjoined,
    );
  if (source.errors.length > 0)
    return {
      success: false,
      value: unjoined,
      errors: source.errors,
      warnings: source.warnings,
    };

  const prefix: readonly IAutoMovieScheduleEntry[] = leading(source);
  const branchStart: number = prefix.reduce(
    (end: number, entry: IAutoMovieScheduleEntry): number =>
      Math.max(end, entry.end),
    0,
  );
  const fallback: IAutoMovieMotionHumanContinuation.IFallback = {
    ...unjoined,
    branchStart,
  };
  if (sourceTime >= branchStart || branchStart >= source.end)
    return failure(
      refuse(
        "sourceTime",
        { sourceTime, branchStart, end: source.end },
        "the replacement must start after the saved second and before the original take ends",
        "choose a saved second before a group boundary with an original tail",
        branchStart,
      ),
      fallback,
      source.warnings,
    );
  const originalTail: IAutoMovieMotionError | undefined = checkTail(
    source,
    retained,
    branchStart,
  );
  if (originalTail !== undefined)
    return failure(originalTail, fallback, source.warnings);

  const branch: IAutoMovieMotionHumanPlayback = compileMotionFilm({
    ...input,
    composition: { type: "sequence", parts: [...parts, suffix] },
  });
  const warnings: readonly IAutoMovieMotionError[] = [
    ...source.warnings,
    ...branch.warnings,
  ];
  if (branch.errors.length > 0)
    return { success: false, value: fallback, errors: branch.errors, warnings };
  const changed: IAutoMovieMotionError | undefined =
    checkTail(branch, retained, branchStart) ?? checkPrefix();
  if (changed !== undefined) return failure(changed, fallback, warnings);
  return {
    success: true,
    value: { source, branch, branchStart },
    ...(warnings.length === 0 ? {} : { warnings }),
  };

  function leading(
    film: IAutoMovieMotionHumanPlayback,
  ): readonly IAutoMovieScheduleEntry[] {
    return film.schedule.entries.filter(
      (entry: IAutoMovieScheduleEntry): boolean => entry.index < retained,
    );
  }

  /** The first thing before the join that the replacement changed. */
  function checkPrefix(): IAutoMovieMotionError | undefined {
    if (!same(prefix.map(timing), leading(branch).map(timing)))
      return refuse(
        "suffix",
        suffix,
        "the replacement changed a retained action's placement, cut or cues",
        "preserve the original times, cuts and cues of the retained actions",
        branchStart,
      );
    // Read the outgoing law outside the existing action entry allowance.
    const closing: number =
      branchStart - Math.max(2e-12, 2 * Number.EPSILON * branchStart);
    if (closing <= sourceTime)
      return refuse(
        "sourceTime",
        sourceTime,
        "the saved second is inside the motion solver's join allowance",
        "choose an earlier saved second",
        branchStart,
      );
    const times: readonly number[] = [sourceTime, closing];
    for (const { subject } of input.performers) {
      const found: IAutoMovieMotionError | undefined = checkPerson(
        subject,
        times,
      );
      if (found !== undefined) return found;
    }
    for (const prop of input.props ?? []) {
      const found: IAutoMovieMotionError | undefined = checkProp(prop, times);
      if (found !== undefined) return found;
    }
    return same(
      source.hits().filter(retainedEvent),
      branch.hits().filter(retainedEvent),
    )
      ? undefined
      : refuse(
          "suffix.interactions",
          suffix,
          "the replacement changed the retained interaction record",
          "preserve the original retained interactions and their seconds",
          branchStart,
        );
  }

  function checkPerson(
    subject: string,
    times: readonly number[],
  ): IAutoMovieMotionError | undefined {
    const original: IAutoMovieMotionHumanEntryState | undefined = joinEntry(
      source,
      subject,
      retained,
      branchStart,
    );
    const replaced: IAutoMovieMotionHumanEntryState | undefined = joinEntry(
      branch,
      subject,
      retained,
      branchStart,
    );
    if (!same(entryState(original), entryState(replaced)))
      return refuse(
        "suffix.entry",
        subject,
        `the replacement changed the join entry, supports or held state of ${subject}`,
        "start the replacement from the original entry pose, supports and custody",
        branchStart,
      );
    if (
      branch
        .overlays(subject)
        .some(
          (overlay: IAutoMovieMotionHumanSegment.IOverlay): boolean =>
            overlay.entry >= retained,
        )
    )
      return refuse(
        "suffix.overlay",
        subject,
        "the replacement cannot add an overlay",
        "remove the overlay from the new actions",
        branchStart,
      );
    const before: (t: number) => IAutoMoviePose = source.pose(subject);
    const after: (t: number) => IAutoMoviePose = branch.pose(subject);
    const moved: number | undefined = times.find(
      (t: number): boolean => !same(before(t), after(t)),
    );
    return moved === undefined
      ? undefined
      : refuse(
          "suffix.pose",
          subject,
          `the replacement changed the preserved pose of ${subject} at ${moved} s`,
          "keep the original displayed pose until the join",
          moved,
        );
  }

  function checkProp(
    prop: IAutoMovieMotionHumanProp,
    times: readonly number[],
  ): IAutoMovieMotionError | undefined {
    const { subject }: IAutoMovieMotionHumanProp = prop;
    const flight: IAutoMovieMotionError | undefined = checkFlights(
      source,
      branch,
      prop,
      branchStart,
    );
    if (flight !== undefined) return flight;
    const frame: (t: number) => IAutoMovieRigidTransform = source.prop(subject);
    const framed: (t: number) => IAutoMovieRigidTransform =
      branch.prop(subject);
    const state: (t: number) => Record<string, number> = source.state(subject);
    const stated: (t: number) => Record<string, number> = branch.state(subject);
    const moved: number | undefined = [...times, branchStart].find(
      (t: number): boolean =>
        !same(frame(t), framed(t)) || !same(state(t), stated(t)),
    );
    return moved === undefined
      ? undefined
      : refuse(
          "suffix.prop",
          subject,
          `the replacement changed the preserved frame or articulation of ${subject} at ${moved} s`,
          "keep the original prop frame and articulation through the join",
          moved,
        );
  }

  function retainedEvent(event: IAutoMovieInteractionEvent): boolean {
    return (
      event.time < branchStart ||
      (event.time === branchStart &&
        (event.actionIndex === null || event.actionIndex < retained))
    );
  }
}

function failure(
  error: IAutoMovieMotionError,
  value: IAutoMovieMotionHumanContinuation.IFallback,
  warnings: readonly IAutoMovieMotionError[] = [],
): IAutoMovieMotionHumanContinuation.Outcome {
  return {
    success: false,
    value,
    errors: [error],
    ...(warnings.length === 0 ? {} : { warnings }),
  };
}
