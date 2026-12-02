import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { FamilyCaseKit } from "./FamilyCaseKit";
import type { everydayCaseKit } from "./internal/everydayCaseKit";

/** The everyday posture cases whose motion still needs prepared templates. */
export function everydayPostureCases(
  { suffix }: everydayCaseKit.IContext,
  wants: (name: string) => boolean,
): IMotionCaptureCase[] {
  const cases = [
    ["seat", "The seat sequence needs a prepared seated shift template."],
    ["bend", "The bend action has no prepared template."],
    ["step", "The stepOver action has no prepared template."],
  ] as const;
  return cases
    .filter(([name]) => wants(name))
    .map(([name, reason]) =>
      FamilyCaseKit.refused(`everyday-${name}${suffix}`, reason),
    );
}
