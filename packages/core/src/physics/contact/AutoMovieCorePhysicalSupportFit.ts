import type {
  IAutoMovieChoosePhysicalSupportFit,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { preparePhysicalSupportFitChoose } from "../../internal/physical-support/preparePhysicalSupportFitChoose";

/** The choice of an admissible support fit by residual and continuity. */
export namespace AutoMovieCorePhysicalSupportFit {
  /**
   * Prepare the choice among support fits from different seeds.
   *
   * A warm seed keeps continuity but can trap later replans; an authored seed
   * restarts each time. A fit whose largest residual meets the tolerance is
   * admissible; among those the one nearest the reference by summed squared
   * joint angle wins, else the smallest residual. Ties keep the earlier
   * candidate, so list the authored-seed fit first.
   */
  export function prepareChoose(
    prepared: Pick<
      IAutoMovieChoosePhysicalSupportFit.IInput<IFit>,
      "tolerance" | "joints"
    >,
  ): <Fit extends IFit>(
    input: Pick<
      IAutoMovieChoosePhysicalSupportFit.IInput<Fit>,
      "candidates" | "reference"
    >,
  ) => Fit {
    return preparePhysicalSupportFitChoose(prepared);
  }

  /** A fitted support candidate. */
  export interface IFit {
    /** The fitted segment targets by segment, world. */
    targets: Readonly<Record<string, IAutoMovieRigidTransform>>;

    /** Each endpoint's residual by bone, metres. */
    residuals: Readonly<Record<string, number>>;
  }
}
