import type { IHumanSkinSketch } from "../IHumanSkinSketch";

function matches(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (!a || !b || typeof a !== "object" || typeof b !== "object") return false;
  if (Array.isArray(a)) return Array.isArray(b) && a.length === b.length && a.every((v, i) => matches(v, b[i]));
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((key) =>
    Object.hasOwn(b, key) && matches(a[key as keyof typeof a], b[key as keyof typeof b]));
}

/**
 * An explicit copy has exactly the same geometry as a reflected instance.
 * Compare the authored rows, including changes smaller than mesh accuracy.
 * Keep different declarations independent even if a sampled point agrees.
 */
export function independentHumanSides(
  sketches: Readonly<Record<string, IHumanSkinSketch>>,
  paired: readonly string[],
): Readonly<Record<string, IHumanSkinSketch>> {
  let independent: Record<string, IHumanSkinSketch> | undefined;
  for (const part of paired) {
    const name: string = `${part}.right`;
    const other: IHumanSkinSketch | undefined = sketches[name];
    if (other === undefined) continue;
    const left: IHumanSkinSketch = sketches[part]!;
    // The non-enumerable evaluator is absent on a serialized copy.
    // Differing live evaluators must both run, even for identical samples.
    if (other.profile && !matches(left.profile, other.profile)) continue;
    if (!matches(left, other)) continue;
    independent ??= { ...sketches };
    delete independent[name];
  }
  return independent ?? sketches;
}
