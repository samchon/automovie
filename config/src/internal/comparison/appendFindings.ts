import { sameContent } from "./sameContent.ts";

/** Keep the first label and original object of each finding, errors before warnings. */
export function appendFindings<Finding>(
  previous: readonly { readonly label: string; readonly finding: Finding }[],
  label: string,
  result: {
    readonly success: boolean;
    readonly errors?: readonly Finding[];
    readonly warnings?: readonly Finding[];
  },
): { readonly label: string; readonly finding: Finding }[] {
  const next = [...previous];
  for (const entries of [result.success ? [] : result.errors, result.warnings])
    for (const finding of entries ?? [])
      if (!next.some((entry) => sameContent(entry.finding, finding)))
        next.push({ label, finding });
  return next;
}
