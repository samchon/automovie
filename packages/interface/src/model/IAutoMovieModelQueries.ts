import type {
  IAutoMovieCompilerResult,
  IAutoMovieCompilerScope,
  IAutoMovieDeclaration,
} from "../compiler";
import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieModelProducts } from "./IAutoMovieModelProducts";
import type { IAutoMovieModelPublication } from "./IAutoMovieModelPublication";
import type { IAutoMovieModelReader } from "./IAutoMovieModelReader";
import type { AutoMovieModelMaterial } from "./declaration/AutoMovieModelMaterial";

/** Demand independent projections of a declared or supplied model. */
export interface IAutoMovieModelQueries {
  /**
   * A string selects a submitted model. A declaration is local to this call.
   * Its dependencies resolve in the current forest without replacing any root.
   */
  compile(model: IAutoMovieModelQueries.ISource): IAutoMovieCompilerResult<
    IAutoMovieModelPublication,
    IAutoMovieModelReader.Finding | "stale"
  >;

  /** Resolve only the requested rest product. An unavailable measurement refuses. */
  product<const Request extends IAutoMovieModelQueries.IProduct>(
    ...request: Request
  ): IAutoMovieCompilerResult<IAutoMovieModelProducts[Request[1]["type"]], IAutoMovieModelReader.Finding | "stale">;

  /** Bind the named sites and tables to this immutable model occurrence. */
  prepare(
    model: IAutoMovieModelQueries.ISource | IAutoMovieModelPublication,
    request: IAutoMovieModelReader.IPreparation,
  ): IAutoMovieCompilerResult<IAutoMovieModelReader, IAutoMovieModelReader.Finding | "stale">;
}

export namespace IAutoMovieModelQueries {
  /** A string selects the shared model id space. Other roots keep their tag. */
  export type ISource =
    | string
    | IInput<"model" | "supplied-model" | "human" | "skin" | "dressing">;

  /** Typed selection or one-shot declaration. */
  export type IInput<Tag extends IAutoMovieDeclaration["type"]> =
    | IKey<Tag>
    | Extract<IAutoMovieDeclaration, { type: Tag }>;

  /** An explicit selection is distinct from a local declaration. */
  export interface IKey<Tag extends IAutoMovieDeclaration["type"]> extends IAutoMovieCompilerScope {
    readonly target: Tag;
    readonly id: string;
  }

  /** Additional inputs required by the state or material being measured. */
  export interface IArguments {
    readonly section: { readonly name: string };
    readonly cut: { readonly dressing?: IKey<"dressing"> };
    readonly surface: { readonly part: string };
    readonly friction: { readonly part: string; readonly against: AutoMovieModelMaterial };
    /** Axis through a point in model metres, with a unit direction. */
    readonly moment: { readonly point: IAutoMovieVector3; readonly direction: IAutoMovieVector3 };
    readonly jointMoment: { readonly joint: string; readonly channel: string };
    readonly jointResistance: { readonly joint: string; readonly channel: string; readonly site: string };
  }

  /** Only products with distinct source requirements narrow the common input. */
  export type ISubject<Name extends keyof IAutoMovieModelProducts> =
    Name extends "anthropometry" | "measure" | "skeleton" | "jointTable" | "polygon"
      ? IInput<"human">
      : Name extends "skin"
        ? IInput<"skin">
        : Name extends "cut"
          ? IInput<"garment">
          : Name extends "wearer" | "section" | "layers"
            ? IInput<"dressing">
            : ISource | IAutoMovieModelPublication;

  /** Preserve the source, required arguments and inferred value together. */
  export type IProduct = {
    [Name in keyof IAutoMovieModelProducts]: readonly [
      model: ISubject<Name>,
      request: { readonly type: Name } & (Name extends keyof IArguments ? IArguments[Name] : unknown),
    ];
  }[keyof IAutoMovieModelProducts];
}
