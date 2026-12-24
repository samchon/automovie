import type {
  AutoMovieHumanJointName,
  AutoMovieHumanPoseChannel,
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  AutoMovieHumanoidSocket,
  AutoMovieModelMaterial,
  IAutoMovieBodyMeasure,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerSelection,
  IAutoMovieDeclaration,
  IAutoMovieFormCheck,
  IAutoMovieFormExpectation,
  IAutoMovieHelperPose,
  IAutoMovieHumanInput,
  IAutoMovieJointAxes,
  IAutoMovieMesh,
  IAutoMovieModelProducts,
  IAutoMovieModelPublication,
  IAutoMovieModelReader,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieResolveHumanoidRingModules,
  IAutoMovieRestFrame,
  IAutoMovieResult,
  IAutoMovieSkeleton,
  IAutoMovieVector3,
} from "..";

/**
 * Demand independent projections of a declared or supplied model.
 *
 * @todo Waits for the engine to resolve joints by the identifiers a rig
 *   declares. Then a joint identifier, resolved to an index once, replaces the
 *   bone names here.
 */
export interface IAutoMovieCompilerModel {
  /** Bind ordered Human surface frames once. A reader keeps its measurements across edits and close. */
  prepareSites(
    source: IAutoMovieCompilerModel.IInput<"human">,
    sites: readonly IAutoMovieCompilerModel.IHumanoidSite["site"][],
  ): IAutoMovieResult<IAutoMovieCompilerModel.ISites, IAutoMovieCompilerFinding, null>;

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
   * Refuse singular or nonconformal UV charts and conflicting frames at a
   * shared vertex. An exported basis must agree with derivative shading.
   */
  tangents(
    request: IAutoMovieCompilerModel.ITangents,
  ): IAutoMovieResult<Float32Array, IAutoMovieCompilerFinding<IAutoMovieModelReader.Finding | "stale">, null>;

  /** Resolve polygon sections from measured bind bones without constructing a skin. */
  rings(
    bones: readonly IAutoMovieResolveHumanoidRingModules.IBone[],
  ): IAutoMovieResult<IAutoMovieCompilerModel.IRings, IAutoMovieCompilerFinding<IAutoMovieModelReader.Finding | "stale">, null>;

  /**
   * Bind the emitted polygon parts to the collision profile once per body.
   *
   * Reject duplicate identifiers and ambiguous carriers. Keep parts without
   * a carrier eligible for collision with every other part.
   */
  polygonContacts(
    profile: IAutoMovieCompilerModel.IPolygonContactProfile,
    partIds: readonly string[],
  ): IAutoMovieResult<IAutoMovieCompilerModel.IPolygonContacts, IAutoMovieCompilerFinding<IAutoMovieModelReader.Finding | "stale">, null>;

  /** Verify the preparation identity and encode the skin with its supplied skeleton. */
  encodeSkin(
    preparation: IAutoMovieModelProducts.ISkinPreparation,
  ): IAutoMovieResult<IAutoMovieModelProducts.ISkinArchive, IAutoMovieCompilerFinding<IAutoMovieModelReader.Finding | "stale">, null>;

  /** Bind the named sites and tables to this immutable model occurrence. */
  prepare(
    model: IAutoMovieCompilerModel.ISource | IAutoMovieModelPublication,
    request: IAutoMovieModelReader.IPreparation,
  ): IAutoMovieResult<IAutoMovieModelReader, IAutoMovieCompilerFinding<IAutoMovieModelReader.Finding | "stale">, IAutoMovieModelReader | null>;

  /** Prepare pure-geometry rest-pose implicit skin contact and corrective displacement bindings. */
  prepareSkinContact(
    request: IAutoMovieCompilerModel.ISkinContactRequest,
  ): IAutoMovieCompilerModel.ISkinContactBinding;
}

export declare namespace IAutoMovieCompilerModel {
  export interface ISites {
    readonly sites: readonly IAutoMovieModelProducts.IHumanoidSite[];
    /** Project onto world-space carrier bones in request order. Missing carriers refuse the batch. */
    read(bones: IAutoMovieResolvedBones): IAutoMovieResult<readonly IAutoMovieCompilerModel.IPlacedSite[], IAutoMovieCompilerFinding, null>;
  }

  export interface IPlacedSite {
    /** World position in metres. */
    readonly point: IAutoMovieVector3;
    /** Outward unit normal. */
    readonly normal: IAutoMovieVector3;
    /** Site to world, with +Y outward and +Z forward. */
    readonly rotation: IAutoMovieQuaternion;
  }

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
    | IAutoMovieCompilerModel.IInput<"model" | "supplied-model" | "human" | "skin" | "dressing">;

  /** Typed selection or one-shot declaration. */
  export type IInput<Tag extends IAutoMovieDeclaration["type"]> =
    | IAutoMovieCompilerSelection<Tag>
    | Extract<IAutoMovieDeclaration, Record<"type", Tag>>;

  /** Additional inputs required by the state or material being measured. */
  export interface IArguments {
    readonly bodyMeasure: IAutoMovieCompilerModel.IBodyMeasure;
    readonly control: IAutoMovieCompilerModel.IControl;
    readonly kinematics: IAutoMovieCompilerModel.IKinematics;
    readonly humanoidSite: IAutoMovieCompilerModel.IHumanoidSite;
    readonly polygonModules: IAutoMovieCompilerModel.IPolygonModules;
    readonly appearance: IAutoMovieCompilerModel.IAppearance;
    readonly dressed: IAutoMovieCompilerModel.IDressed;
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

