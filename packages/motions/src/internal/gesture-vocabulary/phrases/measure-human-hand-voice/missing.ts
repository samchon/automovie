import { refuse as measureHumanHandVoiceRefuse } from "./refuse";

/** Refuse an instrument site the prop does not declare. */
export function missing(prop: string, site: string, reason: string): never {
  return measureHumanHandVoiceRefuse({
    kind: "affordance",
    axis: "instrument.prop",
    value: site,
    reason: `${prop}: ${reason}`,
    fix: `supply the instrument site "${site}"`,
  });
}
