import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareFireHydrantPart } from "../../internal/templates/AutoMovieArchetypeFireHydrant/declareFireHydrantPart";

/** Fire hydrant body, bonnet nut and three outlets */
export namespace AutoMovieArchetypeFireHydrant {
  /** A measure or symbolic expression passed to the compiler unchanged. */
  export type Measure = IAutoMovieModelDeclaration.IExpression<string>;

  /** Authored inputs of one FireHydrant construction. */
  export interface IInput {
    readonly [key: string]: unknown;
    readonly diameter?: Measure;
    readonly height?: Measure;
    readonly hoseBore?: Measure;
    readonly hoseReach?: Measure;
    readonly mass?: Measure;
    readonly nozzleHeight?: Measure;
    readonly nut?: Measure;
    readonly nutHeight?: Measure;
    readonly nutTurn?: Measure;
    readonly pumperBore?: Measure;
    readonly pumperReach?: Measure;
    readonly outlets?: readonly string[];
    readonly colors?: Readonly<Record<string, string>>;
  }

  /** Accepted authoring inputs. */
  export type IPartParams = IInput;

  /** Fire hydrant body, bonnet nut and three outlets */
  export function part(input: IPartParams = {}): IAutoMoviePartAssembly {
    return declareFireHydrantPart(input);
  }
}