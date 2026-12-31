import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartLine,
} from "@automovie/interface";

import { declareSpanLineHanging } from "../../internal/primitives/span-line/declareSpanLineHanging";
import { declareSpanLineTaut } from "../../internal/primitives/span-line/declareSpanLineTaut";

/** Routed lines spanning moving child ports, taut or hanging under slack length. */
export namespace AutoMovieArchetypeSpanLine {
  /** Bindable line declaration accepted by an assembly's `lines` map. */
  export type ILine = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLine, string>;

  /** Shared ends, guides, section and appearance of one routed line. */
  export type IBaseInput =
    & Omit<ILine, "from" | "to" | "length" | "hangs">
    & {
      readonly from: ILine["from"];
      readonly to: ILine["to"];
    };

  /** A line that runs tight between its anchored ends and guides. */
  export interface ITautInput extends IBaseInput {
    readonly length?: never;
    readonly hangs?: never;
  }

  /** A line with rest length that hangs wherever the way is shorter. */
  export interface IHangingInput extends IBaseInput {
    /** Rest length in metres, including any slack beyond its ends. */
    readonly length: NonNullable<ILine["length"]>;
    /** Free stretches that take slack, counted from 0 at `from`. */
    readonly hangs?: NonNullable<ILine["hangs"]>;
  }

  /** Declare a line that stays tight between anchored ports and guides. */
  export function taut(input: ITautInput): ILine {
    return declareSpanLineTaut(input);
  }

  /** Declare a line with rest length that hangs where the way is shorter. */
  export function hanging(input: IHangingInput): ILine {
    return declareSpanLineHanging(input);
  }
}
