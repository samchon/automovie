import type {
  IAutoMovieModel,
  IAutoMovieOperationState,
  IAutoMovieSubjectBox,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { IBuildingFill } from "../buildings/IBuildingFill";
import type { IBuildingLeaf } from "../buildings/IBuildingLeaf";

/** A lift's car about the middle of its sill, `+Y` up and `+Z` out of it. */
export interface ILiftCar {
  /** What its doors leave in place. */
  readonly fixed: IAutoMovieModel;

  /** What its doors move, each after the one that carries it. */
  readonly leaves: readonly IBuildingLeaf[];

  /** What a body passes of its doorway. */
  readonly clear: IBuildingFill.IClear;

  /** The travels of its doors closed and open. */
  readonly states: Readonly<
    Record<"closed" | "open", IAutoMovieOperationState>
  >;

  /** The box about it with its doors closed and with them open. */
  readonly box: IAutoMovieSubjectBox;

  /** Its joints and sites with its doors closed or open. */
  readonly sites: (
    state: "closed" | "open",
  ) => ReadonlyMap<string, IAutoMovieTransform>;
}
