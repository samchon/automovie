import type { IAutoMovieCompilerLocation, IAutoMovieModelDeclaration } from "@automovie/interface";
import { createUprightPianoArchetype } from "../../internal/instrument-construction/createUprightPianoArchetype";
import type { AutoMovieArchetypeInstrument } from "./AutoMovieArchetypeInstrument";

/** Public operations for Auto Movie Archetype Upright Piano. */
export namespace AutoMovieArchetypeUprightPiano {
  /**
   * An upright piano with articulating keys, fallboard and damper pedal.
   *
   * The piano stands with its back at Z = 0, its keyboard toward +Z and the
   * bass keys at -X. A foot presses damperPedal and each key has its own
   * travel.
   *
   * @param params The source location, construction sizes and measured overrides.
   * @param seed The compiler seed for unresolved measured dimensions.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeUprightPiano.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeUprightPiano.Affordance,
    AutoMovieArchetypeInstrument.Dimension
  > {
    return createUprightPianoArchetype(params, seed);
  }

  /**
   * The dimensions the compiler resolves, in metres unless the draw
   * records kilograms.
   */
  export type Dimension =
    | "blackLength"
    | "blackRise"
    | "depth"
    | "dip"
    | "height"
    | "keyHeight"
    | "keyLength"
    | "mass"
    | "octave"
    | "width";

  /**
   * The affordance ids. The keyboard faces `+Z`, and a player facing it along
   * `-Z` has the bass at the left, on `-X`:
   *
   * - `key1` to `key88`: each key, numbered from the bottom A, a button framed
   *   unrotated at the middle of its top with `+Y` up. A press moves the key's
   *   part down by the drawn `dip`. A black key's site sits higher, on its
   *   raised top, and nearer the case, at the middle of its shorter run.
   * - `keybed`: the plane of the white keys' tops at the keys' middle, an
   *   unrotated surface frame with `+Y` up, the 52 white keys wide along `X`
   *   and the key length deep along `Z`, where the player's hands rest.
   * - `lid`: the fallboard's hinge on the case's front just above the keys' back
   *   ends, its `+Y` axis along `X`. The fallboard stands upright at rest, and
   *   a travel of up to 90 degrees lays it flat over the keys.
   * - `damperPedalHinge`: the damper pedal's hinge at the case's front, offset
   *   by `pedal.right` along `+X` and `pedal.restHeight` above the floor, its
   *   `+Y` axis along `X`, turning through `pedal.travel` degrees.
   * - `damperPedal`: the pedal's plate, projecting `pedal.projection` in front
   *   of the case, where the player's right foot presses, an unrotated frame
   *   with `+Y` up that rides `damperPedalHinge`, `pedal.width` along `X` and
   *   `pedal.depth` along `Z`.
   */
  export type Affordance =
    | "damperPedal"
    | "damperPedalHinge"
    | "keybed"
    | "lid"
    | `key${number}`;

  /** Authored sizes in metres, mass in kilograms and angles in degrees. */
  export type IParams = Record<Dimension, number> & {
    location: IAutoMovieCompilerLocation;
    id?: string;
    white: number;
    blackWidth: number;
    gap: number;
    cheek: number;
    fallboard: number;
    bedThickness: number;
    pedal: IPedal;
  };

  /** Damper linkage dimensions and hinge travel. */
  export interface IPedal {
    right: number;
    restHeight: number;
    projection: number;
    width: number;
    depth: number;
    thickness: number;
    travel: number;
  }
}
