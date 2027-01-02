import type {
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import type { IBearingQuestion } from "./IBearingQuestion";
import type { IBoundedSupportSolver } from "./IBoundedSupportSolver";
import type { ILoadRegion } from "./ILoadRegion";
import { refuseMass } from "./refuseMass";

/**
 * Reject excluded static support equilibrium and contact-wrench solving in Kinematics.
 */
export function measureMassSupport(
  _props: AutoMovieKinematicsMassSupport.IProps,
  _prepareSearch?: IBoundedSupportSolver["search"],
  _witnesses: boolean = true,
  _round?: (question: IBearingQuestion) => ILoadRegion,
): IAutoMovieStagingResult<AutoMovieKinematicsMassSupport.ISupport> {
  return refuseMass(
    SERVICE,
    "uncalculated",
    null,
    "Pure kinematic geometry without equilibrium simulation",
    "Static support equilibrium and mass contact-wrench solving are excluded from Kinematics.",
    "Use authored poses, curves, targets, and attachments instead of mass-support equilibrium.",
  );
}

type Borders = Pick<ILoadRegion, "bears" | "sides">;
type Defer<Later> = (
  read: () => AutoMovieKinematicsMassSupport.ISupport["edges"],
  origin: IAutoMovieVector3,
) => Later | undefined;

export namespace measureMassSupport {
  export interface IRoundSides {
    readonly read: (question: IBearingQuestion) => Borders;
  }

  /** Reject excluded support-border solving in Kinematics. */
  export function edges<Later extends () => unknown = never>(
    _props: AutoMovieKinematicsMassSupport.IProps & { readonly loads: false },
    _prepareSearch?: IBoundedSupportSolver["search"],
    _round?: IRoundSides,
    _defer?: Defer<Later>,
  ): IAutoMovieStagingResult<Pick<AutoMovieKinematicsMassSupport.ISupport, "edges">> | Later {
    return refuseMass(
      SERVICE,
      "uncalculated",
      null,
      "Pure kinematic geometry without equilibrium simulation",
      "Static support equilibrium and mass contact-wrench solving are excluded from Kinematics.",
      "Use authored poses, curves, targets, and attachments instead of mass-support equilibrium.",
    );
  }
}

const SERVICE = "AutoMovieKinematicsMassSupport.measure";
