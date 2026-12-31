import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartLine,
  IAutoMoviePartRef,
  IAutoMoviePartSlot,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { declareTetherPart } from "../../internal/templates/declareTetherPart";
import type { IAutoMovieArchetypeMounted } from "./IAutoMovieArchetypeMounted";

/** A load that swings, aims and twists from an anchor on a visible line. */
export namespace AutoMovieArchetypeTether {
  type Measure = IAutoMovieModelDeclaration.IExpression<string>;

  /** Angular travel of a free hinge, degrees, or `"endless"`. */
  export type Range = IAutoMoviePartAxis["range"];

  /** One load on a line from an anchor of the carrier. */
  export interface ILoad {
    readonly part: IAutoMoviePart | IAutoMoviePartUse;
    readonly demand: IAutoMoviePartSlot.IDemand & { readonly mount: string };
    readonly publish?: IAutoMovieArchetypeMounted.IBase["publish"];
    /** Anchor port of the carrier. */
    readonly at: IAutoMoviePartRef;
    /** Place of the load at rest, metres in the frame of the anchor. */
    readonly to: readonly [Measure, Measure, Measure];
    /** Axis of swing in the frame of the anchor; the line at rest when absent. */
    readonly about?: readonly [Measure, Measure, Measure];
    readonly swing: Range;
    readonly aim: Range;
    readonly twist?: Range;
    readonly draw?: {
      readonly range: readonly [Measure, Measure];
      readonly toward: "anchor" | "load";
    };
    readonly line: IAutoMovieModelDeclaration.IBind<
      Omit<IAutoMoviePartLine, "from" | "to"> & {
        readonly from?: IAutoMoviePartLine.IPlace;
      },
      string
    >;
    readonly names?: Partial<Record<"swing" | "aim" | "twist" | "draw", string>>;
  }

  /** Inputs of a carrier and the loads that hang from its ports. */
  export interface IInput {
    readonly base: string;
    readonly body: IAutoMoviePart | IAutoMoviePartUse;
    readonly loads: Readonly<Record<string, ILoad>>;
    readonly publish?: IAutoMovieArchetypeMounted.Publish;
  }

  /** Declare a carrier with one free load for each entry of `loads`. */
  export function part(input: IInput): IAutoMoviePartAssembly {
    return declareTetherPart(input);
  }
}