  export interface IControl {
    readonly path: AutoMovieHumanPoseChannel;
    readonly pose: IAutoMovieHumanInput.IPose;
  }

  /** Select one material frame from the measured side of the body. */
  export interface IHumanoidSite {
    /**
     * Select a measured socket or region. Refuse missing measurements.
     * A palm bearing places a flat support through the mid-hand while
     * clearing the fixed thumb root. Moving digits still require a pose.
     */
    readonly site:
      | AutoMovieHumanoidSocket
      | AutoMovieHumanoidRegion
      | "palmBearingLeft"
      | "palmBearingRight";
  }

  /** Pose the measured modules on the canonical rig. */
  export interface IPolygonModules {
    /** Sparse canonical pose. Omit to request the T-pose bind. */
    readonly pose?: IAutoMoviePose;
  }

  /** Apply the subject's surface choices to the neutral skin. */
  export interface IAppearance {
    /**
     * Square skin image edge in pixels. Refuse an image too small for the
     * face charts. Changing this size leaves the anatomical bind unchanged.
     *
     * @minimum 1
     * @multipleOf 1
     * @default 4096
     */
    readonly size?: number;
  }

  export interface IKinematics {
    readonly pose: IAutoMovieHumanInput.IPose;
    /**
     * Request these joint frames or omit for the full skeleton.
     *
     * Require observed pivots, parents and frame references for the requested
     * chains and validate all supplied pose channels. An unrelated branch,
     * bind registration and skin measurements are not prerequisites.
     */
    readonly joints?: readonly AutoMovieHumanJointName[];
  }

  export interface IDressed {
    readonly pose: IAutoMovieHumanInput.IPose;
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

  /** Neutral sections in the bind frame, retaining the bone of each module. */
  export interface IRings {
    readonly modules: readonly IAutoMovieResolveHumanoidRingModules.IModule[];
    /**
     * Permitted surface compression in metres.
     *
     * @minimum 0
     */
    readonly give: number;
  }

  /**
   * What decides which polygon parts can collide. A complete physical profile
   * and the neutral `humanSegments` product both carry it.
   */
  export type IPolygonContactProfile = Pick<
    IAutoMovieModelProducts.IHumanSegments,
    "segments" | "collisionExclusions" | "joints"
  >;

  /** Contact policy for the displayed polygon parts, independent of their pose. */
  export interface IPolygonContacts extends Pick<IAutoMovieCompilerModel.IRings, "give"> {
    /** Each excluded unordered pair of distinct part identifiers occurs once. */
    readonly exclusions: readonly (readonly [string, string])[];
  }

  /** Request to prepare pure-geometry implicit skin contact and corrective displacement bindings. */
  export interface ISkinContactRequest {
    readonly mesh: IAutoMovieMesh;
    readonly skeleton: IAutoMovieSkeleton;
    readonly jointAxes?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>;
    readonly restFrames?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>;
  }

  /** Pure-geometry skin contact and corrective displacement binding. */
  export interface ISkinContactBinding {
    readonly restBones: readonly IAutoMovieResolvedBone[];
    readonly hasContact: boolean;
    readonly hasCorrectives: boolean;
    /** Compute posed rest-space displacements into caller-owned buffers. */
    evaluate(input: {
      readonly bones: readonly IAutoMovieResolvedBone[];
      readonly weights?: readonly (number | undefined)[];
      readonly helpers?: readonly IAutoMovieHelperPose[];
      readonly outPositions: Float32Array;
      readonly outNormals?: Float32Array;
    }): {
      readonly regions: number;
      readonly displacedCount: number;
      /** What the surface does not meet of its strain. Absent where it meets all. */
      readonly missed?: {
        /** Share of the load of the fit to the driven shape that is left over, from 0 to 1. */
        readonly load: number;
        /** Whether a triangle is longer in one direction than the strain allows. */
        readonly stretched: boolean;
        /** Whether the bound against triangles that lean or turn over was given up for that of the stretch. */
        readonly leaned: boolean;
        /** Vertices that the joints press flat, whose shift no displacement at rest gives as a whole. */
        readonly flat: number;
      };
    };
  }

  /** Only products with distinct source requirements narrow the common input. */
  export type ISubject<Name extends keyof IAutoMovieModelProducts> =
    Name extends "tailorMeasurements" | "bodySections" | "anthropometry" | "measure" | "bodyMeasure" | "skeleton" | "humanoid" | "humanoidSite" | "humanSegments" | "jointTable" | "polygon" | "polygonBind" | "polygonModules" | "kinematics" | "control"
      ? IAutoMovieCompilerModel.IInput<"human">
      : Name extends "skin" | "skinPreparation" | "appearance"
        ? IAutoMovieCompilerModel.IInput<"skin">
        : Name extends "rig"
          ? IAutoMovieCompilerModel.IInput<"human" | "skin">
          : Name extends "cut"
            ? IAutoMovieCompilerModel.IInput<"garment">
            : Name extends "wearer" | "wearerSkin" | "garmentMeasurements" | "section" | "layers" | "fit" | "dressed"
              ? IAutoMovieCompilerModel.IInput<"dressing">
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
