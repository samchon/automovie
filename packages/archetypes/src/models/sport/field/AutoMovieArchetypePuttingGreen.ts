import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../../internal/animal-parts/PartMeasure";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { declarePuttingGreenPart } from "../../../internal/sport-parts/declarePuttingGreenPart";
import { COURT_DRESSES } from "../../../internal/field-and-court/COURT_DRESSES";
import{ createPuttingGreenArchetype } from "../../../internal/field-and-court/createPuttingGreenArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** A golf green with its hole. */
export namespace AutoMovieArchetypePuttingGreen {
  /**
   * A square putting green with its cup at the centre, the putting surface at Y
   * = 0 and the turf below it.
   *
   * The turf is sixteen convex sectors running from the cup's wall out to the
   * square's edge, so the cup is an open hole a rolling ball can fall into,
   * with a bottom at the rule's depth. `green` is the putting surface and `cup`
   * the hole's centre on it.
   *
   * Use `detail: "high"` for the rim of the cup's bottom.
   *
   * @param params The model's id.
   * @param seed Supply a seed for any unfixed choices or measurements.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypePuttingGreen.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<AutoMovieArchetypePuttingGreen.Affordance, "side"> {
    const { detail, ...green } = params;
    return dressModel(
      createPuttingGreenArchetype(green, seed),
      detail,
      COURT_DRESSES.puttingGreen,
    );
  }

  /** `green`, the putting surface at Y = 0; `cup`, the hole's centre on it. */
  export type Affordance = "green" | "cup";

  /** The hole, metres. */
  export interface IHole {
    /** Its width and its depth to the cup's bottom. */
    diameter: number;
    depth: number;

    /** Thickness of the bottom, and of the turf below it. */
    floor: number;
  }

  /** The author states the green's extent and mass; the rules fix a golf hole. */
  export interface IParams extends AutoMovieArchetypeDetail.IOptions {
    location?: IAutoMovieCompilerLocation;

    /** Colors in place of the authored ones, by part, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<"turf" | "cup", string>>>;

    /** The square's side, metres. */
    side: number;

    /** The turf's whole mass, kilograms. */
    mass: number;

    /** Sizes in place of the rules' hole, as on a miniature course. */
    hole?: Partial<IHole>;

    /** The model's id, unique in a scene; `puttingGreen` when absent. */
    id?: string;
  }

  /** Reference dimensions and mass in metres and kilograms. */
  export const REFERENCE = { side: 6, mass: 1000 } as const;

  /** A square putting green as one part, metres and kilograms. */
  export interface IPartParams {
    readonly side?: PartMeasure;
    readonly massKg?: PartMeasure;
    readonly hole?: Readonly<{
      readonly diameter?: PartMeasure;
      readonly depth?: PartMeasure;
      readonly floor?: PartMeasure;
    }>;
    readonly colors?: Readonly<Partial<Record<"turf" | "cup", string>>>;
  }

  /**
   * Declare a square putting green with its sunken golf cup at the centre.
   *
   * Exposes `green` and `cup`.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declarePuttingGreenPart(params);
  }
}
