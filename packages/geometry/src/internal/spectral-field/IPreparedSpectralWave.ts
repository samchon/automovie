import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieGeometrySpectralField } from "../../random/AutoMovieGeometrySpectralField";

export interface IPreparedSpectralWave extends AutoMovieGeometrySpectralField.IWave {
  direction: IAutoMovieVector3;
}
