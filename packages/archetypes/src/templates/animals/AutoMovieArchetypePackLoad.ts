import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartDeclaredFrame,
  IAutoMoviePartLeaf,
  IAutoMoviePartMount,
  IAutoMoviePartUse,
} from "@automovie/interface";
import type { PartMeasure } from "../../internal/templates/equid/animal-parts/PartMeasure";
import { attachPackLoad } from "../../internal/templates/equid/animal-parts/attachPackLoad";
import { declarePackLoadPart } from "../../internal/templates/equid/animal-parts/declarePackLoadPart";

/** Identical boxes mounted on opposite faces of the same pack saddle. */
export namespace AutoMovieArchetypePackLoad {

  /** The two load contacts of a pack saddle. */
  export type Side = "leftLoad" | "rightLoad";

  /** A side load's box, metres, and its mass, kilograms. */
  export interface ILoad {
    readonly detail?: "low" | "high";
    /** Shared asset id. */
    id: string;
    location?: IAutoMovieCompilerLocation;
    /**
     * The box's length along the horse's back, metres.
     *
     * @exclusiveMinimum 0
     */
    length: number;

    /**
     * The box's height down the horse's side, metres.
     *
     * @exclusiveMinimum 0
     */
    height: number;

    /**
     * The box's thickness out from the pad, metres.
     *
     * @exclusiveMinimum 0
     */
    thickness: number;

    /**
     * The load's mass on each side, kilograms.
     *
     * @exclusiveMinimum 0
     */
    mass: number;

    /** The box's color, as `#rrggbb`; that of its wood when absent. */
    color?: string;
  }

  /** The box's dimensions. */
  export type Dimension = "length" | "height" | "thickness";

  /** The two loads' models. */
  export interface IPrepared {
    /**
     * Each side's box model, its inner face's centre at its origin, `+Y` out of
     * the pad.
     */
    models: Readonly<Record<Side, IAutoMovieModelDeclaration<"rest">>>;
  }

  /** Parameters for the pure declarative paired pack-load part template. */
  export interface IPartParams {
    readonly length?: PartMeasure;
    readonly height?: PartMeasure;
    readonly thickness?: PartMeasure;
    readonly halfSpan?: PartMeasure;
    readonly padLength?: PartMeasure;
    readonly leftKg?: PartMeasure | null;
    readonly rightKg?: PartMeasure | null;
    readonly material?: string;
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
  }

  /** Options for mounting paired pack loads onto a separately declared carrier with clearance settling. */
  export interface IAttachOptions extends IPartParams {
    readonly site?: string;
    readonly frame?: IAutoMovieModelDeclaration.IBind<IAutoMoviePartDeclaredFrame, string>;
    readonly clearParts?: readonly string[];
    readonly toward?: readonly [number, number, number];
    readonly gap?: number;
    readonly location?: IAutoMovieCompilerLocation;
  }

  /** Declare a pure composable paired pack-load assembly with independently selectable side loads. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declarePackLoadPart(params);
  }

  /** Mount paired pack loads onto a wearer's saddle site through `AutoMovieArchetypePart.attach`. */
  export function attach(
    wearer: IAutoMoviePartMount["wearer"],
    options?: IAttachOptions,
  ): IAutoMoviePartUse {
    return attachPackLoad(wearer, options);
  }
}
