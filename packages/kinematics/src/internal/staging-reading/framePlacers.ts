import type { IAutoMovieResolvedFrame } from "@automovie/interface";

import type { IHeldUse } from "./IHeldUse";

/** The bodies whose movement places a frame, and those of which it only reads the base. What it holds at another moment is left out. */
export function framePlacers(
  frame: IAutoMovieResolvedFrame,
): Pick<IHeldUse, "bodies" | "bases"> {
  if (frame.type !== "derived")
    return { bodies: frame.body < 0 ? [] : [frame.body], bases: [] };
  if (frame.rule.type === "held") return { bodies: [], bases: [] };
  const inner = frame.of.map(framePlacers);
  const bodies: readonly number[] = [
    ...Array.from(frame.bodies),
    ...inner.flatMap((one) => one.bodies),
  ];
  const bases: readonly number[] = inner.flatMap((one) => one.bases);
  return frame.rule.type === "base"
    ? { bodies: [], bases: [...bodies, ...bases] }
    : { bodies, bases };
}
