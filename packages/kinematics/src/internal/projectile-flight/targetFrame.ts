import type {
  IAutoMovieCompilerFinding,
  IAutoMovieMotionFrameTarget as Target,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import { resolveFrame } from "../human-action/resolveFrame";
import { motionFailure } from "../motion/motionFailure";
import { retainedPropsOf } from "../performance/retainedProps";
import { rigsOf } from "../performance/retainedRigs";
import { sampleProp } from "../performance/sampleProp";
import type { IRelease } from "./IRelease";

/**
 * Place a target that a release names, at the instant that needs it.
 *
 * @param releases The props whose own flight begins at a known second. A target
 *   on one of them has no place after that.
 */
export function targetFrame(
  { row, time }: Pick<IRelease, "row" | "time">,
  reader: Reader,
  releases: ReadonlyMap<string, Pick<IRelease, "time">>,
  target: Target,
  filmSecond: number,
  path: readonly string[],
): IAutoMovieResult<Frame, IAutoMovieCompilerFinding, null> {
  type FrameResult = IAutoMovieResult<Frame, IAutoMovieCompilerFinding, null>;
  if (target.type === "world") return { success: true, value: structuredClone(target.transform) };
  const instant: Reader.IInstant = filmSecond === time ? { filmSecond, side: "left" } : { filmSecond };
  const sample: ReturnType<Reader["read"]> = reader.read(instant);
  if (!sample.success) return sample;
  const pose: Reader.ISample = sample.value;
  const actors: readonly Reader.ISubject[] = pose.performers;
  const actor: Reader.ISubject | undefined = actors.find((item) => item.id === row.performer);
  if (!actor) return motionFailure("motion.flight", "reference", row.performer,
    "the acting performer at the target instant", "No actor owns the requested frame.", path);
  function locate(id: string, name?: string): FrameResult {
    const other: Pick<IRelease, "time"> | undefined = releases.get(id);
    if (other && (other.time < filmSecond || (other.time === filmSecond && instant.side !== "left")))
      return motionFailure("motion.flight", "conflict", id, "an independent target",
        "The target frame depends on an unresolved flight.", path);
    const owner: Reader.ISubject | undefined = actors.find((item) => item.id === id);
    if (!owner) {
      const result: ReturnType<typeof sampleProp> = sampleProp(reader, pose, instant, id, name);
      if (result && "rotation" in result) return { success: true, value: result };
    } else {
      const value: Frame | undefined = name === undefined ? owner.root
        : retainedPropsOf(reader)?.carrier?.(id, name, instant, owner);
      if (value) return { success: true, value };
    }
    return motionFailure("motion.flight", "reference", name ?? id, "an oriented target frame",
      "The target has no retained world frame at the required instant.", path);
  }
  return resolveFrame(actor, target, locate, rigsOf(reader), retainedPropsOf(reader));
}
