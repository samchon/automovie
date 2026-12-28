import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { dressModel } from "../../../internal/detail-forms/dressModel";
import { SNORKEL_BUILD } from "../../../internal/handheld-accessories/SNORKEL_BUILD";
import { SNORKEL_COLORS } from "../../../internal/handheld-accessories/SNORKEL_COLORS";
import { SNORKEL_DRESS } from "../../../internal/handheld-accessories/SNORKEL_DRESS";
import { SNORKEL_UNITS } from "../../../internal/handheld-accessories/SNORKEL_UNITS";
import { createSnorkelArchetype } from "../../../internal/handheld-accessories/createSnorkelArchetype";
import { declareSnorkelPart } from "../../../internal/handheld-accessories/declareSnorkelPart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a snorkel with its mouthpiece and tube. */
export namespace AutoMovieArchetypeSnorkel {
  /**
   * Build a snorkel with a mouthpiece and a vertical tube beside the head.
   *
   * Mount it by the `wear` socket at the local origin, with `+Z` facing out of
   * the mouth. The barrel rises along local `+Y`. The `top` socket marks its
   * open end, and air passes from the one to the other. When staging breathing through the mounted snorkel, keep the
   * posed `top` above the world water plane.
   *
   * Use `detail: "high"` to show the keeper and splash guard on the barrel, the flange of
   * the mouthpiece and the domed purge.
   *
   * @param params Source location, optional subject ID and authored dimensions.
   * @param seed Optional stream identity for a surrounding composition.
   * @returns The snorkel declaration.
   */
  export function create(
    params: AutoMovieArchetypeSnorkel.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeSnorkel.Affordance,
    AutoMovieArchetypeSnorkel.Dimension
  > {
    const { detail, ...snorkel } = params;
    return dressModel(
      createSnorkelArchetype(snorkel, seed),
      detail,
      SNORKEL_DRESS.barrel,
    );
  }

  /* The snorkel's dimensions and socket. */
  /** `wear` is the mouthpiece socket. `top` marks the barrel's open end. */
  export type Affordance = "wear" | "top";

  /**
   * Barrel rise `length`, outer `diameter` and `bore` of the tube, the
   * mouthpiece's `reach` from the mouth, all in metres, and the mass in
   * kilograms.
   */
  export type Dimension = "length" | "diameter" | "bore" | "reach" | "mass";

  /** How the mouthpiece reaches the tube. */
  export interface IBuild {
    /**
     * The way from the mouth to the tube, a direction of length one: `+X` out beside
     * the cheek, `-Z` back along it. It goes down, since the mouthpiece enters the
     * chamber under the barrel.
     */
    way: Readonly<Record<"x" | "y" | "z", number>>;

    /** The mouthpiece's outer and inner width, as a share of the tube's. */
    mouthpiece: number;
  }

  /** The build of a snorkel that states nothing else. */
  export const BUILD: Readonly<IBuild> = SNORKEL_BUILD;

  /** What of a snorkel has a colour of its own. */
  export type Colored = keyof typeof SNORKEL_COLORS;

  /** The authored colours, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> = SNORKEL_COLORS;

  /**
   * Source location, optional scene ID and authored snorkel dimensions. The tube
   * is 22 mm wide with a 19 mm passage and the mouthpiece reaches 50 mm unless
   * the author states others.
   */
  export interface IParams
    extends
      Record<"length" | "mass", number>,
      Partial<Record<"diameter" | "bore" | "reach", number>>,
      AutoMovieArchetypeDetail.IOptions {
    /** Authoring source location. */
    location?: IAutoMovieCompilerLocation;

    /** Scene subject ID. Defaults to `snorkel`. */
    id?: string;

    /** What differs from {@link BUILD}. */
    build?: Readonly<Partial<IBuild>>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Units for the tube's vertical rise and mass. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = SNORKEL_UNITS;

  /**
   * Reference specimen measurements in metres and kilograms, for display and
   * for callers without a measured snorkel.
   */
  export const REFERENCE: Readonly<Record<"length" | "mass", number>> = {
    length: 0.36,
    mass: 0.15,
  };

  /** A size of a part in metres, or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What a snorkel is made of as a part. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** What differs from {@link BUILD}. */
    readonly build?: Readonly<Partial<IBuild>>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Mass of the snorkel, kilograms. */
    readonly kg?: number;
  }

  /** Declare a snorkel with `wear` at the mouthpiece origin and `top` at the barrel opening. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareSnorkelPart(params, REFERENCE);
  }
}
