import type {
  IAutoMovieExportAdmission,
  IAutoMovieExportDelivery,
  IAutoMovieExportError,
  IAutoMovieExportModel,
  IAutoMovieExportModule,
  IAutoMovieExportOutcome,
  IAutoMovieExportReport,
  IAutoMovieExportRequest,
  IAutoMovieExportResource,
  IAutoMovieExportScene,
  IAutoMovieExportSignal,
  IAutoMovieExportSource,
  IAutoMovieExportTimeline,
  IAutoMovieExportTimelineModule,
  IAutoMovieGarmentLayer,
  IAutoMovieImage,
  IAutoMovieMaterial,
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMoviePlaybackEditorialMarker,
  IAutoMovieResult,
  IAutoMovieSceneDisplay,
  IAutoMovieSkinRig,
} from "@automovie/interface";

import { admitExport } from "../internal/delivery/admission/admitExport";
import { exportModel } from "../internal/delivery/admission/exportModel";
import { exportScene } from "../internal/delivery/admission/exportScene";
import { garmentExport } from "../internal/delivery/admission/garmentExport";
import { garmentSource as bindGarmentSource } from "../internal/delivery/admission/garmentSource";
import { writeExport } from "../internal/delivery/admission/writeExport";
import { captureEditedShape } from "../internal/delivery/shape/captureEditedShape";
import { garmentSurfaces as stateGarmentSurfaces } from "../internal/delivery/surface/garmentSurfaces";
import { surfaceSource } from "../internal/delivery/surface/surfaceSource";
import { writeExportTimeline } from "../internal/delivery/timeline/writeExportTimeline";
import { listExportWriters } from "../internal/delivery/writer/listExportWriters";

/**
 * Portable delivery of admitted models, scenes and finished cuts.
 *
 * The bodies of a staged motion are drawn to be read, so `AutoMovieRenderExport.performance` of
 * `@automovie/render` states the delivery of a staged performance.
 */
export namespace AutoMovieExport {
  /**
   * Bind recorded surfaces of any kind, such as a flag, water or cloth, to a model.
   *
   * Rest evaluation writes the surfaces at `second`. A clip writes their motion as morph
   * targets. It keeps only the recorded seconds that the `position-m` budget of `morph`
   * requires and reports the greatest distance of the others. Without that budget a
   * second is left out only where the motion between its neighbours is straight.
   */
  export function surfaces(props: ISurfaces): IAutoMovieExportSource {
    return surfaceSource(props);
  }

  /**
   * State the layers of an outfit as surfaces, to export them in motion or beside others.
   *
   * @param times Seconds in order, inside the interval of every layer. Omit them for the
   *   recorded seconds of each layer, or its first and last second where it states none.
   */
  export function garmentSurfaces(
    layers: readonly IAutoMovieGarmentLayer[],
    times?: readonly number[],
  ): ISurface[] {
    return stateGarmentSurfaces(layers, times);
  }

  /** Recorded surfaces that form one model. */
  export interface ISurfaces {
    /** Model ID of the request. */
    readonly model: string;

    /** Revision that identifies the complete record. */
    readonly revision: string;

    /**
     * Surfaces with distinct identifiers. Those with one material ID need equal materials.
     *
     * @minItems 1
     */
    readonly surfaces: readonly ISurface[];

    /**
     * Recorded second that rest evaluation writes. A surface that does not cover it keeps
     * its nearest recorded shape, with a finding.
     */
    readonly second: number;

    /**
     * Name of the motion. Its clock starts at the earliest second of all surfaces. Omit
     * to permit rest evaluation only.
     */
    readonly clip?: string;

    /** Embedded images of the materials. */
    readonly images?: readonly IAutoMovieImage[];

    /** External images of the materials. */
    readonly resources?: readonly IAutoMovieExportResource[];
  }

  /** A surface whose vertices a producer has recorded. */
  export interface ISurface {
    /**
     * Identity within the model.
     *
     * @minLength 1
     */
    readonly id: string;

    /** Name for the reader, or null. */
    readonly name: string | null;

    /** Whole material. The recipient's extensions decide what the file can hold. */
    readonly material: IAutoMovieMaterial;

    /** First and last second at which the surface exists. */
    readonly interval: {
      readonly start: number;
      readonly end: number;
    };

    /** Recorded seconds in increasing order. */
    readonly times: readonly number[];

    /**
     * Read the surface at a second of its interval, or null if none is recorded. The
     * arrays may be reused by the next call.
     */
    readonly sample: (second: number) => ISurfaceSample | null;
  }

  /** A surface at one second. */
  export interface ISurfaceSample {
    /** Vertices in world metres, without a skin, a morph or a contact field. */
    readonly mesh: IAutoMovieMesh;

