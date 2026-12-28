import type {
  AutoMovieStagingReportPart,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerQueryContext,
  IAutoMovieStaging,
} from "@automovie/interface";
import type { AutoMovieKinematicsStagingPlaying as Playing } from "@automovie/kinematics";

import type { IPartModelQueries } from "./IPartModelQueries";
import { nameStagedControls } from "./nameStagedControls";
import { stagedControlModels } from "./stagedControlModels";
import { toRelativePartFinding } from "./toRelativePartFinding";

/** Bind just the coordinates requested after playback. Never sample a private joint by its rig name. */
export function resolveStagedReport(
  context: IAutoMovieCompilerQueryContext,
  staging: IAutoMovieStaging,
  asked: readonly AutoMovieStagingReportPart[],
  open: () => IPartModelQueries,
): {
  readonly requests: readonly AutoMovieStagingReportPart[];
  restore(answer: Playing.IReported): Playing.IReported;
} | undefined {
  let selected: Set<string> | undefined;
  for (const part of asked)
    if (typeof part === "object" && part.type === "coordinate-sampling")
      (selected ??= new Set()).add(part.coordinate.body);
  if (!selected) return undefined;
  const models = stagedControlModels(context, staging, open, selected);
  if (!models.size) return undefined;
  const errors: IAutoMovieCompilerFinding<"unsupported" | "reference">[] = [];
  const requests: AutoMovieStagingReportPart[] = [];
  let indices: number[] | undefined;
  for (const [index, part] of asked.entries()) {
    if (typeof part === "object" && part.type === "coordinate-sampling" && models.has(part.coordinate.body)) {
      const before = errors.length;
      const coordinate = nameStagedControls(part.coordinate, models, errors, ["report", index, "coordinate"]);
      if (errors.length > before) {
        indices ??= requests.map((_, i) => i);
        continue;
      }
      requests.push({ ...part, coordinate });
    } else requests.push(part);
    indices?.push(index);
  }
  return {
    requests,
    restore({ report, findings }) {
      const positions = indices;
      if (!positions) return { report: { ...report, asked }, findings };
      // A stretch can produce several samples. Restore each occurrence, including contact warnings.
      const samples = report.samples?.map((row) => ({ ...row, request: positions[row.request]! }));
      return {
        report: { ...report, asked, ...(samples && { samples }) },
        findings: [
          ...errors.map(toRelativePartFinding),
          ...findings.map((one) => {
            const [field, at, ...tail] = one.segments;
            return field === "report" && typeof at === "number"
              ? { ...one, segments: [field, positions[at]!, ...tail] }
              : one;
          }),
        ],
      };
    },
  };
}
