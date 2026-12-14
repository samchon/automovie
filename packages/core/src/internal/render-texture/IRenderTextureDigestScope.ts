import type { IAutoMovieRenderTextureSource } from "@automovie/interface";

export interface IRenderTextureDigestScope {
  owner: string;
  sources: readonly IAutoMovieRenderTextureSource[];
  environmentTexture: IAutoMovieRenderTextureSource | undefined;
}
