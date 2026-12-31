import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { declareOarPart } from "../../../internal/part-templates/water/declareOarPart";
import type { IOarBuild } from "../../../internal/watercraft-geometry/IOarBuild";
import { OAR_BUILD } from "../../../internal/watercraft-geometry/OAR_BUILD";
import { OAR_COLORS } from "../../../internal/watercraft-geometry/OAR_COLORS";
import { OAR_REFERENCE } from "../../../internal/watercraft-geometry/OAR_REFERENCE";
import { OAR_UNITS } from "../../../internal/watercraft-geometry/OAR_UNITS";
import type { OarColored } from "../../../internal/watercraft-geometry/OarColored";
import type { OarPartDimension } from "../../../internal/watercraft-geometry/OarPartDimension";

/**
 * One oar in its horned lock, with its turn about the upright through the lock,
 * its lift about the pin and its blade's feather about the loom.
 */
export namespace AutoMovieArchetypeOar {
  /**
   * The affordance ids:
   *
   * - `grip`: the handle's held stretch, along the oar and riding its lift.
   * - `tip`: the blade's outer end, a surface as deep as the blade and as wide
   *   as its face, riding its feather.
   */
  export type Affordance = "grip" | "tip";

  /** The sizes and angles of one oar in its lock, metres and degrees. */
  export type Dimension = OarPartDimension;

  /** What has a color of its own: the oiled oar, its painted blade and its lock. */
  export type Colored = OarColored;

  /** How an oar in its lock is made. */
  export type IBuild = IOarBuild;

  /** The making of an oar whose author states none. */
  export const BUILD: Readonly<IBuild> = OAR_BUILD;

  /** The authored colors of an oar whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = OAR_COLORS;

  /** The unit of each dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = OAR_UNITS;

  /** A spruce scull whose inboard length is 0.7 m and whose blade is 0.75 m by 0.14 m. */
  export const REFERENCE: Readonly<Record<Dimension, number>> = OAR_REFERENCE;

  /** The sizes, angles and making of one oar, each size over {@link REFERENCE}. */
  export interface IPartParams
    extends Readonly<Partial<Record<Dimension, IAutoMovieModelDeclaration.IBind<number, string>>>> {
    /** How it is made, over {@link BUILD}. */
    readonly build?: Readonly<Partial<IBuild>>;
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    /** High-detail forms in the frames of their solids. */
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /**
   * One oar in its lock, whose port `base` is the pivot on the boat.
   *
   * The lock turns about `+Y` with the control `sweep`, the oar lifts about the
   * port `+Z` with `dip`, and the blade feathers about the loom with `feather`.
   * The oar hangs `oarRest` degrees under level at rest, and `dip` reaches from
   * `-oarLower` to `oarRaise`.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareOarPart(params);
  }
}
