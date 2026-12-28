import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { FIXTURE_DETAILS } from "../../../internal/fixture-detail/FIXTURE_DETAILS";
import { MIRROR_BANDS } from "../../../internal/mounted-fixtures/MIRROR_BANDS";
import { MIRROR_BUILD } from "../../../internal/mounted-fixtures/MIRROR_BUILD";
import { MIRROR_SIZES } from "../../../internal/mounted-fixtures/MIRROR_SIZES";
import { MIRROR_UNITS } from "../../../internal/mounted-fixtures/MIRROR_UNITS";
import { createMirrorArchetype } from "../../../internal/mounted-fixtures/createMirrorArchetype";
import { declareMirrorPart } from "../../../internal/part-templates/interior/declareMirrorPart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a framed mirror on a wall, or a cheval mirror on the floor. */
export namespace AutoMovieArchetypeMirror {
  /**
   * A mirror: a framed mirror on a wall, or a standing (cheval) mirror on the
   * floor.
   *
   * A mirror takes one maker's published sizes or the author's own as a
   * `specimen`. A published wall mirror is one of Bobrick's standard sizes, given
   * or drawn from the seed. A wall mirror hangs in the `XY` plane with the wall
   * at `z = 0` behind it and its
   * face toward `+Z`, the bottom of its reflecting surface at the authored
   * height. A standing mirror stands on the floor at the origin, its panel
   * upright facing `+Z` on two pins between two posts, each on a foot running
   * front to back. It tilts about the pins where its author states how far.
   * `face` is the reflecting surface, a surface a person stands before and looks
   * into, its `+Y` out of the glass.
   *
   * @param params Total mass, installation dimensions and any selected size.
   * @param seed Required for an unselected wall mirror size.
   * @returns A wall-mounted or freestanding mirror declaration.
   */
  export function create(
    params: AutoMovieArchetypeMirror.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeMirror.Affordance,
    AutoMovieArchetypeMirror.Dimension
  > {
    const { detail, ...own } = params;
    return dressModel(
      createMirrorArchetype(own, seed),
      detail,
      FIXTURE_DETAILS.mirror,
    );
  }

  /**
   * The kinds of mirror:
   *
   * - `wall`: a framed mirror hung on a wall, one of Bobrick's standard sizes.
   * - `cheval`: a standing mirror on two feet on the floor.
   */
  export type Kind = "wall" | "cheval";

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    wall: true,
    cheval: true,
  });

  /**
   * The read size names each kind selects from in `SIZES`, `never` for a kind
   * without read sizes.
   */
  export interface IKindSizes {
    /** Bobrick B-290's standard sizes, inches width by height. */
    wall: keyof typeof MIRROR_SIZES.wall;

    /** A standing mirror has no read size names. */
    cheval: never;
  }

  /** A wall mirror's standard sizes, inches width by height: Bobrick B-290's. */
  export type Size = IKindSizes[Kind];

  /**
   * Each kind's standard sizes with the outside frame width and height
   * each gives, metres, as specified by the maker: Bobrick B-290's for a wall mirror; a
   * standing mirror has one read model.
   */
  export const SIZES: Readonly<{
    [K in Kind]?: Readonly<
      Record<IKindSizes[K], Readonly<Partial<Record<Dimension, number>>>>
    >;
  }> = MIRROR_SIZES;

  /**
   * The affordance ids:
   *
   * - `face`: the reflecting surface, its `+Y` out of the glass.
   * - `tilt`: a standing mirror's hinge about its pins, its `+Y` along `+X`; it
   *   leans the glass's top forward as it turns up from rest. Only a mirror
   *   whose author states `tilt` has it.
   */
  export type Affordance = "face" | "tilt";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `width`, `height`: a standing mirror's overall size; a wall mirror's are
   *   its standard size's.
   * - `bottom`: a wall mirror's reflecting surface's bottom edge above the floor.
   * - `frame`: a wall mirror's frame around the glass; `offset`: its face off the
   *   wall.
   * - `depth`: a standing mirror's feet front to back.
   * - `panel`: a standing mirror's thickness, its glass and the board behind it;
   *   `foot`: the height of its feet.
   * - `post`: how wide its posts and feet are; the panel's thickness when absent.
   * - `pivot`: its pins above the floor; the middle of the panel when absent.
   * - `tilt`: how far it tilts to either side of upright, degrees; fixed upright
   *   when absent.
   * - `glass`: the glass's thickness; the wall mirror's published 1/4 in when
   *   absent.
   * - `mass`: kilograms.
   */
  export type Dimension =
    | "width"
    | "height"
    | "bottom"
    | "frame"
    | "offset"
    | "depth"
    | "panel"
    | "foot"
    | "post"
    | "pivot"
    | "tilt"
    | "glass"
    | "mass";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = MIRROR_UNITS;

  /**
   * Where a mirror takes its sizes from: `published` is one maker's product and
   * `specimen` the author's own.
   */
  export type Source = "published" | "specimen";

  /**
   * The parameters: the kind, and any free dimension the author states. A
   * published mirror reports other sizes than its maker's.
   */
  export type IParams = {
    [K in Kind]: IKindParams<K>;
  }[Kind];

  /** One kind's parameters, offering only the models that kind reads. */
  export type IKindParams<K extends Kind> = AutoMovieArchetypeDetail.IOptions & Partial<Record<Dimension, number>> & {
    location?: IAutoMovieCompilerLocation;
    mass: number;
    /** Which mirror. */
    kind: K;

    /** Whose sizes the mirror has, `published` when absent. */
    source?: Source;

    /**
     * A wall mirror's standard size; drawn from the seed when absent. A
     * standing mirror has none.
     */
    size?: IKindSizes[K];

    /** The model's id, unique in a scene; `mirror` when absent. */
    id?: string;
  } & (K extends "wall"
      ? {
          bottom: number;

          /** Colors in place of the authored ones, by part. */
          colors?: Readonly<Partial<Record<"frame" | "glass", string>>>;
        }
      : {
          panel: number;
          foot: number;

          /** Colors in place of the authored ones: of the wood, the pins and the glass. */
          colors?: Readonly<Partial<Record<"wood" | "iron" | "glass", string>>>;

          /** What the mirror is made to, over {@link BUILD}. */
          build?: Partial<IBuild>;
        });

  /** How a standing mirror is made. */
  export interface IBuild {
    /** The room between a post and the panel beside it, metres. */
    play: number;

    /** A pin's diameter, of the panel's thickness. */
    pin: number;

    /** The rail's diameter, of the feet's height. */
    rail: number;
  }

  /** The build of a standing mirror whose author states none; an estimate. */
  export const BUILD: Readonly<IBuild> = MIRROR_BUILD;

  /** The published figure of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelValue>>>>
  > = MIRROR_BANDS;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;

  /** Reference measurements for each kind, in metres and kilograms. */
  export const REFERENCE = {
    wall: { bottom: 1.016, mass: 9 },
    cheval: { panel: 0.03, foot: 0.04, mass: 10 },
  } as const;

  /** What a mirror part is made to. */
  export type IPartParams = IWallPartParams | IChevalPartParams;

  /** What a wall mirror part is made to: any size over its model in {@link SIZES}. */
  export interface IWallPartParams
    extends IPartOptions,
      Readonly<
        Partial<
          Record<
            "width" | "height" | "bottom" | "frame" | "offset" | "glass",
            IAutoMovieModelDeclaration.IBind<number, string>
          >
        >
      > {
    readonly kind: "wall";

    /** The maker's size. Absent, the middle one of those read. */
    readonly size?: IKindSizes["wall"];
  }

  /** What a cheval mirror part is made to: any size over {@link BANDS} and {@link REFERENCE}. */
  export interface IChevalPartParams
    extends IPartOptions,
      Readonly<
        Partial<
          Record<
            | "width"
            | "height"
            | "depth"
            | "panel"
            | "foot"
            | "post"
            | "pivot"
            | "glass"
            | "tilt",
            IAutoMovieModelDeclaration.IBind<number, string>
          >
        >
      > {
    readonly kind: "cheval";

    /** What differs from {@link BUILD}. */
    readonly build?: Readonly<Partial<IBuild>>;
  }

  /** What both kinds of mirror part share. */
  export interface IPartOptions {
    /** Its mass, kilograms. */
    readonly mass?: number;

    /** High-detail forms of single solids, keyed `<member>-<solid>`. */
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /**
   * Declare a mirror as a part whose controls, ports and sites carry the names of
   * {@link Affordance}. Its `base` port is at the height of the floor, on the wall or under the
   * middle of a cheval mirror.
   */
  export function part(params: IPartParams): IAutoMoviePartAssembly {
    return declareMirrorPart(params);
  }
}
