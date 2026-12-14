import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import type { IHumanFrame } from "../human-performance-reading/IHumanFrame";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import { prepareHumanBeneath } from "../reference-frames/prepareHumanBeneath";
import type { HUMAN_PLACEMENT_BASIS } from "./HUMAN_PLACEMENT_BASIS";
import type { IHumanPlacementBasis } from "./IHumanPlacementBasis";
import type { IHumanPlacementBasisContext } from "./IHumanPlacementBasisContext";
import { preparePosedHumanFrame } from "./preparePosedHumanFrame";

/** Publish the carrier only during its dependent fit, including nested partner reads. */
export function prepareHumanPlacementBasis(
  self: IHumanPerformanceState,
  person: IAutoMovieMotionHumanSegment.IPerson,
): NonNullable<IHumanPlacementBasisContext[typeof HUMAN_PLACEMENT_BASIS]> {
  return function publish<T>(
    context: IAutoMovieMotionHumanActionContext,
    duration: number,
    fit: (borrowed: () => boolean) => T,
  ): T {
    const start: number = context.offset;
    const read: ReturnType<typeof prepareHumanBeneath> = prepareHumanBeneath(
      context,
      duration,
      ["root", "trunk", "head"],
    );
    const posed: ReturnType<typeof preparePosedHumanFrame> = preparePosedHumanFrame(
      context.body,
    );
    const basis: IHumanPlacementBasis = {
      person,
      previous: self.basis,
      start,
      end: start + duration,
      borrowed: false,
      read(time: number): IHumanFrame {
        const posture: IAutoMovieMotionHumanPosture = read(time - start);
        return { time, posture, pose: posed(posture), fits: undefined };
      },
    };
    self.basis = basis;
    try {
      return fit((): boolean => basis.borrowed);
    } finally {
      if (basis.previous === undefined) delete self.basis;
      else self.basis = basis.previous;
    }
  };
}
