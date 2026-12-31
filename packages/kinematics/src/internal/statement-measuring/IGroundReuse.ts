import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameDerived,
  IAutoMovieResolvedPose,
} from "@automovie/interface";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import type { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";
import type { IFrameScene } from "../frame-reading/IFrameScene";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { prepareWeights } from "../tree-sweep/prepareWeights";
import type { IMeasuringGround } from "./IMeasuringGround";
import type { IMeasuringScene } from "./IMeasuringScene";
import type { askStatement } from "./askStatement";
import type { prepareRelations } from "./prepareRelations";
import type { sweepBodies } from "./sweepBodies";

/** Owned by one immutable play or statement sweep. */
export interface IGroundReuse {
  staging: AutoMovieKinematicsStatementMeasuring.IProps["staging"] | undefined;
  questions?: askStatement.IPlans;
  relations?: ReturnType<typeof prepareRelations>;
  clearance?: IMeasuringGround["clearance"];
  measuredPairs?: {
    readonly selection: IMeasuringScene.ISelection;
    readonly bodies: NonNullable<IMeasuringGround["sweepPlan"]>["bodies"];
  };
  sweeps?: Map<IAutoMovieResolvedPose, {
    readonly frames: readonly IAutoMovieResolvedFrame[];
    readonly swept: ReturnType<typeof sweepBodies>;
  }>;
  projectedFrames: readonly IAutoMovieResolvedFrameDerived[] | undefined;
  bodiesWithLines: IFrameScene["bodies"] | undefined;

  /** What the links of a rig weigh. It goes on with another staging, because it hangs on the rig alone. */
  readonly weigh: ReturnType<typeof prepareWeights>;
  keptCache: {
    readonly propsKept: AutoMovieKinematicsStatementMeasuring.IProps["kept"];
    readonly frames: readonly IAutoMovieResolvedFrame[];
    readonly needed: Map<number, IAutoMovieResolvedFrame[]> | null;
    readonly kept: Map<number, IMeasuringScene>;
    readonly heldStays: readonly AutoMovieKinematicsFrameReading.IKept[];
    readonly heldFindings: readonly StagedFinding[];
    readonly sweepBodies: readonly (IMeasuringGround.ISweepBody | undefined)[];
  } | undefined;
}
