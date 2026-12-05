import { refuse as measureHumanHandVoiceRefuse } from "./refuse";

export function missing(prop: string, site: string, reason: string): never {
  return measureHumanHandVoiceRefuse({
    kind: "affordance",
    axis: "instrument.prop",
    value: site,
    reason: `${prop}: ${reason}`,
    fix: `supply the instrument site "${site}"`,
  });
}
