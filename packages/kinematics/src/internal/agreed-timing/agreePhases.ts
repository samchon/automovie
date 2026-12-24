import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieCompilerRegistry as Registry,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IDurationDomain } from "../path-timing/IDurationDomain";
import { commonDuration } from "../path-timing/commonDuration";
import type { IPerformanceCall } from "../performance/IPerformanceCall";
import type { IPhaseRequest } from "../performance/IPhaseRequest";
import { paceTransport } from "../performance/paceTransport";
import { phaseSizes } from "../performance/phaseSizes";
import type { registerPhaseClock } from "../performance/registerPhaseClock";
import type { IPhasePlan } from "../phase-clock/IPhasePlan";
import { measurePhase } from "../phase-clock/measurePhase";
import type { IAgreementRole } from "./IAgreementRole";
import { peerParameters } from "./peerParameters";
import { phaseDomain } from "./phaseDomain";

export function agreePhases(
  context: Context,
  clock: ReturnType<typeof registerPhaseClock>,
  roles: readonly IAgreementRole[],
  starts: ReadonlyMap<IPerformanceCall, number>,
  call: IPerformanceCall,
  request: Omit<IPhaseRequest, "sequence">,
): IAutoMovieResult<IPhasePlan[], Registry.IRelative<string>, null> {
  interface IMeasured {
    readonly role: IAgreementRole;
    readonly input: IPhaseRequest;
    readonly plan: IPhasePlan;
    readonly instants: ReadonlyMap<string, number>;
    readonly spans: number[];
    readonly boundaries: number[];
  }

  const order: readonly string[] = roles[0]!.law.props.phases.map(
    (phase) => phase.name,
  );
  const names: Set<string> = new Set(order);
  const members: IMeasured[] = [];
  const errors: Registry.IRelative<string>[] = [];
  for (const role of roles) {
    const { props, blocked } = role.law;
    const { lengths } = role.input.binding ?? {};
    if (!order.length || props.phases.length !== order.length ||
        props.phases.some((phase, i) => phase.name !== order[i]))
      return motionFailure("motion.phase", "parameter", role.name, "one shared nonempty phase order",
        "The role has a different sequence of boundaries.", ["roles", role.name, "props", "phases"]);
    for (const key of Object.keys(blocked ?? {}))
      if (!names.has(key)) return motionFailure("motion.phase", "reference", key, "a declared phase",
        "The excluded lengths have no matching phase.", ["roles", role.name, "blocked", key]);
    const start: number = starts.get(role.call)!;
    const sizes = phaseSizes(role.call, props, lengths);
    const parameters: IPhaseRequest["parameters"] = role.call === call
      ? request.parameters
      : peerParameters(role.call);
    const phases: Array<typeof props.phases[number]> = [];
    for (const [i, phase] of props.phases.entries()) {
      const { length } = phase;
      if (
        lengths &&
        Object.hasOwn(lengths, phase.name) &&
        lengths[phase.name] !== undefined
      )
        phases.push({ ...phase, length: lengths[phase.name]! });
      else if (typeof length !== "number" && length.type === "until" &&
          length.after !== undefined && typeof length.after !== "number") {
        // The delay is relative to the later of the opening and the cue.
        // Measure it independently of either instant and keep it in the clock.
        const after: ReturnType<typeof measurePhase> = measurePhase(
          length.after,
          0,
          { start, parameters, ...sizes },
          true,
        );
        if (typeof after !== "number") return motionFailure("motion.phase", after, phase.name,
          "an independent delay", "The delay needs an unavailable timing input.",
          ["roles", role.name, "props", "phases", i, "length", "after"]);
        phases.push({ ...phase, length: { ...length, after } });
      } else phases.push(phase);
    }
    const sequence = paceTransport(
      { ...props, phases },
      () => role.call.transport,
    );
    const input: IPhaseRequest = {
      ...request,
      ...sizes,
      start,
      parameters,
      sequence,
    };
    const measured: ReturnType<typeof clock> = clock(context, {
      type: "content",
      input,
    });
    if (!measured.success) {
      for (const error of measured.errors)
        errors.push({ ...error, segments: ["roles", role.name, "props", ...error.segments] });
      continue;
    }
    members.push({
      role,
      input,
      plan: measured.value,
      spans: [],
      boundaries: [0],
      instants: new Map(
        measured.value.instants.map((a) => [a.name, a.filmSecond]),
      ),
    });
  }
  if (errors.length) return { success: false, value: null, errors };

  let end: number = 0;
  for (const [i, name] of order.entries()) {
    const domains: IDurationDomain[] = [];
    for (const { role, input, plan, instants, boundaries } of members) {
      const { length } = input.sequence.phases[i]!;
      const opening: number = boundaries[i]!;
      const offset: number = i === 0 ? input.start : 0;
      let least: number = plan.spans[i]!;
      let pinned: boolean = false;
      if (typeof length !== "number") {
        const target: number = instants.get(order[i + 1] ?? "end")!;
        if (length.type === "at" || length.type === "beat") {
          pinned = true;
          least = target - opening;
        } else if (
          (length.type === "film" ||
          length.type === "until") &&
          opening !== instants.get(name)
        ) {
          const after: number = length.type === "until" && typeof length.after === "number"
            ? length.after
            : 0;
          least = Math.max(after, target - opening);
        }
      }
      const { blocked } = role.law;
      const domain: IDurationDomain | null = phaseDomain(
        offset,
        least,
        pinned,
        blocked && Object.hasOwn(blocked, name) ? blocked[name] : undefined,
      );
      if (
        !domain ||
        (domain.maximum !== undefined &&
        domain.maximum < domain.minimum)
      )
        return motionFailure("motion.phase", !domain ? "timing" : "participant", name,
          "a representable duration within the role's limits",
          "This phase cannot reach its required end.", ["roles", role.name, "props", "phases", i]);
      domains.push(domain);
    }
    const common: ReturnType<typeof commonDuration> = commonDuration(domains);
    if (!common.success) {
      const role: string = members[common.index]!.role.name;
      return motionFailure(
        "motion.phase",
        common.type === "input" ? "parameter" : "participant",
        name,
        "a common admissible length",
        "The required span violates a role's duration domain.",
        ["roles", role, "blocked", name],
      );
    }
    const next: number = end + common.value;
    for (const { role, input, spans, boundaries, instants } of members) {
      const local: number = next - input.start;
      const span: number = i === 0 ? local : common.value;
      const { length } = input.sequence.phases[i]!;
      if (typeof length !== "number" && (length.type === "at" ||
        length.type === "beat") &&
          local !== instants.get(order[i + 1] ?? "end"))
        return motionFailure("motion.phase", "uncertain", name, "the pinned action second",
          "The selected film instant moved a pin.", ["roles", role.name, "props", "phases", i]);
      if (next >= Infinity || input.start + local !== next || local < boundaries[i]! ||
          (span > 0 && local === boundaries[i]!))
        return motionFailure("motion.phase", "uncertain", name, "an exact shared boundary",
          "The local clock cannot represent the agreed film instant.", ["roles", role.name, "props", "phases", i]);
      spans.push(span);
      boundaries.push(local);
    }
    end = next;
  }

  // Zero-length phases can separate during agreement. Project each alias
  // with its named boundary, never by looking up its old second.
  return { success: true, value: members.map(({ plan, spans, boundaries }) => {
    let index: number = 0;
    const times: Map<string, number> = new Map();
    const instants: Reader.IAnchor[] = plan.instants.map(({ name }) => {
      if (name === "end") index = order.length;
      else if (name === order[index + 1]) index++;
      const filmSecond: number = boundaries[index]!;
      times.set(name, filmSecond);
      return { name, filmSecond };
    });
    const events: Reader.IAnchor[] = plan.events.map(({ name }) => ({ name, filmSecond: times.get(name)! }));
    return { seconds: boundaries[order.length]!, spans, instants, events };
  }) };
}
