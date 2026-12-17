import type { IAutoMovieCorePhysicalBinding } from "../../physics/constraint/IAutoMovieCorePhysicalBinding";

/**
 * Preserve the original leaf sweep: visit ready joints in profile order, and
 * defer a parent to the next pass if any child came after it in this pass.
 */
export function gravityPhysicalWorldOrder(
  links: readonly IAutoMovieCorePhysicalBinding.ILink[],
  carriers: readonly number[],
  children: readonly (readonly number[])[],
): number[] {
  const remaining: number[] = children.map((each): number => each.length);
  const passes: number[] = links.map((): number => 0);
  const pending: number[] = [];
  for (const [index, { child }] of links.entries())
    if (remaining[child] === 0) pending.push(index);
  for (const index of pending) {
    const { parent } = links[index]!;
    const carrier: number = carriers[parent]!;
    if (carrier < 0) continue;
    passes[carrier] =
      Math.max(passes[carrier]!, passes[index]! + Number(index > carrier));
    remaining[parent] = remaining[parent]! - 1;
    if (remaining[parent] === 0) pending.push(carrier);
  }
  const ordered: number[][] = [];
  for (const [index, pass] of passes.entries())
    (ordered[pass] ??= []).push(index);
  return ordered.flat();
}
