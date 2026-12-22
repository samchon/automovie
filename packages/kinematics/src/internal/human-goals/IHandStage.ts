import type {
  IAutoMovieCompilerFinding,
  IAutoMovieHumanLimbGoal,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IBodyFreedom } from "../body-solve/IBodyFreedom";

export interface IHandStage {
  readonly start: number;
  readonly end: number;
  readonly contact: IAutoMovieHumanLimbGoal["contact"];
  readonly limits: IAutoMovieHumanLimbGoal["limits"];
  readonly touch?: true;
  readonly fixed?: IAutoMovieRigidTransform;
  /** Parallel passage through a measured opening, before and after a closed trace. */
  readonly passage?: { edge: IAutoMovieRigidTransform; above: IAutoMovieRigidTransform };
  /** Wrist-relative working frame for a rigid stroke. */
  readonly material?: IAutoMovieRigidTransform;
  /** What the contact lets the hand choose, in the wrist's own frame. The body solve chooses it. */
  readonly free?: readonly IBodyFreedom.IMotion[];
  /** How bent the arm has to stay while it holds. */
  readonly margin?: { type: "share"; share: number } | { type: "bend"; least: number };
  readonly independent?: (instant: Reader.IInstant) => ReturnType<IHandStage["wrist"]>;
  wrist(
    instant: Reader.IInstant,
    owner: Reader.ISubject,
    returningStroke?: boolean,
  ): IAutoMovieResult<IAutoMovieRigidTransform, IAutoMovieCompilerFinding, null>;
}
