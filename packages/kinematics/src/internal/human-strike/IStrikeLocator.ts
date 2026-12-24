import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanEffector,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
  IAutoMoviePerformanceReader as Reader,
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
    readonly side: AutoMovieHumanSide;
    readonly effector: IAutoMovieMotionHumanEffector;
    readonly frame: IAutoMovieRigidTransform;
    readonly axis: "y" | "z";
    readonly velocity: IAutoMovieVector3;
  };
  readonly taken?: true;
}
