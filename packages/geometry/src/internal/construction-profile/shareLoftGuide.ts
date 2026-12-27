import type { ILoftLoop } from "./ILoftLoop";

/**
 * Share of a guide's way that a phase of the loop takes, with its first and second
 * derivative by phase: one at the guided knot, and by a quintic step nothing from the
 * neighbouring joined knots on.
 *
 * @param within Tells the side of a corner, as an outline reads it.
 */
export function shareLoftGuide(
  { joint, before, after }: Pick<ILoftLoop.IGuide, "joint" | "before" | "after">, phase: number, within: number,
): [share: number, slope: number, bend: number] {
  const sum: [number, number, number] = [0, 0, 0];
  // A single joint's two sides cover the turn twice and add up to one.
  for (const turn of [-1, 0, 1]) {
    const inside: number = within + turn - joint;
    if (inside < -before || inside > after) continue;
    const ahead: number = inside >= 0 ? after : before;
    const sign: number = inside >= 0 ? -1 : 1;
    const x: number = Math.min(
      1,
      Math.max(0, 1 + (sign * (phase + turn - joint)) / ahead),
    );
    sum[0] += x * x * x * (x * (6 * x - 15) + 10);
    sum[1] += (sign / ahead) * 30 * x * x * (x - 1) * (x - 1);
    sum[2] += (60 * x * (x * (2 * x - 3) + 1)) / (ahead * ahead);
  }
  return sum;
}
