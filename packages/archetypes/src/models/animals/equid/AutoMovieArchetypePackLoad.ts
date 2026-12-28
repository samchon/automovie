import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { preparePackLoadArchetype } from "../../../internal/equid-body/preparePackLoadArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypeEquid } from "./AutoMovieArchetypeEquid";
import type { PartMeasure } from "../../../internal/animal-parts/PartMeasure";
import { declarePackLoadPart } from "../../../internal/animal-parts/declarePackLoadPart";

/** Identical boxes mounted on opposite faces of the same pack saddle. */
export namespace AutoMovieArchetypePackLoad {
  /** The base faces the pad. Local +X follows the back and +Y faces out. */
  export function prepare(
    pad: AutoMovieArchetypeEquid.IPack,
    load: ILoad,
  ): IPrepared {
    return preparePackLoadArchetype(pad, load);
  }

  /** The two load contacts of a pack saddle. */
  export type Side = "leftLoad" | "rightLoad";

  /** A side load's box, metres, and its mass, kilograms. */
  export interface ILoad extends AutoMovieArchetypeDetail.IOptions {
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

  /** Declare a pure composable paired pack-load assembly with independently selectable side loads. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declarePackLoadPart(params);
  }
}
