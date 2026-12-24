import type {
  AutoMovieHumanoidBone,
  IAutoMoviePerformanceReader,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { prepareRootTracks } from "../performance/prepareRootTracks";

export interface IGroupTrack {
  readonly id: string;
  sample(
    instant: IAutoMoviePerformanceReader.IInstant,
    offset?: IAutoMovieVector3,
  ): ReturnType<ReturnType<typeof prepareRootTracks>["sample"]>;
  readonly groupMotion: {
    readonly times: readonly number[];
    readonly speed: number;
    readonly spin: number;
    readonly joints: ReadonlyMap<AutoMovieHumanoidBone, number>;
  } | null;
}
