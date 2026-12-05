import type {
  IAutoMovieMotionHumanHeldWork,
  IAutoMovieMotionHumanHeldWorkWork,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/**
 * The tagged movement of a held work, read where the action plans. Untagged
 * works predate the tag; the type gives each movement the others' fields as
 * `never`, so its own field tells them apart. A drive with no articulation
 * and a duration that is not positive leave nothing to perform.
 */
export function admitHeldWork(
  params: IAutoMovieMotionHumanHeldWork.IParams,
): IAutoMovieMotionHumanHeldWorkWork {
  const work: IAutoMovieMotionHumanHeldWorkWork = tagged(params);
  if (
    (work.type === "drive" || work.type === "push") &&
    work.drive.length === 0
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "drive",
      value: "absent",
      feasible: { kind: "alternatives", values: ["drive", "at", "take"] },
      reason:
        "a held work drives an articulation, moves the prop or takes a prop",
      fix: "give drive, at or take",
    });
  if (work.duration <= 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "duration",
      value: work.duration,
      feasible: {
        kind: "range",
        minimum: 0,
        maximum: null,
        unit: "s",
      },
      reason: "a held work needs a positive duration",
      fix: "give the work's duration in seconds",
    });
  return work;
}

/**
 * A saved work under the tag of its movement.
 */
function tagged(
  params: IAutoMovieMotionHumanHeldWork.IParams,
): IAutoMovieMotionHumanHeldWorkWork {
  if (params.type !== undefined) return params;
  if (params.at !== undefined) return { ...params, type: "place" };
  if (params.take !== undefined) return { ...params, type: "take" };
  if (params.push !== undefined) return { ...params, type: "push" };
  return { ...params, type: "drive" };
}
