import { AutoMovieGeometryPopulationRuntime } from "@automovie/geometry";
import type { IAutoMovieModel } from "@automovie/interface";

/**
 * Read what a crowd needs to know of a model at rest beside its drawing.
 *
 * Neither value depends on who shows the model, so one reading serves every crowd.
 */
export function measurePopulationModel({
  key,
  model,
}: measurePopulationModel.IInput): measurePopulationModel.IMeasured {
  // Without a surface to measure the radius stays zero, and the inventory tells it.
  const { lod: [level], projectionRadius: radius } =
    AutoMovieGeometryPopulationRuntime.compiledPopulationRepresentation(
      { model: key, tiers: [], models: new Map([[key, model]]), projectionRadii: new Map() },
      (): void => {},
    );
  return { digest: level!.modelDigest, radius };
}

export namespace measurePopulationModel {
  export interface IInput {
    /** Content key of the publication that the model is the rest product of. */
    readonly key: string;
    readonly model: IAutoMovieModel;
  }

  export interface IMeasured {
    /** Digest of its content as a level of a compiled population. */
    readonly digest: string;

    /** Reach of its surface from the root, metres; 0 where there is none to measure. */
    readonly radius: number;
  }
}
