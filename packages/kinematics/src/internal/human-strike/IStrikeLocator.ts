import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanSide,
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanCustody,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

export interface IStrikeLocator {
  readonly row: Reader.IAction;
  readonly tool?: IAutoMovieMotionHumanCustody.ITool;
  readonly struck?: IAutoMovieMotionFrameTarget;
  readonly contact?: number;
  // Compose the fitted terminal bone with frame for the displayed material.
  // The outward normal is local +Y, or +Z for a thrust along a shaft.
  // Velocity is the planned incoming tangent in world m/s, before fitting.
  readonly point?: {
    readonly bone: AutoMovieHumanoidBone;
    /** Null for a blow that the trunk carries. */
    readonly side: AutoMovieHumanSide | null;
    readonly effector: IAutoMovieMotionHumanEffector;
    readonly frame: IAutoMovieRigidTransform;
    readonly axis: "y" | "z";
    readonly velocity: IAutoMovieVector3;
  };
  readonly taken?: true;
}
