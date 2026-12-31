import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareBoardPart } from "../../internal/templates/AutoMovieArchetypeBoard/declareBoardPart";

/** Mounted marker board with writing face, tray edge and top */
export namespace AutoMovieArchetypeBoard {
  /** A measure or symbolic expression passed to the compiler unchanged. */
  export type Measure = IAutoMovieModelDeclaration.IExpression<string>;

  /** Authored inputs of one Board construction. */
  export interface IInput {
    readonly [key: string]: unknown;
    readonly width?: Measure;
    readonly height?: Measure;
    readonly depth?: Measure;
    readonly tray?: Measure;
    readonly trayHeight?: Measure;
    readonly mount?: Measure;
    readonly mass?: Measure;
    readonly kind?: string;
    readonly form?: Readonly<Record<string, unknown>>;
    readonly source?: string;
    readonly size?: string;
    readonly colors?: Readonly<Record<string, string>>;
  }

  /** Accepted authoring inputs. */
  export type IPartParams = IInput;

  /** Mounted marker board with writing face, tray edge and top */
  export function part(input: IPartParams = {}): IAutoMoviePartAssembly {
    return declareBoardPart(input);
  }
}