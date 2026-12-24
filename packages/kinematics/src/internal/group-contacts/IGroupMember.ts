import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieEnvironmentCollisionShape,
  IAutoMoviePhysicalShape,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IRig } from "../performance/retainedRigs";
import type { IGroupTrack } from "./IGroupTrack";

export interface IGroupMember {
  readonly index: number;
  readonly id: string;
  readonly rig: IRig;
  readonly entry: ReturnType<IGroupTrack["sample"]>;
  readonly start: number;
  readonly times: readonly number[];
  readonly solids: readonly {
    readonly index: number;
    readonly bone: Bone;
    readonly shape: IAutoMovieEnvironmentCollisionShape;
    readonly physical: IAutoMoviePhysicalShape;
    readonly speed: number;
  }[];
  readonly rates: (
    bone: Bone,
    radius: number,
  ) => { speed: number; spin: number } | null;
  readonly sample: (time: number) => ReturnType<IGroupTrack["sample"]>;
  offset: IAutoMovieVector3;
}
