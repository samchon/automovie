import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareLadderPart } from "../../internal/templates/AutoMovieArchetypeLadder/declareLadderPart";

/** Fixed or leaning ladder with side rails and numbered rung contacts */
export namespace AutoMovieArchetypeLadder {
  /** A measure or symbolic expression passed to the compiler unchanged. */
  export type Measure = IAutoMovieModelDeclaration.IExpression<string>;

  /** Authored inputs of one Ladder construction. */
  export interface IInput {
    readonly [key: string]: unknown;
    readonly kind?: string;
    readonly rungs?: Measure;
    readonly spacing?: Measure;
    readonly width?: Measure;
    readonly rungDiameter?: Measure;
    readonly lean?: Measure;
    readonly height?: Measure;
    readonly mass?: Measure;
    readonly colors?: Readonly<Record<string, string>>;
  }

  /** Accepted authoring inputs. */
  export type IPartParams = IInput;

  /** Fixed or leaning ladder with side rails and numbered rung contacts */
  export function part(input: IPartParams = {}): IAutoMoviePartAssembly {
    return declareLadderPart(input);
  }
}