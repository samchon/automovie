import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieCompilerRegistry as Registry,
  IAutoMovieMotionCompose,
  IAutoMovieMotionHumanInput,
  IAutoMovieMotionHumanOutput,
  IAutoMovieMotionHumanPhases as Phases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionOccurrence,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { humanParts } from "../human-action/humanParts";
import { motionFailure } from "../motion/motionFailure";
import type { IPhasePlan } from "../phase-clock/IPhasePlan";
import type { IPhaseRequest } from "./IPhaseRequest";
import type { registerPhaseClock } from "./registerPhaseClock";

/** Resolve the timing inputs before preparing the entered pose and its layers. */
export function prepareComposition(
  context: Context,
  clock: ReturnType<typeof registerPhaseClock>,
  command: Context.IData<IAutoMovieMotionCompose>,
  input: Context.IData<IAutoMovieMotionHumanInput>,
  occurrence: IAutoMovieMotionOccurrence,
  request: Omit<IPhaseRequest, "sequence">,
  placed: boolean = false,
): IAutoMovieResult<{ readonly parts: readonly IHumanAction.Part[]; readonly clock: IPhasePlan; readonly output: IAutoMovieMotionHumanOutput },
  Registry.IRelative<string>, null> {
  const { timing, base, parts, policy } = command.law;
  const { binding } = input;
  const sequence: Context.IData<Phases.ISequence<string, string>> | undefined = timing.type === "sequence"
    ? timing.props : timing.type === "input" ? binding?.timing
    : timing.type === "agreed" ? timing.roles[timing.role]?.props : undefined;
  if (!sequence) return motionFailure("motion.phase", "service", timing.type,
    "the prepared timing source", "The requested clock has no bound sequence.");
  const lengths: Readonly<Partial<Record<string, number>>> | undefined =
    binding?.lengths;
  const phases: ReturnType<typeof clock> = clock(context, { type: "content", input: {
    ...request,
    sequence: !lengths ? sequence : { ...sequence, phases: sequence.phases.map((phase) =>
      Object.hasOwn(lengths, phase.name) && lengths[phase.name] !== undefined
        ? { ...phase, length: lengths[phase.name]! } : phase) },
  } });
  if (!phases.success) return { ...phases, errors: phases.errors.map((error) => ({
    ...error, segments: ["timing", ...(timing.type === "sequence" ? ["props"] : []), ...error.segments],
  })) };
  const decisive: string | undefined = binding?.decisive ?? policy.decisive;
  if (decisive && !phases.value.instants.some((row) => row.name === decisive))
    return motionFailure("motion.phase", "reference", decisive, "a decisive instant on this clock",
      "The decisive instant is missing.");
  const bound = humanParts(command.law, binding);
  if (!bound.success) return bound;
  if (!placed && (base.type !== "entered" || base.props.require || base.props.releaseArm ||
      parts.length || command.law.stages?.length || command.law.each || command.law.tail?.length))
    return motionFailure("motion.action", "service", base.type, "a resolved pose and part law",
      "The composition requires a pose or contact solution unavailable in the entered state.");
  const value: IAutoMovieMotionHumanPrepared = {
    end: phases.value.seconds, decisive, family: binding?.family ?? policy.family,
    interrupts: binding?.interrupts ?? policy.interrupts ?? {},
    accepts: binding?.accepts ?? policy.accepts, overlay: policy.overlay, physical: policy.physical,
    physicalWindow: policy.physicalWindow, yields: binding?.yields ?? policy.yields,
    events: binding?.omitPhaseEvents ? [] : phases.value.events.map((row) =>
      ({ name: row.name, time: row.filmSecond })),
    tracks: [], inputs: [], contacts: [], claims: [], defaults: [], variations: [], holds: [], wears: [],
    mounts: [], drives: [], launches: [], cues: [], weapons: [], limits: [], forces: [], flights: 0,
  };
  return { success: true, value: { parts: bound.value, clock: phases.value, output: {
    type: "human", occurrence, value: { success: true, value },
  } } };
}
