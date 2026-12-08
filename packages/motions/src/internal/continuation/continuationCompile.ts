import type {
  IAutoMovieComposition,
  IAutoMovieInteractionEvent,
  IAutoMovieMotionHumanContinuation,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPerformer,
  IAutoMoviePose,
  IAutoMovieRigidTransform,
  IAutoMovieScheduleEntry,
} from "@automovie/interface";

import { AutoMovieMotionHumanPerformance } from "../../perform/AutoMovieMotionHumanPerformance";
import { checkFlights } from "./checkFlights";
import { checkTail } from "./checkTail";
import { count } from "./count";
import { entryState } from "./entryState";
import { joinEntry } from "./joinEntry";
import { refuse } from "./refuse";
import { same } from "./same";
import { timing } from "./timing";

/**
 * Rebuild an authored take with a replacement after complete action groups.
 * The provider supplies the same immutable input and deterministic registered
 * bindings as the saved take. The source reader owns seconds before the join.
 * The branch reader owns the join and later seconds on the same clock. Soft
 * props and physical airborne rotation require another route. Take-wide and
 * retained-action events keep their exact join time in the branch reader.
 */
export function continuationCompile(
  input: IAutoMovieMotionHumanPerformance.IInput,
  sourceTime: number,
  retainedParts: number,
  suffix: IAutoMovieComposition,
): IAutoMovieMotionHumanContinuation.IResult {
  if (
    input.composition.type !== "sequence" ||
    retainedParts < 1 ||
    retainedParts >= input.composition.parts.length
  )
    refuse(
      "choose complete leading groups of a source sequence with an existing tail",
    );
  if (sourceTime < 0) refuse("the source second must be nonnegative");
  if (input.props?.some((prop) => prop.soft !== undefined))
    refuse(
      "soft props require a different continuation route",
    );

  const parts: readonly IAutoMovieComposition[] =
    input.composition.parts.slice(0, retainedParts);
  const retained: number = parts.reduce(
    (sum: number, part: IAutoMovieComposition): number =>
      sum + count(part, false),
    0,
  );
  if (retained === 0 || count(suffix, true) === 0)
    refuse("the retained groups and replacement must both place actions");

  const source: AutoMovieMotionHumanPerformance =
    new AutoMovieMotionHumanPerformance(input);
  const prefix: readonly IAutoMovieScheduleEntry[] =
    source.schedule.entries.filter(
      (entry: IAutoMovieScheduleEntry): boolean => entry.index < retained,
    );
  const branchStart: number = prefix.reduce(
    (end: number, entry: IAutoMovieScheduleEntry): number =>
      Math.max(end, entry.end),
    0,
  );
  if (sourceTime >= branchStart || branchStart >= source.end)
    refuse(
      "the replacement must start after the saved second and before the original take ends",
    );
  checkTail(source, retained, branchStart);

  const branch: AutoMovieMotionHumanPerformance =
    new AutoMovieMotionHumanPerformance({
      ...input,
      composition: { type: "sequence", parts: [...parts, suffix] },
    });
  checkTail(branch, retained, branchStart);
  const kept: readonly IAutoMovieScheduleEntry[] =
    branch.schedule.entries.filter(
      (entry: IAutoMovieScheduleEntry): boolean => entry.index < retained,
    );
  if (!same(prefix.map(timing), kept.map(timing)))
    refuse(
      "the replacement changed a retained action's placement, cut or cues",
    );

  // Read the outgoing law outside the existing action entry allowance.
  const closing: number =
    branchStart - Math.max(2e-12, 2 * Number.EPSILON * branchStart);
  if (closing <= sourceTime)
    refuse("the saved second is inside the motion solver's join allowance");
  const times: readonly number[] = [sourceTime, closing];
  for (const person of input.performers) {
    const id: IAutoMovieMotionHumanPerformer["subject"] = person.subject;
    const originalEntry: IAutoMovieMotionHumanEntryState | undefined =
      joinEntry(source, id, retained, branchStart);
    const branchEntry: IAutoMovieMotionHumanEntryState | undefined =
      joinEntry(branch, id, retained, branchStart);
    if (!same(entryState(originalEntry), entryState(branchEntry)))
      refuse(
        `the replacement changed the join entry, supports or held state of ${id}`,
      );
    if (branch.overlays(id).some((overlay) => overlay.entry >= retained))
      refuse("the replacement cannot add an overlay");
    const sourcePose: (t: number) => IAutoMoviePose = source.pose(id);
    const branchPose: (t: number) => IAutoMoviePose = branch.pose(id);
    for (const t of times)
      if (!same(sourcePose(t), branchPose(t)))
        refuse(
          `the replacement changed the preserved pose of ${id} at ${t} s`,
        );
  }
  for (const prop of input.props ?? []) {
    checkFlights(source, branch, prop, branchStart);
    const sourceProp: (t: number) => IAutoMovieRigidTransform = source.prop(
      prop.subject,
    );
    const branchProp: (t: number) => IAutoMovieRigidTransform = branch.prop(
      prop.subject,
    );
    const sourceState: (t: number) => Record<string, number> = source.state(
      prop.subject,
    );
    const branchState: (t: number) => Record<string, number> = branch.state(
      prop.subject,
    );
    for (const t of [...times, branchStart])
      if (
        !same(sourceProp(t), branchProp(t)) ||
        !same(sourceState(t), branchState(t))
      )
        refuse(
          `the replacement changed the preserved frame or articulation of ${prop.subject} at ${t} s`,
        );
  }
  function retainedEvent(event: IAutoMovieInteractionEvent): boolean {
    return (
      event.time < branchStart ||
      (event.time === branchStart &&
        (event.actionIndex === null || event.actionIndex < retained))
    );
  }
  if (
    !same(
      source.hits().filter(retainedEvent),
      branch.hits().filter(retainedEvent),
    )
  )
    refuse("the replacement changed the retained interaction record");
  return { source, branch, branchStart };
}