    /** What the producer knows and the surface does not state. */
    readonly lost?: readonly IAutoMovieExportOutcome[];
  }

  /**
   * Bind an outfit to a production module's model and revision. Acquisition
   * samples the layers at the chosen second for each independent delivery.
   */
  export function garmentSource(
    request: Pick<IAutoMovieExportModel, "model" | "revision">,
    layers: readonly IAutoMovieGarmentLayer[],
    t: number,
  ): IAutoMovieExportSource {
    return bindGarmentSource(request, layers, t);
  }

  /**
   * Export the visible layers at one production second as a world-space model.
   * Use rest evaluation. The physics and the animation that the snapshot omits are
   * findings unless the request permits them as unsupported. The request revision must identify the complete recorded outfit and time.
   */
  export function garment(
    request: IAutoMovieExportModel,
    layers: readonly IAutoMovieGarmentLayer[],
    t: number,
  ): IAutoMovieResult<IAutoMovieExportAdmission, IAutoMovieExportError, IAutoMovieExportReport> {
    return garmentExport(request, layers, t);
  }

  /** The request is serializable. The source owns its immutable inputs. */
  export interface IProps {
    /** One subject and its recipient, clock and loss policy. */
    readonly request: IAutoMovieExportRequest;

    /** Provider scoped to the requested generation. */
    readonly source: IAutoMovieExportSource;

    /**
     * Whether nodes, meshes and materials carry the identifiers of the source, so that
     * a person or a program finds a joint by its name. Choose `"none"` for a file whose
     * reader must not learn them. Clips keep the names that the request gives.
     *
     * @default "source"
     */
    readonly names?: "source" | "none";
  }

  /**
   * Acquire an immutable generation and check delivery prerequisites.
   *
   * Capture happens synchronously before resource loading. On success dispose
   * the returned admission when finished. Its `warnings` name in order what the
   * delivery goes on without. It fails only where no file can come of the request:
   * a limit of the request, another revision or nothing left to write. Failure
   * releases the generation and returns the partial report. Neither result writes files.
   */
  export function admit(
    props: IProps,
  ): IAutoMovieResult<IAutoMovieExportAdmission, IAutoMovieExportError, IAutoMovieExportReport> {
    return admitExport(props);
  }

  /**
   * State the request and the source of one model at rest or with its clips.
   *
   * Every feature that the model has is required, only what a file of binary32 numbers
   * and linear keys has to change is allowed, and nothing limits the size. Pass the
   * result to {@link write}, or to {@link admit} to look at the plan first.
   */
  export function model(props: IModelProps): IProps {
    return exportModel(props);
  }

  /**
   * State the request and the source of one scene at rest or with its clips.
   *
   * As {@link model} does for one model, it requires every feature that the models have, allows
   * only what a file has to change and limits no size. A clip addresses a link or a part as
   * `["scene", sceneId, "placement", placementId, "joint" | "part", id]`.
   */
  export function scene(props: ISceneProps): IProps {
    return exportScene(props);
  }

  /** One scene, its models and the program that will read it. */
  export interface ISceneProps extends Pick<
    IModelProps,
    "format" | "recipient" | "clips" | "generation"
  > {
    /** The scene to write. Keep it unchanged until the export has captured it. */
    readonly scene: IAutoMovieSceneDisplay;

    /** The models that its nodes place, each once. */
    readonly models: readonly IAutoMovieModel[];

    /** Fields of the request that differ from what follows from the models. */
    readonly request?: Partial<Omit<IAutoMovieExportScene, "type" | "scene">>;
  }

  /** One model and the program that will read it. */
  export interface IModelProps {
    /** The model to write. Keep it unchanged until the export has captured it. */
    readonly model: IAutoMovieModel;

    /** One binary file, or a document with its buffers. */
    readonly format: IAutoMovieExportModel["target"]["format"];

    /**
     * Name and version of the program that reads the file.
     *
     * @minLength 1
     */
    readonly recipient: string;

    /** Motions of the model, each written whole. Omit them for the model at rest. */
    readonly clips?: readonly IAutoMovieExportSource.IClip[];

    /** Fields of the request that differ from what follows from the model. */
    readonly request?: Partial<Omit<IAutoMovieExportModel, "type" | "model">>;

    /** What the model itself does not hold, such as external pictures or morph weights. */
    readonly generation?: Partial<Omit<IAutoMovieExportSource.IGeneration, "revision">>;
  }

