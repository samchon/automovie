import type { IAutoMovieCompilerLocation, IAutoMovieModelDeclaration } from "@automovie/interface";
import { createGolfTeeArchetype } from "../../../internal/sport-implements/createGolfTeeArchetype";

/** The exposed portion of a planted golf tee. */
export namespace AutoMovieArchetypeGolfTee {
  /**
   * Build a round stem and a shallow seat that supports the ball above the turf.
   * The buried part is outside the model. The origin is the turf line.
   *
   * @param params The scene id and any fixed seat height.
   * @param seed Supply a seed for any unfixed choices or measurements.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeGolfTee.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<"seat", AutoMovieArchetypeGolfTee.Dimension> {
    return createGolfTeeArchetype(params, seed);
  }

  /** The seat height above the turf in metres and compiler-derived wood mass in kilograms. */
  export type Dimension = "height" | "mass";

  /** Exposed tee dimensions and identity. */
  export interface IParams {
    location: IAutoMovieCompilerLocation;
    /** Wood density in kilograms per cubic metre. */
    density: number;
    height: number;
    /** A unique prop id. */
    id?: string;

  }
}
