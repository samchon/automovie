import type {
  IAutoMovieFluidSpray,
  IAutoMovieWaterSurfaceGerstner,
  IAutoMovieWaterSurfaceSea,
} from "@automovie/interface";

/** A named water law applied to the footprint of a placed pool surface. */
export type IPlaygroundWaterLaw =
  | {
      name: "AutoMovieMotionWave.ocean";
      subject: string;
      params: IAutoMovieWaterSurfaceGerstner | IAutoMovieWaterSurfaceSea;
    }
  | {
      name: "AutoMovieMotionWave.spray";
      subject: string;
      params: Omit<IAutoMovieFluidSpray, "column" | "row">;
    }
  | {
      name: "AutoMovieMotionSail.prepareWake";
      subject: string;
      params: { hull: string; speed: number; height: number };
    };
