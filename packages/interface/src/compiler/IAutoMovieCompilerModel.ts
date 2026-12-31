import type {
  AutoMovieModelMaterial,
  IAutoMovieBodyMeasure,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerSelection,
  IAutoMovieDeclaration,
  IAutoMovieFormCheck,
  IAutoMovieFormExpectation,
  IAutoMovieHumanPolygonLook,
  IAutoMovieModelArchives,
  IAutoMovieModelProducts,
  IAutoMovieModelPublication,
  IAutoMovieModelReader,
  IAutoMoviePreparedModelReader,
  IAutoMovieResult,
  IAutoMovieRigPose,
  IAutoMovieVector3,
} from "..";
import type { IAutoMovieGeneratorInputs } from "./IAutoMovieGeneratorInputs";
import type { IAutoMovieModelProductSubjects } from "./IAutoMovieModelProductSubjects";

/**
 * Demand independent projections of a declared or supplied model.
 */
export interface IAutoMovieCompilerModel {
  /**
   * Compile a registered model or an independent declaration.
   *
   * Resolve local dependencies in the current module without changing it.
   * Report independent errors in declaration order with their part paths and
   * current source chains. A failure still carries the publication: a faulty
   * statement is left out or takes the nearest admitted value, what hangs on it
   * names its error as the cause, and everything else is built. The value is
   * null only where nothing of the model could be built.
   * Compilation requires no renderer or graphics context.
   * A mesh used as a solid for mass or collision that has open boundaries,
   * inconsistent winding or no positive volume is drawn, and an error says which
   * of its measures are missing. A display mesh alone makes no claim of being a
   * solid.
   */
  compile(
    model: IAutoMovieCompilerModel.ISource,
  ): IAutoMovieResult<IAutoMovieModelPublication, IAutoMovieCompilerFinding<IAutoMovieModelReader.Finding | "stale">, IAutoMovieModelPublication | null>;

  /**
   * Resolve only the requested rest product.
   *
   * Asked by a declaration, a failure states what is wrong in the model and still
   * carries the product of what was built. Asked by a publication, it states only
   * what this product met, since the compilation has told the rest. The value is
   * null where the product does not exist, such as an unavailable measurement.
   */
  product<const Request extends IAutoMovieCompilerModel.IProduct>(
    ...request: Request
  ): IAutoMovieResult<
    IAutoMovieModelProducts[Request[1]["type"]],
    IAutoMovieCompilerFinding<IAutoMovieModelReader.Finding | "stale">,
    IAutoMovieModelProducts[Request[1]["type"]] | null
  >;

  /** Check a compiled or declared model against a geometric form expectation. */
  checkForm(
    model: IAutoMovieCompilerModel.ISource | IAutoMovieModelPublication,
    expectation: IAutoMovieFormExpectation,
  ): IAutoMovieResult<IAutoMovieFormCheck, IAutoMovieCompilerFinding<IAutoMovieModelReader.Finding | "stale">, IAutoMovieFormCheck | null>;

  /**
   * Derive a four-component tangent and handedness per vertex.
   *
   * A triangle without area in the texture takes the tangent of its neighbours. A
   * vertex whose triangles disagree on the frame has no single tangent, so the request
   * fails there: split the vertex at the seam first.
   */
  tangents(
    request: IAutoMovieCompilerModel.ITangents,
  ): IAutoMovieResult<Float32Array, IAutoMovieCompilerFinding<IAutoMovieModelReader.Finding | "stale">, null>;

  /** Verify the identity of a preparation and write its archive. */
  archive<Kind extends keyof IAutoMovieModelArchives>(
    kind: Kind,
    preparation: IAutoMovieModelArchives[Kind]["preparation"],
  ): IAutoMovieResult<IAutoMovieModelArchives[Kind]["archive"], IAutoMovieCompilerFinding<IAutoMovieModelReader.Finding | "stale">, null>;

  /** Bind the named sites and tables to this immutable model occurrence. */
  prepare(
    model: IAutoMovieCompilerModel.ISource | IAutoMovieModelPublication,
    request: IAutoMoviePreparedModelReader.IModelRequest,
  ): IAutoMovieResult<
    IAutoMoviePreparedModelReader,
    IAutoMovieCompilerFinding<IAutoMovieModelReader.Finding>,
    IAutoMoviePreparedModelReader | null
  >;
}

export declare namespace IAutoMovieCompilerModel {
  /** Binary32 mesh attributes in shared vertex order before splitting the surface. */
  export interface ITangents {
    /** XYZ triples in metres. */
    readonly positions: Float32Array;
    /** Unit XYZ triples. */
    readonly normals: Float32Array;
    /** One UV pair per vertex. */
    readonly uvs: Float32Array;
    /** Triangle indices or null for successive triples of vertices. */
    readonly indices: readonly number[] | Uint16Array | Uint32Array | null;
  }

  /** A string selects the shared model id space. Other roots keep their tag. */
  export type ISource =
    | string
    | IAutoMovieCompilerModel.IInput<
        "model" | "supplied-model" | "part-model" | Exclude<keyof IAutoMovieGeneratorInputs, "garment">
      >;

