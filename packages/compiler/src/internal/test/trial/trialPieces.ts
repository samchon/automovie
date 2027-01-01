import type { ITrialReader } from "./ITrialReader";

/** Raw scalar pieces and their one-sided differences at the joins around a failed sample. */
export function trialPieces(reader: ITrialReader, id: string, second: number, names: readonly string[]): unknown[] {
  const { motion } = reader.compiled;
  const body = motion.bodies.find((item) => item.id === id);
  if (!body) return [];
  return names.map((name) => {
    const index = body.rig.coordinates.findIndex(({ of, axis }) => of + "." + axis === name);
    const slot = body.coordinates[index];
    const curve = slot === undefined ? undefined : motion.curves[slot];
    if (curve?.kind !== "scalar") return { name, slot };
    const { times, coefficients, repeats, terminal } = curve;
    const end = times.length - 1;
    const duration = times[end]! - times[0]!;
    const pass = repeats ? Math.max(0, Math.min(repeats.count - 1, Math.floor((second - times[0]!) / duration))) : 0;
    const local = second - pass * duration;
    const next = times.findIndex((time) => time > local);
    const at = next < 0 ? end - 1 : Math.max(0, next - 1);
    const pieces = [];
    for (let i = Math.max(0, at - 1); i < Math.min(end, at + 2); ++i) {
      const from = times[i]!;
      const to = times[i + 1]!;
      const u = to - from;
      const k = Array.from(coefficients.subarray(4 * i, 4 * i + 4));
      const value = k[0]! + u * (k[1]! + u * (k[2]! + u * k[3]!));
      const rate = k[1]! + u * (2 * k[2]! + u * 3 * k[3]!);
      const right = 4 * (i + 1);
      pieces.push({ from, to, k, value, rate, delta: i + 1 === end ? undefined :
        [coefficients[right]! - value, coefficients[right + 1]! - rate] });
    }
    return { name, slot, second, pass, local, pieces, repeats, terminal };
  });
}
