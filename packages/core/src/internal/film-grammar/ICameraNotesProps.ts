import { IAutoMovieCamera, IAutoMovieShot } from "@automovie/interface";

import type { IPerformer } from "./IPerformer";

export interface ICameraNotesProps {
  beat: string;
  shot: IAutoMovieShot;
  camera: IAutoMovieCamera;
  performers: readonly IPerformer[];
  times: readonly number[];
  aspect: number;
  silhouetteRadius: number;
}
