import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelYieldSqueeze,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { dressModel } from "../../../internal/detail-forms/dressModel";
import { INFANT_COLORS } from "../../../internal/handheld-accessories/INFANT_COLORS";
import { INFANT_DRESS } from "../../../internal/handheld-accessories/INFANT_DRESS";
import { INFANT_UNITS } from "../../../internal/handheld-accessories/INFANT_UNITS";
import { createInfantArchetype } from "../../../internal/handheld-accessories/createInfantArchetype";
import { declareInfantPart } from "../../../internal/handheld-accessories/declareInfantPart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a swaddled infant that is carried. */
export namespace AutoMovieArchetypeInfant {
  /**
   * A swaddled infant: a coarse bundle with a head, carried as a prop. Its
   * origin is the seat, the bottom of the bundle, with `+Y` along the body
   * toward the head and `+Z` out of the face. `seat` is where a hand takes the
   * bundle from below; `nape` and `back` are the support sites behind the neck
   * and the back, facing `-Z`; `mouth` is the teat's place, facing `+Z`; `head`
   * the head's centre. The head falls back by `neck`.
   *
   * Use `detail: "high"` to show the wrapped cloth round and drawn in at both ends. The
   * head stays as it is.
   *
   * @param params Measured prop, including the head in the total mass.
   * @param seed Optional draw identity. All measurements are supplied.
   * @returns A model declaration with support and feeding contacts.
   */
  export function create(
    params: AutoMovieArchetypeInfant.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeInfant.Affordance,
    AutoMovieArchetypeInfant.Dimension
  > {
    const { detail, ...infant } = params;
    return dressModel(
      createInfantArchetype(infant, seed),
      detail,
      INFANT_DRESS,
    );
  }

  /* The infant's dimensions and sites. */
  /**
   * The affordance ids. The bundle's origin is its bottom, with `+Y` along the
   * body toward the head and `+Z` out of the face:
   *
   * - `seat`: the bundle's bottom at the origin, a full-width handle a hand takes
   *   from below in a power grip round the bundle's depth, its `+Y` down
   *   and its `+X` along `X`.
   * - `nape`: the support behind the neck, at the top of the body on its `-Z`
   *   side, a full-width surface whose `+Y` points out along `-Z`, where a hand
   *   cradles the neck.
   * - `back`: the support behind the back, the share `back` of the way up the body
   *   on its `-Z` side, a full-width surface whose `+Y` points out along `-Z`.
   * - `mouth`: the mouth on the face, a socket whose `+Y` points out along `+Z`,
   *   where a bottle's teat goes.
   * - `head`: the head's centre, an unrotated socket.
   * - `neck`: the hinge at the nape about which the head falls back, its travel the
   *   dimension `neck`.
   */
  export type Affordance = "seat" | "nape" | "back" | "mouth" | "head" | "neck";

  /**
   * Crown-to-seat length, head diameter and bundle spans in metres, total and
   * head masses in kilograms, the `back` support's share up the bundle and the
   * degrees the head falls back by `neck`.
   */
  export type Dimension =
    | "length"
    | "head"
    | "width"
    | "depth"
    | "mass"
    | "headMass"
    | "back"
    | "neck";

  /** What of the infant has a colour of its own. */
  export type Colored = keyof typeof INFANT_COLORS;

  /** The authored colours, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> = INFANT_COLORS;

  /**
   * Scene identity and fixed dimensions. The back is held at 0.55 of the bundle
   * and the head falls back 45 degrees unless the author states others.
   */
  export interface IParams
    extends
      Record<Exclude<Dimension, "back" | "neck">, number>,
      Partial<Record<"back" | "neck", number>>,
      AutoMovieArchetypeDetail.IOptions {
    /** Measured indentation of the swaddle. Omit for a rigid surface. */
    readonly squeeze?: IAutoMovieModelYieldSqueeze;

    location?: IAutoMovieCompilerLocation;
    /** Scene subject id. */
    id?: string;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Units of each dimension. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = INFANT_UNITS;

  /**
   * Reference specimen measurements in metres and kilograms, for display and
   * for callers without a measured prop.
   */
  export const REFERENCE: Readonly<
    Record<Exclude<Dimension, "back" | "neck">, number>
  > = {
    length: 0.46,
    head: 0.12,
    width: 0.14,
    depth: 0.12,
    mass: 4,
    headMass: 1,
  };

  /** A size of a part in metres or degrees, or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What a swaddled infant is made of as a part. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** Measured indentation of the swaddle. Omit for a rigid surface. */
    readonly squeeze?: IAutoMovieModelYieldSqueeze;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Total mass of the carried infant, kilograms. */
    readonly kg?: number;
  }

  /** Declare a swaddled infant standing on its seat with `neck` hinge and support sites. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareInfantPart(params, REFERENCE);
  }
}
