import type { IAutoMovieEntity, IAutoMovieMotionCycle } from "@automovie/interface";

import type { prepareWings } from "./prepareWings";

export function bindWings(
  plan: NonNullable<ReturnType<typeof prepareWings>>,
  model: IAutoMovieEntity | undefined,
  driven: Set<string>,
  start: number,
  end: number,
) {
  const { wings, frequency, period, intermittent } = plan;
  const { shoulders, folds, mode } = wings;
  const extent = frequency ? wings.amplitude / 2 : 0;
  const bones = new Map(model?.rig.bones.map((item) => [item.bone, item]));
  function hinge(link: string, min: number, max: number) {
    const bone = bones.get(link);
    const joint = bone?.joint;
    if (!bone?.parent || joint?.type !== "revolute" || joint.coupling || joint.interlock ||
        driven.has(link) || !(joint.limit.min <= min && max <= joint.limit.max)) return false;
    driven.add(link);
    return true;
  }
  if (shoulders) for (const side of ["left", "right"] as const) {
    const shoulder = shoulders[side];
    if (!hinge(shoulder, -extent, extent)) return null;
    if (mode !== "flapBound") continue;
    const fold = folds?.[side];
    if (!fold || !fold.folded || Math.abs(fold.folded) > 180 ||
        !hinge(fold.link, Math.min(0, fold.folded), Math.max(0, fold.folded))) return null;
    let parent = bones.get(fold.link)?.parent;
    for (let i = 0; i < bones.size && parent && parent !== shoulder; ++i) parent = bones.get(parent)?.parent;
    if (parent !== shoulder) return null;
  }
  const cycles: IAutoMovieMotionCycle.IPlanned[] = [];
  const turns = (t: number) => (Math.max(start, Math.min(t, end)) - start) * frequency;
  const total = turns(end);
  if (frequency && !intermittent && start < end) cycles.push({
    name: "wingbeat", turns, count: (t) => Math.floor(turns(t)), phase: (t) => turns(t) % 1,
    when: (n) => n <= 0 ? start : n > total ? Infinity : n === total ? end : start + n / frequency,
    period: (t) => t >= start && t < end ? period : Infinity, footfalls: () => [],
  });
  const signed = mode === "hover" ? -extent : extent;
  function drive(t: number, travels: Record<string, number>): void {
    if (!shoulders) return;
    const time = t - start;
    const phase = intermittent ? Math.min(1, (time % period) * frequency) : time * frequency % 1;
    const stroke = Math.cos(2 * Math.PI * phase);
    travels[shoulders.left] = signed * stroke;
    travels[shoulders.right] = travels[shoulders.left]!;
    if (mode === "flapBound" && folds) {
      const share = (1 + stroke) / 2;
      travels[folds.left.link] = share * folds.left.folded;
      travels[folds.right.link] = share * folds.right.folded;
    }
  }
  return { drive, cycles };
}
