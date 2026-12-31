import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartDeclaredFrame,
  IAutoMoviePartLeaf,
  IAutoMoviePartMount,
  IAutoMoviePartUse,
} from "@automovie/interface";
import { HOBBLE_BUILD } from "../../internal/templates/equid/tack/HOBBLE_BUILD";
import { HOBBLE_COLORS } from "../../internal/templates/equid/tack/HOBBLE_COLORS";
import type { PartMeasure } from "../../internal/templates/equid/animal-parts/PartMeasure";
import { attachHobble } from "../../internal/templates/equid/animal-parts/attachHobble";
import { declareHobblePart } from "../../internal/templates/equid/animal-parts/declareHobblePart";

/** A fore hobble fitted to one equid's cannons. */
export namespace AutoMovieArchetypeHobble {

  /** The measures a hobble is fitted to, metres. */
  export type Dimension = "cannon" | "strap" | "cuffDiameter";

  /** What the hobble is made of. */
  export interface IBuild {
    /** A cuff's width along the leg and its leather's thickness, metres. */
    width: number;
    thickness: number;
    /** The strap's radius, metres. */
    cord: number;
    /** Kilograms. */
    mass: number;
  }

  /** The stock sizes. They are estimates that an author can state over. */
  export const BUILD: Readonly<IBuild> = HOBBLE_BUILD;

  /** The parts that have a color of their own: both cuffs, and the strap between them. */
  export type Colored = "cuff" | "strap";

  /** The authored colors of a hobble whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = HOBBLE_COLORS;

  /** One saved fitting, including the equid's cannon radius in metres. */
  export interface IFit extends IParams {
    /** The cannon radius the cuffs close round, in metres. */
    cannon: number;
  }

  /** The strap's length between the cuffs and the model's scene id. */
  export interface IParams {
    readonly detail?: "low" | "high";
    readonly location?: IAutoMovieCompilerLocation;
    /**
     * The most the cuffs' middles stand apart, metres, greater than the two
     * cuffs are wide.
     */
    strap: number;

    /** The model's id, unique in a scene; `hobble` when absent. */
    id?: string;

    /** Sizes in place of those of `BUILD`. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Reference cannon radius and strap length in metres. */
  export const REFERENCE = { cannon: 0.03, strap: 0.35 } as const;

  /** Parameters for the pure declarative hobble part template. */
  export interface IPartParams {
    readonly cannon?: PartMeasure;
    readonly strap?: PartMeasure;
    readonly cuffWidth?: PartMeasure;
    readonly cuffThickness?: PartMeasure;
    readonly cordRadius?: PartMeasure;
    readonly massKg?: PartMeasure;
    readonly material?: string;
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
  }

  /** Options for mounting a hobble onto a separately declared carrier with clearance settling. */
  export interface IAttachOptions extends IPartParams {
    readonly site?: string;
    readonly frame?: IAutoMovieModelDeclaration.IBind<IAutoMoviePartDeclaredFrame, string>;
    readonly clearParts?: readonly string[];
    readonly toward?: readonly [number, number, number];
    readonly gap?: number;
    readonly location?: IAutoMovieCompilerLocation;
  }

  /** Declare a pure composable fore-hobble assembly with left/right cannon cuffs and strap. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareHobblePart(params);
  }

  /** Mount a fore hobble onto a wearer's limb site through `AutoMovieArchetypePart.attach`. */
  export function attach(
    wearer: IAutoMoviePartMount["wearer"],
    options?: IAttachOptions,
  ): IAutoMoviePartUse {
    return attachHobble(wearer, options);
  }
}
