import type {
  IAutoMovieStagingCompilation,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { refuseStored } from "./refuseStored";

/**
 * Test that the report belongs to the motion beside it.
 *
 * The motion was tested when it was written, and the digest of the stored bytes tells that nothing
 * changed since, so neither is tested again here.
 */
export function checkCompilation(
  compilation: IAutoMovieStagingCompilation,
  producer: string,
): IAutoMovieStagingResult<IAutoMovieStagingCompilation> {
  const { motion, report } = compilation;
  const errors: ReturnType<typeof refuseStored>["errors"][number][] = [];
  for (const [field, value, own] of [
    ["motion", report.motion, motion.digest],
    ["staging", report.staging, motion.staging],
  ] as const)
    if (value !== own)
      errors.push(...refuseStored({
        producer,
        kind: "damaged",
        segments: ["report", field],
        value,
        expected: `The motion's own ${own}`,
        reason: `The report belongs to another ${field} than the motion beside it.`,
        fix: "Give the motion and the report of one compilation.",
      }).errors);
  return errors.length
    ? { success: false, value: null, errors }
    : { success: true, value: compilation };
}
