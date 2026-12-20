import type { AutoMovieHumanoidBone } from "@automovie/interface";

import type { prepareRootTracks } from "../performance/prepareRootTracks";

export interface IGroupTrack extends Pick<ReturnType<typeof prepareRootTracks>, "id" | "sample"> {
  readonly groupMotion: {
    readonly times: readonly number[];
    readonly speed: number;
    readonly spin: number;
    readonly joints: ReadonlyMap<AutoMovieHumanoidBone, number>;
  } | null;
}
