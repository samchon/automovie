import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelYieldSheet,
} from "@automovie/interface";

import { PALETTE_KINDS } from "../../../internal/handheld-accessories/PALETTE_KINDS";
import { createPaletteArchetype } from "../../../internal/handheld-accessories/createPaletteArchetype";

/** Public operations for Auto Movie Archetype Palette. */
export namespace AutoMovieArchetypePalette {
  /**
   * A flat board held by one edge: a painter's palette on the thumb, a piece of
   * cloth pinched at its edge while it is sewn, or a ribbon's length stretched
   * for a ceremonial cut.
   *
   * The board lies in `XZ` centred on the origin, its upper face up. `grip` is
   * where the holding hand takes it: a palette's thumb hole near its `-X` edge,
   * a cloth's `-X` edge between thumb and fingers. `face` is its upper face,
   * the working surface, `width` along `X` and `depth` along `Z` a hand's
   * breadth in from the hold.
   *
   * @param params Source location, kind, own sizes and optional scene id.
   * @returns The board declaration and its contacts in metres.
   */
  export function create(
    params: AutoMovieArchetypePalette.IParams,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypePalette.Affordance,
    AutoMovieArchetypePalette.Dimension
  > {
    return createPaletteArchetype(params);
  }

  /**
   * The kinds:
   *
   * - `palette`: a painter's hand palette held on the thumb.
   * - `cloth`: a piece of cloth pinched at its edge while it is sewn.
   * - `ribbon`: a ribbon stretched for a ceremonial cut.
   */
  export type Kind = "palette" | "cloth" | "ribbon";

  /** Both kinds. */
  export const KINDS: readonly Kind[] = PALETTE_KINDS;

  /**
   * The affordance ids. The board lies flat in `XZ`, centred on the origin with
   * its upper face up:
   *
   * - `grip`: where the holding hand takes the board, on its underside `inset`,
   *   4 cm unless stated, in from the `-X` edge: a palette's thumb hole, or a
   *   cloth's or ribbon's edge pinched between thumb and fingers. It is a handle
   *   `holdLength`, 5 cm unless stated, long, held in a
   *   precision grip across the board's thickness, framed with `+Y` down and
   *   `+X` along `+Z`; the grasp exists at one turn only.
   * - `face`: the upper face, the working surface, an unrotated frame with `+Y`
   *   up. It spans the board's `width` less the band `held`, 10 cm unless stated,
   *   along `X`, set toward `+X` away from the hold, and its whole `depth` along
   *   `Z`.
   */
  export type Affordance = "grip" | "face";

  /** The board's sizes and mass; a cloth and a ribbon have no `thumbHole`. */
  export type Dimension = keyof ISize;

  /** Source location, kind and scene id. */
  export interface IParams {
    /** Authoring source location. */
    location?: IAutoMovieCompilerLocation;

    /** Which board. */
    kind: Kind;

    /** Sizes that differ from the kind's authored ones. */
    fixed?: Readonly<Partial<ISize>>;

    /** What was measured of a cloth or ribbon; absent, it lies stiff. */
    sheet?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;

    /** The model's id, unique in a scene; the kind when absent. */
    id?: string;
  }

  /** A board's size, metres and kilograms. */
  export interface ISize {
    /** The board's extent along `X`, from the held edge across, metres. */
    width: number;

    /** The board's extent along `Z`, metres. */
    depth: number;

    /** The board's thickness along `Y`, metres, which the holding hand pinches. */
    thickness: number;

    /** Breadth along `X` at the held edge that the working face leaves to the hand, metres. */
    held: number;

    /** From the held edge to the hold, metres. */
    inset: number;

    /** The hold's length along `Z`, metres. */
    holdLength: number;

    /** Diameter of a palette's thumb hole, metres. */
    thumbHole?: number;

    /** The board's mass, kilograms. */
    mass: number;
  }
}
