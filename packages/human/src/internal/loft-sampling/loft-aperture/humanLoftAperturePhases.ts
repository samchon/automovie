/** Split each landmark interval without increasing the previous angular pitch. */
export function humanLoftAperturePhases(samples: number, landmarks: readonly number[] = []): number[] {
  const turn: number = 2 * Math.PI;
  const cuts = new Set<number>([0, turn]);
  for (const phase of landmarks) {
    if (!Number.isFinite(phase)) throw new Error("Lid landmark phases must be finite");
    const remainder: number = phase % turn;
    cuts.add(remainder < 0 ? remainder + turn : remainder);
  }
  const ordered = [...cuts].sort((a, b) => a - b);
  const phases: number[] = [];
  for (let i: number = 1; i < ordered.length; i++) {
    const start: number = ordered[i - 1]!;
    const span: number = ordered[i]! - start;
    const count: number = Math.ceil(span * samples / turn);
    for (let k: number = 0; k < count; k++) phases.push(start + (span * k) / count);
  }
  return phases;
}
