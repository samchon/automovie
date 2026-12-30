import { scaled } from "../authored-measures/scaled";

/** Paired sashes overlap at one rail along their shared side. */
export function windowRailLaws(shared: "width" | "height" | null, rail: number) {
  return {
    stilesWidth: scaled<never>(shared === "width" ? 3 : 2, rail),
    railsHeight: scaled<never>(shared === "height" ? 3 : 2, rail),
  };
}
