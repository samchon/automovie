import type { IAutoMovieGltfInspection } from "../../model/IAutoMovieGltfInspection";
import { ImportFault } from "./ImportFault";

/**
 * Reads one part of a file, or goes on without it.
 *
 * Only an {@link ImportFault} is taken. Any other error is one of the program and
 * passes through.
 *
 * @param read Reads the part.
 * @param fallback What stands for a part that cannot be used.
 * @param consequence How the file was read instead, as one sentence of the finding.
 */
export function takePart<Value, Fallback>(
  findings: IAutoMovieGltfInspection.IFinding[],
  read: () => Value,
  fallback: Fallback,
  consequence: string,
): Value | Fallback {
  try {
    return read();
  } catch (error) {
    if (!(error instanceof ImportFault)) throw error;
    findings.push({
      path: error.path,
      reason: `${error.reason} ${consequence}`,
    });
    return fallback;
  }
}