  /** Typed selection or one-shot declaration. */
  export type IInput<Tag extends IAutoMovieDeclaration["type"]> =
    | IAutoMovieCompilerSelection<Tag>
    | Extract<IAutoMovieDeclaration, Record<"type", Tag>>;

  /** Additional inputs required by the state or material being measured. */
  export interface IArguments {
    readonly bodyMeasure: IAutoMovieCompilerModel.IBodyMeasure;
    readonly site: IAutoMovieCompilerModel.ISite;
    readonly appearance: IAutoMovieCompilerModel.IAppearance;
    readonly polygon: IAutoMovieHumanPolygonLook;
    readonly wearer: IAutoMovieCompilerModel.IWearer;
    readonly wearerSkin: IAutoMovieCompilerModel.IWearerSkin;
    readonly section: IAutoMovieCompilerModel.ISection;
    readonly cut: IAutoMovieCompilerModel.ICut;
    readonly surface: IAutoMovieCompilerModel.ISurface;
    readonly friction: IAutoMovieCompilerModel.IFriction;
    /** Axis through a point in model metres, with a unit direction. */
    readonly moment: IAutoMovieCompilerModel.IMoment;
    readonly jointMoment: IAutoMovieCompilerModel.IJointMoment;
    readonly jointResistance: IAutoMovieCompilerModel.IJointResistance;
  }

  /** Resolve only the observations required for the named measurement. */
  export interface IBodyMeasure {
    readonly name: keyof IAutoMovieBodyMeasure;
  }

  /** One place of a body whose generator measures its places one by one. */
  export interface ISite {
    /**
     * Name under which the generator measures the place. A name that it does not have,
     * and a place whose measures are missing, are refused.
     */
    readonly site: string;
  }

  /** Apply the subject's surface choices to the neutral skin. */
  export interface IAppearance {
    /**
     * Square skin image edge in pixels. Where the face does not fit into it, the image
     * is drawn larger. An edge that is no positive whole number gives the default. A
     * warning tells either. Changing this size leaves the anatomical bind unchanged.
     *
     * @minimum 1
     * @multipleOf 1
     * @default 4096
     */
    readonly size?: number;
  }

  /** Select the surface and optional drawing from one carrier snapshot. */
  export interface IWearer {
    /** Pose for fitting, in rig coordinate units. Omit for the declared rest stance. */
    readonly stance?: readonly IAutoMovieRigPose.IValue[];
    /** Request the matching drawing. False or omission skips that work. */
    readonly draw?: boolean;
  }

  /** Request the weighted skin and its binding at the selected accuracy. */
  export interface IWearerSkin {
    /**
     * Maximum surface deviation in metres. Zero keeps every source vertex.
     * Omit for the dressing's declared accuracy.
     *
     * @minimum 0
     */
    readonly deviation?: number;
  }

  export interface ISection {
    readonly name: string;
  }

  export interface ICut {
    readonly dressing?: IAutoMovieCompilerSelection<"dressing">;
  }

  export interface ISurface {
    readonly part: string;
  }

  export interface IFriction {
    /**
     * A part id selects its surface or the model material when uncoated.
     * Use null for the model's declared support contact material (`physics.rests`).
     * A missing contact material has no answer, and neither has a pair of which nobody
     * measured anything.
     */
    readonly part: string | null;
    /** Material of the actual opposing surface. */
    readonly against: AutoMovieModelMaterial;
  }

  export interface IMoment {
    readonly point: IAutoMovieVector3;
    readonly direction: IAutoMovieVector3;
  }

  export interface IJointMoment {
    readonly joint: string;
    readonly channel: string;
  }

  export interface IJointResistance {
    readonly joint: string;
    readonly channel: string;
    readonly site: string;
    /**
     * Tangential force overcoming dry friction at the named site, in newtons.
     *
     * @minimum 0
     */
    readonly force: number;
  }

  /** Only products registered in `IAutoMovieModelProductSubjects` narrow the common model input. */
  export type ISubject<Name extends keyof IAutoMovieModelProducts> =
    Name extends keyof IAutoMovieModelProductSubjects
      ? IAutoMovieCompilerModel.IInput<
          IAutoMovieModelProductSubjects[Name] & IAutoMovieModelProductSubjects.Tag
        >
      : IAutoMovieCompilerModel.ISource | IAutoMovieModelPublication;

  /** One product discriminator, independent of the source's spelling. */
  export interface ISelection<Name extends keyof IAutoMovieModelProducts> {
    readonly type: Name;
  }

  /** Preserve the source, required arguments and inferred value together. */
  export type IProduct = {
    [Name in keyof IAutoMovieModelProducts]: readonly [
      model: IAutoMovieCompilerModel.ISubject<Name>,
      request: IAutoMovieCompilerModel.ISelection<Name> & (Name extends keyof IAutoMovieCompilerModel.IArguments ? IAutoMovieCompilerModel.IArguments[Name] : unknown),
    ];
  }[keyof IAutoMovieModelProducts];
}