  /**
   * Admit, prepare and write an export in one call.
   *
   * The source is captured before this returns. The `warnings` name what the files are
   * written without. It fails only where no file can come of the request.
   */
  export function write(
    props: IWriteProps,
  ): Promise<IAutoMovieResult<IAutoMovieExportDelivery, IAutoMovieExportError, IAutoMovieExportReport>> {
    return writeExport(props);
  }

  /** An export and what its preparation waits for. */
  export interface IWriteProps extends IProps {
    /** Read an external resource of the source, or null if it is not available. */
    readonly resolve?: (
      resource: IAutoMovieExportResource,
    ) => Promise<Uint8Array | null>;

    /** Stops reads that have not begun. */
    readonly signal?: IAutoMovieExportSignal;
  }

  /**
   * Write a finished cut as an OpenTimelineIO file for an editing application.
   *
   * Reference the rendered film to mark its cuts, or each shot's own take to
   * let the editor replace one shot and keep its trim, blends and retimes. The
   * result lists every loss. Rows that contradict their sequence or do not cover
   * the film are named in the `warnings`, and the delivered rows decide the file.
   *
   * @param options Older schema versions for the recipient, and what the markers say.
   */
  export function timeline(
    props: IAutoMovieExportTimeline,
    options?: ITimelineOptions,
  ): IAutoMovieResult<
    IAutoMovieExportTimeline.IDelivery,
    IAutoMovieExportError,
    null
  > {
    return writeExportTimeline(props, options);
  }

  /**
   * List the writers for what a module exports, such as those of a scene or of a cut.
   *
   * The first is the one that the module asks for: its own `exportWriter`, or the format
   * that its `exportRequest` names. A writer of the module replaces one of equal name.
   *
   * @throws When the module exports nothing to write, or both a scene and a cut.
   */
  export function writers(module: IModule): readonly IWriter[] {
    return listExportWriters(module);
  }

  /** What a module of a production can export for a delivery. */
  export interface IModule
    extends Partial<IAutoMovieExportModule & IAutoMovieExportTimelineModule> {
    /**
     * A format of the production's own. It needs no other export, since it can read any
     * value of its module. Import what it needs before it is called.
     */
    readonly exportWriter?: IWriter;
  }

  /** One format of delivery. */
  export interface IWriter {
    /**
     * Name that selects the format.
     *
     * @minLength 1
     */
    readonly format: string;

    /** Suffixes of the main files, such as `.glb`. */
    readonly suffixes: readonly string[];

    /**
     * Capture what the module exports and check it. State in the `warnings` what the
     * delivery goes on without. A failure gives the errors and the partial report, and
     * leaves nothing to dispose.
     */
    readonly admit: (
      module: IModule,
      options: IWriterOptions,
    ) => IAutoMovieResult<IWriterAdmission, IAutoMovieExportError, object | null>;
  }

  /** What the caller of a writer decides. */
  export interface IWriterOptions {
    /** Refuse any finding and any loss, also those that the module grants. */
    readonly strict: boolean;

    /** Limit of all files together. It never widens a limit of the module. */
    readonly maximumBytes?: number;
  }

  /** A capture that a writer has accepted. */
  export interface IWriterAdmission {
    /** Consume the capture and plan the files. A signal stops reads that have not begun. */
    readonly prepare: (
      signal?: IAutoMovieExportSignal,
    ) => Promise<IAutoMovieResult<IWriterPrepared, IAutoMovieExportError, object | null>>;

    /** Release an unused capture. Repeated calls have no effect. */
    readonly dispose: () => void;
  }

  /** Planned files, before their bytes are handed over. */
  export interface IWriterPrepared {
    /** Serializable record of the decisions and losses. */
    readonly report: object;

    /** Size of all files. */
    readonly bytes: number;

    /** Limit that the module and the caller set together. Omit it for the caller's. */
    readonly maximumBytes?: number;

    /** Consume the plan and return the complete set. */
    readonly write: () => IAutoMovieResult<IWriterDelivery, IAutoMovieExportError, object | null>;

    /** Release an unused plan. Repeated calls have no effect. */
    readonly dispose: () => void;
  }

  /** The files of a delivery, and a failure to release what they were read from. */
  export type IWriterDelivery = Pick<IAutoMovieExportDelivery, "files" | "cleanupError">;

  /** How the file of a cut is written. */
  export interface ITimelineOptions {
    /**
     * OpenTimelineIO schema versions for a recipient that does not read the newest, by
     * the name of the schema, such as `{ Clip: 1 }`. A schema that is left out has its
     * newest version, as has one whose version the writer cannot state, with a finding.
     */
    readonly schemas?: Readonly<Record<string, number>>;

    /**
     * State the color or the comment of a marker for this file. Whatever it leaves out
     * is what the marker itself states.
     */
    readonly marker?: (
      marker: IAutoMoviePlaybackEditorialMarker,
    ) => ITimelineMarker;
  }

