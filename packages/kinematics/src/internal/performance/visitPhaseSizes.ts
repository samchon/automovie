import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionHumanPhases as Phases,
  IAutoMovieMotionHumanPhasesScaled,
} from "@automovie/interface";

import type { IPhaseRequest } from "./IPhaseRequest";

/** Read only the dimensions used by phases without a bound replacement. */
export function visitPhaseSizes(
  sequence: IPhaseRequest["sequence"],
  lengths: Readonly<Partial<Record<string, number>>> | undefined,
  need: (by: IAutoMovieMotionHumanPhasesScaled["by"]) => void,
): void {
  function visit(length?: Context.IData<Phases.Length>): void {
    if (!length || typeof length === "number") return;
    switch (length.type) {
      case "action-tempo":
      case "aimed":
      case "anticipation":
      case "at":
      case "beat":
      case "between":
      case "choice":
      case "cycle":
      case "default":
      case "fault":
      case "latency":
      case "operation":
      case "paced":
      case "parameter":
      case "range":
      case "scattered":
      case "transport": return;
      case "scaled": if (length.duration > 0) need(length.by); break;
      case "longest": length.of.forEach(visit); break;
      case "part": visit(length.of); visit(length.share); break;
      case "split": visit(length.of); visit(length.lead); break;
      case "sided": visit(length.left); visit(length.right); break;
      case "oneFooted": visit(length.then); visit(length.otherwise); break;
      case "reaction": visit(length.movement); break;
      case "film": visit(length.before); break;
      case "until": visit(length.before); visit(length.after); break;
      case "entered": {
        visit(length.otherwise);
        const { interval } = length;
        if (typeof interval === "object" && "limb" in interval) {
          visit(interval.same);
          visit(interval.alternating);
        } else visit(interval);
      }
    }
  }
  for (const { name, length } of sequence.phases)
    if (!lengths || !Object.hasOwn(lengths, name) || lengths[name] === undefined) visit(length);
}
