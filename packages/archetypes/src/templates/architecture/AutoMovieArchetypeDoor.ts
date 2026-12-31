import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareDoorPart } from "../../internal/templates/AutoMovieArchetypeDoor/declareDoorPart";

/** Framed hinged or sliding door with leaf, aperture and hardware contacts */
export namespace AutoMovieArchetypeDoor {
  /** A measure or symbolic expression passed to the compiler unchanged. */
  export type Measure = IAutoMovieModelDeclaration.IExpression<string>;

  /** Authored inputs of one Door construction. */
  export interface IInput {
    readonly [key: string]: unknown;
    readonly width?: Measure;
    readonly height?: Measure;
    readonly thickness?: Measure;
    readonly hardwareHeight?: Measure;
    readonly backset?: Measure;
    readonly grip?: Measure;
    readonly projection?: Measure;
    readonly latchTurn?: Measure;
    readonly swing?: Measure;
    readonly force?: Measure;
    readonly mass?: Measure;
    readonly kind?: string;
    readonly hinge?: string;
    readonly id?: string;
    readonly colors?: Readonly<Record<string, string>>;
  }

  /** Accepted authoring inputs. */
  export type IPartParams = IInput;

  /** Framed hinged or sliding door with leaf, aperture and hardware contacts */
  export function part(input: IPartParams = {}): IAutoMoviePartAssembly {
    return declareDoorPart(input);
  }
}