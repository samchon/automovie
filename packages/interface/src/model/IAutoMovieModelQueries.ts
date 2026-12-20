import type { IAutoMovieCompilerResult, IAutoMovieCompilerScope } from "../compiler";
import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieModelProducts } from "./IAutoMovieModelProducts";
import type { IAutoMovieModelPublication } from "./IAutoMovieModelPublication";
import type { IAutoMovieModelReader } from "./IAutoMovieModelReader";
import type { IAutoMovieSuppliedModel } from "./IAutoMovieSuppliedModel";
import type { IAutoMovieModelDeclaration } from "./declaration/IAutoMovieModelDeclaration";
import type { AutoMovieModelMaterial } from "./declaration/AutoMovieModelMaterial";

/** Demand independent projections of a declared or supplied model. */
export interface IAutoMovieModelQueries {
  /**
   * A string selects a submitted model. A declaration is local to this call.
   * Its dependencies resolve in the current forest without replacing any root.
   */
  compile(model: string | IAutoMovieModelDeclaration | IAutoMovieSuppliedModel | IAutoMovieModelQueries.IKey): IAutoMovieCompilerResult<
    IAutoMovieModelPublication,
    IAutoMovieModelReader.Finding | "stale"
  >;

  /** Resolve only the requested rest product. An unavailable measurement refuses. */
  product<const Request extends IAutoMovieModelQueries.IProduct>(
    model: string | IAutoMovieModelPublication | IAutoMovieModelQueries.IKey,
    request: Request,
  ): IAutoMovieCompilerResult<IAutoMovieModelProducts[Request["type"]], IAutoMovieModelReader.Finding | "stale">;

  /** Bind the named sites and tables to this immutable model occurrence. */
  prepare(
    model: string | IAutoMovieModelPublication | IAutoMovieModelQueries.IKey,
    request: IAutoMovieModelReader.IPreparation,
  ): IAutoMovieCompilerResult<IAutoMovieModelReader, IAutoMovieModelReader.Finding | "stale">;
}

export namespace IAutoMovieModelQueries {
  /** Omit the scope for a standalone model. Placed draws belong to their entry. */
  export interface IKey extends IAutoMovieCompilerScope {
    readonly modelId: string;
  }

  /** Additional inputs required by the state or material being measured. */
  export interface IArguments {
    readonly surface: { readonly part: string };
    readonly friction: { readonly part: string; readonly against: AutoMovieModelMaterial };
    /** Axis through a point in model metres, with a unit direction. */
    readonly moment: { readonly point: IAutoMovieVector3; readonly direction: IAutoMovieVector3 };
    readonly jointMoment: { readonly joint: string; readonly channel: string };
    readonly jointResistance: { readonly joint: string; readonly channel: string; readonly site: string };
  }

  /** Distribute over the product name so a union cannot lose required arguments. */
  export type IProduct = {
    [Name in keyof IAutoMovieModelProducts]:
      { readonly type: Name } &
      (Name extends keyof IArguments ? IArguments[Name] : unknown);
  }[keyof IAutoMovieModelProducts];
}