  /** What an editing application shows of a marker beside its name and range. */
  export interface ITimelineMarker {
    /**
     * Color. OpenTimelineIO names `PINK`, `RED`, `ORANGE`, `YELLOW`, `GREEN`, `CYAN`,
     * `BLUE`, `PURPLE`, `MAGENTA`, `BLACK` and `WHITE` and permits other text.
     */
    readonly color?: string;

    /** Note for the editor. */
    readonly comment?: string;
  }

  /** An evaluated master mesh. Its owner can reuse the arrays after capture. */
  export interface IShapeFrame {
    /** Packed metre-space rest coordinates in master vertex order. */
    readonly positions: Float64Array;

    /**
     * Packed rest normals in master order. Delivery normalizes the selected
     * directions, reports conversion residuals and derives a zero direction from the faces.
     */
    readonly normals: Float64Array;

    /**
     * The rig of the edited body, with every link of the template at its new place and with the
     * axes and ranges of its joints. Absent, the rig of the template stays.
     */
    readonly rig?: IAutoMovieSkinRig;

    /** Transported relative deltas, in the template's target order. */
    readonly morphDeltas?: readonly IShapeDelta[];
  }

  /** One transported corrective or expression, before the pose and skin. */
  export interface IShapeDelta {
    /**
     * Stable target identity.
     *
     * @minLength 1
     */
    readonly name: string;

    /** Strictly increasing master indices, or null for dense support. */
    readonly indices: Uint32Array | null;

    /** One relative xyz displacement per supported vertex, in metres. */
    readonly positions: Float32Array;

    /** Relative normal components on the same support, null for no change. */
    readonly normals: Float32Array | null;
  }

  /** Correspondence to an immutable mesh part of the template. */
  export interface IShapePart {
    /** Part ID in the template. */
    readonly id: string;

    /**
     * Master vertex for each part vertex. Repetitions describe seams. Null
     * means the complete master in order. Both use the same local frame.
     */
    readonly vertices: Uint32Array | null;
  }

  /** One coherent committed edit, captured while its producer holds it stable. */
  export interface IShape {
    /**
     * Provider-owned generation covering template topology, edit and weights.
     *
     * @minLength 1
     */
    readonly revision: string;

    /**
     * Admitted immutable template. Unchanged ordinary arrays stay shared.
     * A prepared mesh can expose lazy attributes that retire the original
     * typed buffers on first read. Capture detaches those columns for every
     * part, including unedited siblings, without invoking the getters.
     */
    readonly model: IAutoMovieModel;

    /** Reusable frame, structurally compatible with the Human shape evaluator. */
    readonly frame: IShapeFrame;

    /**
     * Every piece of this master, with the same ordered target identities.
     *
     * @minItems 1
     */
    readonly parts: readonly IShapePart[];

    /**
     * Evaluated weights for every target, including driven and empty ones.
     * The Human evaluator writes an explicit undefined for an inactive
     * expression. It means zero only for undriven targets. Never omit slots.
     */
    readonly weights: ArrayLike<number | undefined>;

    /**
     * Remaining allowance for detached numeric payloads. Count eight bytes
     * per ordinary array entry or scalar and the actual byte length of copied
     * typed arrays. This excludes temporary indexes and object overhead.
     *
     * @minimum 1
     * @maximum 9007199254740991
     * @multipleOf 1
     */
    readonly captureBytes: number;
  }

  /** Owned edits over an immutable template. Keep the result stable through delivery. */
  export interface ICapturedShape {
    /** The same committed generation used to compose its clips. */
    readonly revision: string;

    /** Include this model in the acquired generation instead of the template. */
    readonly model: IAutoMovieModel;

    /** Supply these defaults through the generation's morphWeights for the edited parts. */
    readonly weights: Float64Array;

    /**
     * Charge these detached numerical bytes to the generation exactly once.
     *
     * @minimum 1
     * @maximum 9007199254740991
     * @multipleOf 1
     */
    readonly captureBytes: number;
  }

  /**
   * Detach an edited rest shape synchronously, before the producer evaluates
   * another frame. Capture inside the same lease as the immutable template.
   * Keep ordinary template inputs pinned. Delivery rebuilds inverse binds
   * from the edited rig and reports any unrepresentable live drivers. What the
   * frame cannot supply keeps the template's state and is named in the `warnings`.
   * Capture fails only when `captureBytes` does not hold the copies.
   */
  export function captureShape(
    props: IShape,
  ): IAutoMovieResult<ICapturedShape, IAutoMovieExportError, null> {
    return captureEditedShape(props);
  }
}
