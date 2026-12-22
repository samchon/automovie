import type {
  IAutoMovieCompilerFinding,
  IAutoMovieMotionSample,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
} from "@automovie/interface";

import { findGazeShifts } from "../human-face/findGazeShifts";
import { prepareFace } from "../human-face/prepareFace";
import { carryLayers } from "../human-layers/carryLayers";
import type { prepareAdditions } from "../human-layers/prepareAdditions";
import { prepareFaceSeen } from "../human-layers/prepareFaceSeen";
import { prepareHumanLayers } from "../human-layers/prepareHumanLayers";
import { motionFailure } from "../motion/motionFailure";
import { bindReferences } from "./bindReferences";
import type { IKinematicBinding } from "./IKinematicBinding";
import type { IPerformanceSnapshot } from "./IPerformanceSnapshot";
import { prepareActorReads } from "./prepareActorReads";
import { settleBodies } from "./settleBodies";

/**
 * Bind every goal of a performance, solve the bodies that answer for them and
 * show the result.
 *
 * @returns The reader. With an error it shows the performance without the
 *   actions that were refused, or is null where nothing can be shown.
 */
export function bindKinematicReader(
  snapshot: IPerformanceSnapshot,
  demand: Reader.IRequest,
  binding: IKinematicBinding,
): IAutoMovieResult<Reader, IAutoMovieCompilerFinding, Reader | null> {
  const { rigs, measured } = binding;
  const { interval } = snapshot.timing;
  const errors: IAutoMovieCompilerFinding[] = [];
  const reads = prepareActorReads(binding);
  const reference = (id: string, instant: Reader.IInstant): Reader.ISubject | null => reads.base(id, instant) ?? null;
  // The face moves no bone. It joins the published sample alone.
  const faces = new Map<string, (second: number) => Omit<IAutoMovieMotionSample, "pose">>();
  // A blink follows the gaze. One that follows what a body carries is known once the bodies are settled.
  const waiting: ReadonlySet<string> = new Set(snapshot.timing.humans?.flatMap(({ row, parts }) =>
    parts.some((part) => part.type === "lookAt" && binding.pending.has(part)) ? [row.performer] : []));
  function face(late: boolean, read: typeof reference): IAutoMovieCompilerFinding[] {
    return (snapshot.faces ?? []).filter(({ performer }) => waiting.has(performer) === late).flatMap((source) => {
      const made = prepareFace(source, interval, findGazeShifts(source, interval, (instant) => read(source.performer, instant)));
      if (made.success) faces.set(source.performer, made.value);
      return made.success ? [] : [...made.errors];
    });
  }
  errors.push(...face(false, reference));
  const seen = prepareFaceSeen(rigs, reference);
  const layers = new Map<string, Pick<prepareAdditions.IProps, "layers" | "led">>();
  for (const [performer, worn] of snapshot.additions ?? []) {
    const built = prepareHumanLayers({ performer, ...worn, seen, interval });
    if (!built.success) {
      errors.push(...built.errors);
      continue;
    }
    if (!built.value.length) continue;
    const carried = measured?.(performer)
      ? carryLayers(performer, built.value, new Set(rigs.get(performer)?.skeleton?.bones.map(({ bone }) => bone)))
      : motionFailure("motion.layer", "service", performer, "a measured human body",
        `The body of ${performer} has no measured mass to carry a layer.`, ["performers", performer, "layers"]);
    if (carried.success) layers.set(performer, { layers: carried.value, led: worn.led });
    else errors.push(...carried.errors);
  }
  const bound = bindReferences({ snapshot, demand, binding, reads, faces });
  if (!bound.success) return { success: false, value: null, errors: [...errors, ...bound.errors] };
  errors.push(...bound.value.refusals.flatMap((refusal) => refusal.errors));
  const settled = settleBodies({ references: bound.value.value, binding, reads, layers,
    face: (read) => face(true, read) });
  if (!settled.success) errors.push(...settled.errors);
  // Actions that are refused together share one finding.
  return errors.length ? { success: false, value: settled.value, errors: [...new Set(errors)] } : settled;
}
