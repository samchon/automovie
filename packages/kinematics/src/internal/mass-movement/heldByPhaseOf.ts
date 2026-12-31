import type { IAutoMovieResolvedSchedule, IAutoMovieResolvedStaging } from "@automovie/interface";
import { AutoMovieKinematicsHolderReading } from "../../services/AutoMovieKinematicsHolderReading";

/** Group holder readings by phase, keeping a failed reading distinct from an empty phase. */
export function heldByPhaseOf(
  staging: IAutoMovieResolvedStaging,
  schedule: IAutoMovieResolvedSchedule,
): ReadonlyMap<number, readonly AutoMovieKinematicsHolderReading.IHeld[]> | null {
  const held = AutoMovieKinematicsHolderReading.read({ staging, schedule });
  let byPhase: Map<number, AutoMovieKinematicsHolderReading.IHeld[]> | null = null;
  if (held.success) {
    byPhase = new Map();
    for (let i: number = 0; i < held.value.length; ++i) {
      const one: AutoMovieKinematicsHolderReading.IHeld = held.value[i]!;
      const list = byPhase.get(one.phase);
      if (list !== undefined) list.push(one);
      else byPhase.set(one.phase, [one]);
    }
  }
  return byPhase;
}
