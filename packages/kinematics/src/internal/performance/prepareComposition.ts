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
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { prepareAgreement } from "../agreed-timing/prepareAgreement";
import type { IHumanAction } from "../human-action/IHumanAction";
import { expandCycle } from "../human-cycles/expandCycle";
import { prepareTravelClock } from "../human-travel/prepareTravelClock";
import type { IAerialClock } from "../human-aerial/IAerialClock";
import type { IStepClock } from "../human-step-over/IStepClock";
import type { ITravelClock } from "../human-travel/ITravelClock";
import { humanParts } from "../human-action/humanParts";
import { motionFailure } from "../motion/motionFailure";
import type { IPhasePlan } from "../phase-clock/IPhasePlan";
import type { IPerformanceCall } from "./IPerformanceCall";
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
  entry?: () => IAutoMovieRigidTransform | undefined,
  shared?: { previousAerial?: IAerialClock; call: IPerformanceCall; agree: ReturnType<typeof prepareAgreement> },
): IAutoMovieResult<{ readonly step?: IStepClock;
  readonly aerial?: IAerialClock;
  readonly travel?: ITravelClock; readonly travelOffset?: number; readonly parts: readonly IHumanAction.Part[]; readonly clock: IPhasePlan; readonly output: IAutoMovieMotionHumanOutput },
  Registry.IRelative<string>, null> {
  const { timing, base, policy } = command.law;
  const { binding } = input;
  const sequence: Context.IData<Phases.ISequence<string, string>> | undefined = timing.type === "sequence"
    ? timing.props : timing.type === "input" ? binding?.timing
    : timing.type === "agreed" ? timing.roles[timing.role]?.props : undefined;
  if (!sequence) return motionFailure("motion.phase", "service", timing.type,
    "the prepared timing source", "The requested clock has no bound sequence.");
  const lengths: Readonly<Partial<Record<string, number>>> | undefined =
    binding?.lengths;
  const bound = humanParts(command.law, binding);
  if (!bound.success) return bound;
  const route = bound.value.find((item) => item.type === "travel");
  let travel: ITravelClock | undefined;
  if (route) {
    const frame = entry?.();
    if (!frame) return motionFailure("motion.travel", "reference", input.performer,
      "a resolved entry placement", "The route has no placed origin.");
    const planned = prepareTravelClock({ entry: frame, part: route });
    if (!planned.success) return planned;
    travel = planned.value;
  }
  let resolved: readonly IHumanAction.Part[] = bound.value;
  let declared: IPhaseRequest["sequence"] = !lengths && !travel ? sequence : { ...sequence,
    phases: sequence.phases.map((phase) => {
      if (lengths && Object.hasOwn(lengths, phase.name) && lengths[phase.name] !== undefined)
        return { ...phase, length: lengths[phase.name]! };
      const { length } = phase;
      if (!travel || typeof length === "number" || length.type !== "operation" || length.start || length.end)
        return phase;
      const op = length.operation;
      const matching = op.type === "input"
        ? base.type === "input" && base.name === op.name && base.operation === "travel"
        : op.type === "travel" && route && context.digest(op) === context.digest(route);
      return matching ? { ...phase, length: travel.seconds } : phase;
    }) };
  if (binding?.cycle) {
    if (timing.type !== "input") return motionFailure("motion.phase", "parameter", timing.type,
      "a bound input sequence", "Only an input sequence declares a repeatable phase range.", ["cycle"]);
    const expanded = expandCycle(declared, resolved, binding.cycle);
    if (!expanded.success) return expanded;
    declared = expanded.value.sequence;
    resolved = expanded.value.parts;
  } else for (const [i, part] of resolved.entries()) {
    if (part.type === "drive" && (part.props.advance !== undefined || part.props.keys.some((key) => key.firstStop)))
      return motionFailure("motion.action", "parameter", i, "a bound cycle",
        "Only a repeated drive has a first pass or an advance.", ["parts", i, "props"]);
  }
  const phases: ReturnType<typeof clock> = placed && timing.type === "agreed"
    ? shared ? shared.agree(shared.call, command, input, request)
      : motionFailure("motion.phase", "reference", input.performer,
        "a placed role group", "The agreement has no partner context.")
    : clock(context, { type: "content", input: { ...request, sequence: declared } });
  if (!phases.success) return { ...phases, errors: phases.errors.map((error) => ({
    ...error, segments: ["timing", ...(timing.type === "sequence" ? ["props"] : []), ...error.segments],
  })) };
  const travelOffset = route && phases.value.instants.find((a) => a.name === route.props.start)?.filmSecond;
  const arrival = route && phases.value.instants.find((a) => a.name === route.props.end)?.filmSecond;
  if (travel && (travelOffset === undefined || arrival === undefined || travelOffset + travel.seconds !== arrival))
    return motionFailure("motion.travel", "timing", phases.value.seconds, "one complete step sequence",
      "The placed phase clock does not cover exactly the requested steps.");
  const decisive: string | undefined = binding?.decisive ?? policy.decisive;
  if (decisive && !phases.value.instants.some((row) => row.name === decisive))
    return motionFailure("motion.phase", "reference", decisive, "a decisive instant on this clock",
      "The decisive instant is missing.");
  if (!placed && (base.type !== "entered" || base.props.require || base.props.releaseArm ||
      resolved.slice(1).some((part) => part.type !== "cue") || command.law.stages?.length || command.law.each || command.law.tail?.length))
    return motionFailure("motion.action", "service", base.type, "a resolved pose and part law",
      "The composition requires a pose or contact solution unavailable in the entered state.");
  const cues: IAutoMovieMotionHumanPrepared["cues"][number][] = [];
  for (const [i, part] of resolved.entries()) if (part.type === "cue") {
    const { time, entity, name } = part.props;
    const instant = phases.value.instants.find((row) => row.name === time);
    if (!instant) return motionFailure("motion.cues", "reference", time,
      "a cue instant on this action", "The cue references an unavailable phase.", ["parts", i, "props", "time"]);
    cues.push({ entity, name, time: instant.filmSecond });
  }
  const value: IAutoMovieMotionHumanPrepared = {
    end: phases.value.seconds, decisive, family: binding?.family ?? policy.family,
    interrupts: binding?.interrupts ?? policy.interrupts ?? {},
    accepts: binding?.accepts ?? policy.accepts, overlay: policy.overlay, physical: policy.physical,
    physicalWindow: policy.physicalWindow, yields: binding?.yields ?? policy.yields,
    events: binding?.omitPhaseEvents ? [] : phases.value.events.map((row) =>
      ({ name: row.name, time: row.filmSecond })),
    tracks: [], inputs: [], contacts: [], claims: [], defaults: [], variations: [], holds: [], wears: [],
    mounts: [], drives: [], launches: [], cues, weapons: [], limits: [], forces: [], flights: 0,
  };
  return { success: true, value: { parts: resolved, travel, travelOffset, clock: phases.value, output: {
    type: "human", occurrence, value: { success: true, value },
  } } };
}
