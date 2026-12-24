import type { clipFinding } from "./clipFinding";

/** Take a finding about a request. Without a severity it is an error. */
export type ClipFindingReport = (
  finding: Parameters<typeof clipFinding>[1],
  severity?: Parameters<typeof clipFinding>[0],
) => void;
