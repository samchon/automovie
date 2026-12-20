import type { IAutoMovieModelDeclaration, IAutoMovieCompilerLocation } from "@automovie/interface";
import type { WornPropDrawDimension } from "../../../internal/wearable-geometry/WornPropDrawDimension";
import { createCyclingHelmetArchetype } from "../../../internal/wearable-geometry/createCyclingHelmetArchetype";

/** Constructs a cycling helmet with side holds and a crown seat. */
export namespace AutoMovieArchetypeCyclingHelmet {
  /**
   * Build a cycling helmet with its rim at model Y zero and front along `+Z`.
   *
   * The helmet is held by its sides. The `hold` faces out of the right side
   * wall (`-X`), 0.6 of the height up where the wall turns toward the crown: a
   * power grasp with the palm on the shell's outside and the fingers up the
   * wall over the dome, which lifts and carries it. The `brace` mirrors it on the left wall (`+X`), where the
   * second hand takes it to put it on with both hands. The `wear` socket faces
   * down from the inside crown, 0.02 metres below the shell top.
   *
   * @param params Source and measured dimensions for this item.
   * @param seed Stream for remaining catalogue measurements.
   * @returns A declaration with grip and wearing sites.
   */
  export function create(
    params: IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<Affordance, Dimension> {
    return createCyclingHelmetArchetype(params, seed);
  }

  /** The optional scene ID and any fixed shell dimension or mass. */

  /** Side `hold` and `brace`, and the downward crown `wear` socket. */
  export type Affordance = "hold" | "brace" | "wear";

  /**
   * Shell width along X, front-to-back depth along Z and height along Y in
   * metres. Mass is in kilograms.
   */
  export type Dimension = WornPropDrawDimension;

  /** Spans in metres, mass in kilograms and any grip share relative to height. */
  export interface IParams {
    location: IAutoMovieCompilerLocation;
    id?: string;
    width: number;
    height: number;
    depth: number;
    mass: number;
    thickness: number;
    holdShare: number;
  }
}
