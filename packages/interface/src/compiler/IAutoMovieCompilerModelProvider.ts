import type { IAutoMovieCompilerFinding, IAutoMovieResult } from "../errors";
import type { IAutoMovieTransform } from "../geometry/primitive/IAutoMovieTransform";
import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { AutoMovieAcousticMaterial } from "../material/AutoMovieAcousticMaterial";
import type { IAutoMovieImage } from "../material/IAutoMovieImage";
import type { IAutoMovieMaterial } from "../material/IAutoMovieMaterial";
import type { IAutoMovieBody } from "../model/IAutoMovieBody";
import type { IAutoMovieModel } from "../model/IAutoMovieModel";
import type { IAutoMovieModelArchives } from "../model/IAutoMovieModelArchives";
import type { IAutoMovieModelFit } from "../model/IAutoMovieModelFit";
import type { IAutoMovieModelOutput } from "../model/IAutoMovieModelOutput";
import type { IAutoMovieModelPart } from "../model/IAutoMovieModelPart";
import type { IAutoMovieModelPlace } from "../model/IAutoMovieModelPlace";
import type { IAutoMovieModelProducts } from "../model/IAutoMovieModelProducts";
import type { IAutoMovieModelReader } from "../model/IAutoMovieModelReader";
import type { IAutoMovieSkinRig } from "../model/IAutoMovieSkinRig";
import type { AutoMovieModelUnit } from "../model/declaration/AutoMovieModelUnit";
import type { IAutoMovieModelDeclaration } from "../model/declaration/IAutoMovieModelDeclaration";
import type { IAutoMovieMotionBranch } from "../motion/command/movement/IAutoMovieMotionBranch";
import type { IAutoMovieCompilerModel } from "./IAutoMovieCompilerModel";
import type { IAutoMovieCompilerQueryContext } from "./IAutoMovieCompilerQueryContext";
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

  /**
   * Register its queries once in a session, when it is first asked, and bind them to each request.
   *
   * `host` supplies shared model-service entries bound to the current registry, including
   * {@link IAutoMovieCompilerModelProvider.IHost.assemble} for lowering generated parts,
   * materials, rig, outputs and fits through the session's shared `model.assembly` query.
   */
  readonly install: (
    registry: IAutoMovieCompilerRegistry,
    host?: IAutoMovieCompilerModelProvider.IHost,
  ) => (
    request: IAutoMovieCompilerRequest,
  ) => IAutoMovieCompilerModelProvider.IView;
}
export namespace IAutoMovieCompilerModelProvider {
  /** Shared model-service entries supplied to providers when installed into a session registry. */
  export interface IHost {
    /**
     * Assemble generated parts, materials, rig, outputs and fits through the current
     * registry's shared `model.assembly` query, preserving `attachedBone`, `rig`, usable
     * partial models and located findings without calling back into providers.
     */
    readonly assemble: IAutoMovieCompilerModelProvider.Assemble;
  }

  /**
   * Assemble generated model parts through the session's shared `model.assembly` query.
   *
   * Returns a failed result carrying the usable partial `IAutoMovieModel` when recoverable
   * findings occur (such as invalid material, bone, output or fit references), or `null`
   * when no usable model can be assembled.
   */
  export type Assemble = (
    context: IAutoMovieCompilerQueryContext,
    input: IAutoMovieCompilerModelProvider.IAssembly,
  ) => IAutoMovieResult<
    IAutoMovieModel,
    IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>,
    IAutoMovieModel | null
  >;

  /** Generic generated model payload lowered through the shared `model.assembly` entry. */
  export interface IAssembly {
    /** Stable model id. */
    readonly id: string;

    /** Optional human-readable name. Omitted defaults to `id`. */
    readonly name?: string | null;

    /** Generated geometry pieces with their material, transform and optional `attachedBone` bindings. */
    readonly parts: readonly IAutoMovieModelPart[];

    /** Materials referenced by `parts`. */
    readonly materials: readonly IAutoMovieMaterial[];

    /** Optional rig whose links carry `parts` and skins and whose channels drive `outputs`. */
    readonly rig?: IAutoMovieSkinRig | null;

    /** Optional channel-to-part outputs (such as scale or morph responses). */
    readonly outputs?: readonly IAutoMovieModelOutput[];

    /** Optional inter-part fit allowances. */
    readonly fits?: readonly IAutoMovieModelFit[];

    /** Optional model-local images referenced by `materials`. */
    readonly images?: readonly IAutoMovieImage[];

    /** Optional whole-body mass and contact properties. */
    readonly body?: IAutoMovieBody | null;

    /** Optional declared contact affordances. */
    readonly affordances?: readonly IAutoMovieModelPlace[] | null;

    /** Optional model-attached lights. */
    readonly lights?: readonly IAutoMovieModel.ILight[];

    /** Optional per-part wind-bend stems. */
    readonly stems?: Readonly<Record<string, IAutoMovieMotionBranch>>;

    /** Optional fallback acoustic material. */
    readonly acoustic?: AutoMovieAcousticMaterial;
  }

  /** One provider within a request. */
  export interface IView {
    /** Give one of the listed products. */
    readonly product: IAutoMovieCompilerModel["product"];

    /**
     * Supply the generic generated assembly payload for `source` so `compile`, `prepare`
     * and derived model products route directly through the session's shared `model.assembly`
     * query without passing through `model.supplied` or assembling twice.
     *
     * Return `undefined` for declaration kinds that do not lower through `model.assembly`.
     */
    readonly assembly?: (
      source: IAutoMovieCompilerModel.ISource,
    ) =>
      | IAutoMovieResult<
          IAutoMovieCompilerModelProvider.IAssembly,
          IAutoMovieCompilerFinding<IAutoMovieModelReader.Finding | "stale">,
          IAutoMovieCompilerModelProvider.IAssembly | null
        >
      | undefined;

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
