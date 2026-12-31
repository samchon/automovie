import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartDeclaredFrame,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { declareFlexBetween } from "../../internal/templates/declareFlexBetween";
import { declareFlexFrom } from "../../internal/templates/declareFlexFrom";
import type { IAutoMovieArchetypeMounted } from "./IAutoMovieArchetypeMounted";

/** Slender members bent between two supports or from one held place. */
export namespace AutoMovieArchetypeFlex {
  type Measure = IAutoMovieModelDeclaration.IExpression<string>;

  /** A member fixed on a span's slide, by its mount, with an optional place in the slide. */
  export type Placed = Omit<IAutoMovieArchetypeMounted.IFixed, "at"> & {
    readonly place?: IAutoMovieModelDeclaration.IBind<IAutoMoviePartDeclaredFrame, string>;
  };

  /** One span held at its ends, whose middle a slide moves. */
  export interface ISpan {
    readonly at: IAutoMoviePartRef;
    readonly sag: readonly [Measure, Measure];
    readonly form: "linear" | "cubic";
    readonly members: Readonly<Record<string, Placed>>;
    readonly carries?: Readonly<Record<string, Placed>>;
  }

  /** One bending leaf fixed at a port of the carrier. */
  export interface IFromMember {
    readonly member: IAutoMovieArchetypeMounted.IFixed;
    readonly bend: IAutoMovieModelDeclaration.IBind<
      Omit<IAutoMoviePartAssembly.IFreeBend.ISpec, "by">,
      string
    >;
  }

  /** The channel added by the template, or an existing channel and its full bend value. */
  export type Drive =
    | { readonly name: string; readonly bothWays?: true }
    | { readonly by: string; readonly full: Measure };

  /** Inputs of spans bending from a carrier port. */
  export interface IBetweenInput {
    readonly base: string;
    readonly body: IAutoMoviePart | IAutoMoviePartUse;
    readonly spans: Readonly<Record<string, ISpan>>;
    readonly publish?: IAutoMovieArchetypeMounted.Publish;
  }

  /** Inputs of members bending from ports of a carrier. */
  export interface IFromInput {
    readonly base: string;
    readonly body: IAutoMoviePart | IAutoMoviePartUse;
    readonly drive?: Drive;
    readonly members: Readonly<Record<string, IFromMember>>;
    readonly publish?: IAutoMovieArchetypeMounted.Publish;
  }

  /** Declare one sagging span for each entry of `spans`. */
  export function between(input: IBetweenInput): IAutoMoviePartAssembly {
    return declareFlexBetween(input);
  }

  /** Declare bending members fixed to a carrier and driven together or independently. */
  export function from(input: IFromInput): IAutoMoviePartAssembly {
    return declareFlexFrom(input);
  }
}
