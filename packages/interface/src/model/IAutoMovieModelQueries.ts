import type {
  IAutoMovieCompilerSelection,
  IAutoMovieDeclaration,
} from "../compiler";
import type { IAutoMovieCompilerFinding, IAutoMovieResult } from "../errors";
import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { AutoMovieHumanJointName, AutoMovieHumanPoseChannel, IAutoMovieHumanInput } from "../human";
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
  compile(model: IAutoMovieModelQueries.ISource): IAutoMovieResult<IAutoMovieModelPublication, IAutoMovieCompilerFinding<IAutoMovieModelReader.Finding | "stale">, null>;

  /** Resolve only the requested rest product. An unavailable measurement refuses. */
  product<const Request extends IAutoMovieModelQueries.IProduct>(
    ...request: Request
  ): IAutoMovieResult<IAutoMovieModelProducts[Request[1]["type"]], IAutoMovieCompilerFinding<IAutoMovieModelReader.Finding | "stale">, null>;

  /** Bind the named sites and tables to this immutable model occurrence. */
  prepare(
    model: IAutoMovieModelQueries.ISource | IAutoMovieModelPublication,
    request: IAutoMovieModelReader.IPreparation,
  ): IAutoMovieResult<IAutoMovieModelReader, IAutoMovieCompilerFinding<IAutoMovieModelReader.Finding | "stale">, null>;
}

export namespace IAutoMovieModelQueries {
  /** A string selects the shared model id space. Other roots keep their tag. */
  export type ISource =
    | string
    | IInput<"model" | "supplied-model" | "human" | "skin" | "dressing">;

  /** Typed selection or one-shot declaration. */
  export type IInput<Tag extends IAutoMovieDeclaration["type"]> =
    | IAutoMovieCompilerSelection<Tag>
    | Extract<IAutoMovieDeclaration, { type: Tag }>;

  /** Additional inputs required by the state or material being measured. */
  export interface IArguments {
    readonly control: { readonly path: AutoMovieHumanPoseChannel; readonly pose: IAutoMovieHumanInput.IPose };
    readonly kinematics: { readonly pose: IAutoMovieHumanInput.IPose; readonly joints?: readonly AutoMovieHumanJointName[] };
    readonly dressed: { readonly pose: IAutoMovieHumanInput.IPose };
    readonly section: { readonly name: string };
    readonly cut: { readonly dressing?: IAutoMovieCompilerSelection<"dressing"> };
    readonly surface: { readonly part: string };
    readonly friction: { readonly part: string; readonly against: AutoMovieModelMaterial };
    /** Axis through a point in model metres, with a unit direction. */
    readonly moment: { readonly point: IAutoMovieVector3; readonly direction: IAutoMovieVector3 };
    readonly jointMoment: { readonly joint: string; readonly channel: string };
    readonly jointResistance: { readonly joint: string; readonly channel: string; readonly site: string };
  }

  /** Only products with distinct source requirements narrow the common input. */
  export type ISubject<Name extends keyof IAutoMovieModelProducts> =
    Name extends "anthropometry" | "measure" | "skeleton" | "jointTable" | "polygon" | "kinematics" | "control"
      ? IInput<"human">
      : Name extends "skin"
        ? IInput<"skin">
        : Name extends "cut"
          ? IInput<"garment">
          : Name extends "wearer" | "section" | "layers" | "dressed"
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
