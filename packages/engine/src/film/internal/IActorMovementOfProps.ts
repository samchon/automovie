import { IAutoMovieMotion, IAutoMovieQuaternion } from "@automovie/interface";

export interface IActorMovementOfProps {
  motions: Readonly<Record<string, IAutoMovieMotion>>;
  rotations: ReadonlyMap<string, IAutoMovieQuaternion>;
}
