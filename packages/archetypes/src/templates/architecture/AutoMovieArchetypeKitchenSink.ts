import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareKitchenSinkPart } from "../../internal/templates/AutoMovieArchetypeKitchenSink/declareKitchenSinkPart";

/** Kitchen sink cabinet, worktop, mixer and optional pouring channel */
export namespace AutoMovieArchetypeKitchenSink {
  /** A measure or symbolic expression passed to the compiler unchanged. */
  export type Measure = IAutoMovieModelDeclaration.IExpression<string>;

  /** Authored inputs of one KitchenSink construction. */
  export interface IInput {
    readonly [key: string]: unknown;
    readonly width?: Measure;
    readonly depth?: Measure;
    readonly height?: Measure;
    readonly rim?: Measure;
    readonly bowlDepth?: Measure;
    readonly bowlWidth?: Measure;
    readonly bowlLength?: Measure;
    readonly tapHeight?: Measure;
    readonly mixerInset?: Measure;
    readonly worktop?: Measure;
    readonly knee?: Measure;
    readonly panel?: Measure;
    readonly leverLift?: Measure;
    readonly leverTurn?: Measure;
    readonly mass?: Measure;
    readonly stream?: Readonly<Record<string, unknown>>;
    readonly drawings?: Readonly<Record<string, unknown>>;
    readonly colors?: Readonly<Record<string, string>>;
  }

  /** Accepted authoring inputs. */
  export type IPartParams = IInput;

  /** Kitchen sink cabinet, worktop, mixer and optional pouring channel */
  export function part(input: IPartParams = {}): IAutoMoviePartAssembly {
    return declareKitchenSinkPart(input);
  }
}