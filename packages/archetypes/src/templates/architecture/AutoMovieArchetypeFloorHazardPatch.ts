import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareFloorHazardPatchPart } from "../../internal/templates/AutoMovieArchetypeFloorHazardPatch/declareFloorHazardPatchPart";

/** Floor hazard patch or wet floor marker with edge and center contacts */
export namespace AutoMovieArchetypeFloorHazardPatch {
  /** A measure or symbolic expression passed to the compiler unchanged. */
  export type Measure = IAutoMovieModelDeclaration.IExpression<string>;

  /** Authored inputs of one FloorHazardPatch construction. */
  export interface IInput {
    readonly [key: string]: unknown;
    readonly kind?: string;
    readonly thickness?: Measure;
    readonly width?: Measure;
    readonly height?: Measure;
    readonly spread?: Measure;
    readonly panel?: Measure;
    readonly mass?: Measure;
    readonly build?: Readonly<Record<string, unknown>>;
    readonly colors?: Readonly<Record<string, string>>;
  }

  /** Accepted authoring inputs. */
  export type IPartParams = IInput;

  /** Floor hazard patch or wet floor marker with edge and center contacts */
  export function part(input: IPartParams = {}): IAutoMoviePartAssembly {
    return declareFloorHazardPatchPart(input);
  }
}