import type { IAutoMovieCompiledModel } from "@automovie/interface";

type Triple = readonly [x: number, y: number, z: number];

/** What a part has to give, worked out by hand from its sizes. */
export interface IWorkedPart {
  /** Kilograms. */
  readonly mass: number;

  /** Center of mass at rest, metres. */
  readonly center?: Triple;

  /** Moments and products about the center of mass, kg m². */
  readonly inertia?: Partial<IAutoMovieCompiledModel.IInertia>;

  /** Where sites stand at rest, metres, and the unit direction in which each looks out. */
  readonly sites: Readonly<Record<string, { readonly at: Triple; readonly out: Triple }>>;
}
