import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareElevatorPart } from "../../internal/templates/AutoMovieArchetypeElevator/declareElevatorPart";

/** Elevator car and landing doors with interior and call contacts */
export namespace AutoMovieArchetypeElevator {
  /** A measure or symbolic expression passed to the compiler unchanged. */
  export type Measure = IAutoMovieModelDeclaration.IExpression<string>;

  /** Authored inputs of one Elevator construction. */
  export interface IInput {
    readonly [key: string]: unknown;
    readonly width?: Measure;
    readonly depth?: Measure;
    readonly returnDepth?: Measure;
    readonly door?: Measure;
    readonly height?: Measure;
    readonly doorHeight?: Measure;
    readonly callHeight?: Measure;
    readonly frame?: Measure;
    readonly leafGap?: Measure;
    readonly stationWidth?: Measure;
    readonly stationHeight?: Measure;
    readonly stationDepth?: Measure;
    readonly callButton?: Measure;
    readonly callTravel?: Measure;
    readonly buttonGap?: Measure;
    readonly panelPlate?: Measure;
    readonly panelMargin?: Measure;
    readonly mass?: Measure;
    readonly colors?: Readonly<Record<string, string>>;
  }

  /** Accepted authoring inputs. */
  export type IPartParams = IInput;

  /** Elevator car and landing doors with interior and call contacts */
  export function part(input: IPartParams = {}): IAutoMoviePartAssembly {
    return declareElevatorPart(input);
  }
}