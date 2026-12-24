import type { IAutoMovieCompilerFinding, IAutoMovieResult } from "../errors";
import type { IAutoMovieTransform } from "../geometry/primitive/IAutoMovieTransform";
import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieModelArchives } from "../model/IAutoMovieModelArchives";
import type { IAutoMovieModelProducts } from "../model/IAutoMovieModelProducts";
import type { IAutoMovieModelReader } from "../model/IAutoMovieModelReader";
import type { AutoMovieModelUnit } from "../model/declaration/AutoMovieModelUnit";
import type { IAutoMovieModelDeclaration } from "../model/declaration/IAutoMovieModelDeclaration";
import type { IAutoMovieCompilerModel } from "./IAutoMovieCompilerModel";
import type { IAutoMovieCompilerRegistry } from "./IAutoMovieCompilerRegistry";
import type { IAutoMovieCompilerRequest } from "./IAutoMovieCompilerRequest";
import type { IAutoMovieCompilerSelection } from "./IAutoMovieCompilerSelection";
import type { IAutoMovieDeclaration } from "./IAutoMovieDeclaration";

/**
 * Calculates the products of some kinds of declaration for the model service.
 *
 * The service reads the kinds and their products from here and knows none of
 * them itself. A product that is not listed is read from the drawing, `scene`,
 * as that of any other model.
 */
export interface IAutoMovieCompilerModelProvider {
  /** The products that it calculates of each kind. Every kind has one provider. */
  readonly products: Readonly<Partial<Record<IAutoMovieDeclaration["type"], readonly (keyof IAutoMovieModelProducts)[]>>>;

  /** The archives that it writes. Absent, none. Every archive has one provider. */
  readonly archives?: readonly (keyof IAutoMovieModelArchives)[];

  /** Register its queries once in a session, when it is first asked, and bind them to each request. */
  readonly install: (
    registry: IAutoMovieCompilerRegistry,
  ) => (
    request: IAutoMovieCompilerRequest,
  ) => IAutoMovieCompilerModelProvider.IView;
}
export namespace IAutoMovieCompilerModelProvider {
  /** One provider within a request. */
  export interface IView {
    /** Give one of the listed products. */
    readonly product: IAutoMovieCompilerModel["product"];

    /**
     * Read what a model mounted on one of its kinds needs. Absent, that is read from the
     * drawing, as that of any other model.
     */
    readonly carry?: (
      carrier: IAutoMovieCompilerSelection<IAutoMovieModelDeclaration.IAttachment["wearer"]["target"]>,
      request: IAutoMovieCompilerModelProvider.ICarrying,
    ) => IAutoMovieResult<
      IAutoMovieCompilerModelProvider.ICarrier,
      IAutoMovieCompilerFinding<IAutoMovieModelReader.Finding | "stale">,
      IAutoMovieCompilerModelProvider.ICarrier
    >;

    /** Write one of the listed archives. */
    readonly archive?: IAutoMovieCompilerModel["archive"];
  }

  /** What a mounted model asks of its carrier. */
  export interface ICarrying {
    /** The measures by which its dimensions follow the carrier. */
    readonly names: readonly string[];

    /** The site on which it is mounted, or `null` for a joint. */
    readonly site: string | null;

    /** Whether it comes to rest against the solids of the carrier. */
    readonly solids: boolean;
  }

  /** What was read of a carrier. What is missing has its finding beside this value. */
  export interface ICarrier {
    /**
     * The asked measures that it has, by name. A name that it does not know is left
     * out, and nothing else tells it.
     */
    readonly measured: Readonly<Record<string, IAutoMovieCompilerModelProvider.IMeasure>>;

    /** Its joints at rest, each in its parent, or `null` where they could not be read. */
    readonly bones: readonly IAutoMovieCompilerModelProvider.IBone[] | null;

    /** The asked site, or `null` where none was asked or it could not be read. */
    readonly site: IAutoMovieCompilerModelProvider.ISite | null;

    /**
     * Its solids by the joint in whose frame they are given, or `null` where none were
     * asked or they could not be read.
     */
    readonly solids: IAutoMovieModelProducts["solids"] | null;

    /** Whether it has no site of the asked name. Then nothing else tells it. */
    readonly unknown: boolean;
  }

  /** One measure with its unit. */
  export interface IMeasure {
    /** How much it is, in the unit. */
    readonly value: number;

    /** The unit. */
    readonly unit: AutoMovieModelUnit;
  }

  /** One joint at rest. */
  export interface IBone {
    /** Its name. */
    readonly bone: string;

    /** The joint that carries it, or `null`. */
    readonly parent: string | null;

    /** Its frame in that joint. */
    readonly rest: IAutoMovieTransform;
  }

  /** A site on the surface around a joint. */
  export interface ISite {
    /** The joint in whose frame the rest is given. */
    readonly bone: string;

    /** Where it is, metres. */
    readonly point: IAutoMovieVector3;

    /** Unit direction out of the surface. */
    readonly normal: IAutoMovieVector3;

    /** Unit tangent, forward. */
    readonly forward: IAutoMovieVector3;
  }
}
