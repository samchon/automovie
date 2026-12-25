import type { IPasses } from "../leg-solving/IPasses";

/** Each finding once, in the order in which it was told first. */
export function distinctFindings(
  findings: readonly IPasses.IFinding[],
): readonly IPasses.IFinding[] {
  const found: Map<string, IPasses.IFinding> = new Map();
  for (const finding of findings) {
    const name: string = JSON.stringify([
      finding.kind,
      finding.segments,
      finding.reason,
    ]);
    if (!found.has(name)) found.set(name, finding);
  }
  return [...found.values()];
}
