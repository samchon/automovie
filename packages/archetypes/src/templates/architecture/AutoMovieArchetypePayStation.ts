import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declarePayStationPart } from "../../internal/templates/AutoMovieArchetypePayStation/declarePayStationPart";

/** Parking pay station cabinet with display and payment interfaces */
export namespace AutoMovieArchetypePayStation {
  /** A measure or symbolic expression passed to the compiler unchanged. */
  export type Measure = IAutoMovieModelDeclaration.IExpression<string>;

  /** Authored inputs of one PayStation construction. */
  export interface IInput {
    readonly [key: string]: unknown;
    readonly width?: Measure;
    readonly height?: Measure;
    readonly depth?: Measure;
    readonly mass?: Measure;
    readonly sizes?: string;
    readonly build?: Readonly<Record<string, unknown>>;
    readonly colors?: Readonly<Record<string, string>>;
  }

  /** Accepted authoring inputs. */
  export type IPartParams = IInput;

  /** Parking pay station cabinet with display and payment interfaces */
  export function part(input: IPartParams = {}): IAutoMoviePartAssembly {
    return declarePayStationPart(input);
  }
}