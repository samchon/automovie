import type { IPasses } from "../leg-solving/IPasses";

/** Tell findings that name no place of their own at one place of the staging. */
export function tellAt(
  { tell }: Pick<IPasses, "tell">,
  segments: readonly (string | number)[],
): IPasses["tell"] {
  return (finding) => tell(
    finding.segments.length === 0 ? { ...finding, segments } : finding,
  );
}
