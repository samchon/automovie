import { IAutoMovieRenderTargetSettings } from "@automovie/interface";

export interface ISealRenderTargetSettings {
  shadowType: "pcf" | "vsm" | "none";
  width: number;
  height: number;
  pixelRatio: number;
  shadows: boolean;
  toneMapping: IAutoMovieRenderTargetSettings["toneMapping"];
  exposure: number;
}
