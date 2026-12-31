import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareAccessHardwarePart } from "../../internal/templates/AutoMovieArchetypeAccessHardware/declareAccessHardwarePart";

/** Access control reader, keypad and credential hardware */
export namespace AutoMovieArchetypeAccessHardware {
  /** A measure or symbolic expression passed to the compiler unchanged. */
  export type Measure = IAutoMovieModelDeclaration.IExpression<string>;

  /** Authored inputs of one AccessHardware construction. */
  export interface IInput {
    readonly [key: string]: unknown;
    readonly bowSize?: Measure;
    readonly bladeLength?: Measure;
    readonly bladeWidth?: Measure;
    readonly keyThickness?: Measure;
    readonly cardWidth?: Measure;
    readonly cardHeight?: Measure;
    readonly cardThickness?: Measure;
    readonly plateWidth?: Measure;
    readonly plateHeight?: Measure;
    readonly plateDepth?: Measure;
    readonly keySize?: Measure;
    readonly keyPitch?: Measure;
    readonly buttonDiameter?: Measure;
    readonly buttonDepth?: Measure;
    readonly travel?: Measure;
    readonly mass?: Measure;
    readonly color?: string;
    readonly colors?: Readonly<Record<string, string>>;
    readonly drawings?: Readonly<Record<string, unknown>>;
  }

  /** Accepted authoring inputs. */
  export type IPartParams = IInput;

  /** Access control reader, keypad and credential hardware */
  export function part(input: IPartParams = {}): IAutoMoviePartAssembly {
    return declareAccessHardwarePart(input);
  }
}