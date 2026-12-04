import { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { AutoMovieArchetypeRingData } from "../internal/suspended-apparatus/AutoMovieArchetypeRingData";

import {
  createRingArchetype,
} from "../internal/suspended-apparatus/ringOperations";

/** A roped training ring with a canvas and named corner contacts. */
export namespace AutoMovieArchetypeRing {
  /**
   * A boxing or kickboxing ring: a square raised platform with a corner post at
   * each corner and ropes along its four sides.
   *
   * The platform stands on the floor centred over the origin, its square along
   * `X` and `Z`. `canvas` is the floor inside the ropes; each side's top rope
   * (`northRope` along `+Z`'s side, `southRope`, `eastRope` along `+X`'s,
   * `westRope`) is a bar a fighter leans on or a hand takes, its `+Y` toward
   * the ring's middle; `corner<n>` is the top of each post, counted round from
   * `+X +Z`.
   *
   * @param params Any dimension the author fixes.
   * @param seed The seed that draws every dimension left free inside its band;
   *   absent, each takes the middle of its band.
   * @returns The ring.
   * @throws {AutoMovieArchetypeRefusal} For a fixed dimension outside its band.
   */
  export function create(
    params: AutoMovieArchetypeRing.IParams | undefined = undefined,
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeRing.Affordance,
    AutoMovieArchetypeRing.Dimension
  > {
    return createRingArchetype(params, seed);
  }

  /** The apron beyond the ropes on each side, metres: the AIBA guide's 85 cm. */
  export const APRON: number = 0.85;

  /** The posts' diameter, metres: an estimate. */
  export const POST: number = 0.1;

  /** The ropes' thickness, metres: the AIBA guide's 4 cm, without the cover. */
  export const ROPE: number = 0.04;

  /** The ropes on each side: the AIBA guide's four. */
  export const ROPES: number = 4;

  /**
   * The ropes' heights above the canvas, metres: the AIBA guide's 40, 70, 100
   * and 130 cm, scaled with the drawn top rope.
   */
  export const LEVELS: readonly number[] = [0.4, 0.7, 1, 1.3];

  /**
   * The affordance ids:
   *
   * - `canvas`: the floor inside the ropes, facing up.
   * - `northRope`, `southRope`, `eastRope`, `westRope`: each side's top rope, a
   *   bar, `+Y` toward the middle.
   * - `corner1` to `corner4`: the posts' tops, counted round from `+X +Z`.
   */
  export type Affordance =
    | "canvas"
    | "northRope"
    | "southRope"
    | "eastRope"
    | "westRope"
    | "corner1"
    | "corner2"
    | "corner3"
    | "corner4";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `size`: the square inside the ropes.
   * - `platform`: the canvas's height above the floor.
   * - `topRope`: the top rope above the canvas.
   * - `mass`: kilograms.
   */
  export type Dimension = "size" | "platform" | "topRope" | "mass";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    size: "m",
    platform: "m",
    topRope: "m",
    mass: "kg",
  };

  /** The parameters: any free dimension fixed to a value inside its band. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** The model's id, unique in a scene; `ring` when absent. */
    id?: string;
  }

  /** The band of each free dimension. */
  export const BANDS: Readonly<Record<Dimension, IAutoMovieArchetypeBand>> = {
    size: AutoMovieArchetypeBand.metres(
      6.1,
      6.1,
      `${AutoMovieArchetypeRingData.AIBA}, canvas: 6.10 m square inside the line of the ropes`,
    ),
    platform: AutoMovieArchetypeBand.metres(
      1,
      1,
      `${AutoMovieArchetypeRingData.AIBA}, poles: 230 cm in all and 130 cm above the canvas, so the canvas stands 100 cm high`,
    ),
    topRope: AutoMovieArchetypeBand.metres(
      1.3,
      1.3,
      `${AutoMovieArchetypeRingData.AIBA}, ropes: the four at 40, 70, 100 and 130 cm from the canvas`,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      800,
      2000,
      "the AIBA guide states no mass; an estimate",
      true,
    ),
  };
}
