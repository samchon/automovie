import type { AutoMovieChannelValueType } from "../core/AutoMovieChannelValueType";
import type { IAutoMovieRigidTransform } from "../geometry/primitive/IAutoMovieRigidTransform";
import type { AutoMovieLightProperty } from "../scene/AutoMovieLightProperty";
import type { IAutoMovieLight } from "../scene/IAutoMovieLight";
import type { IAutoMovieLightChannelBounds } from "../scene/IAutoMovieLightChannelBounds";
import type { IAutoMovieSceneEnvironment } from "../scene/IAutoMovieSceneEnvironment";

/** Lighting selected by id. Blender sequencer render.cc:1429–1437 selects a view layer. */
export interface IAutoMovieEnvironmentLightSet {
  /** Unique set name within the environment. */
  readonly id: string;

  /** Resolved emitters in member order, without repeated identities. */
  readonly lights: readonly IAutoMovieEnvironmentLightSet.IEmitter[];

  /** Null means no image lighting or background. Exposure belongs to the shot. */
  readonly image: IAutoMovieEnvironmentLightSet.IImage | null;
}

/** Rest emission and attachment, separate from the animation clock. */
export namespace IAutoMovieEnvironmentLightSet {
  /** World image, how it is read and turned, with linear background color. */
  export type IImage = Readonly<
    Pick<
      IAutoMovieSceneEnvironment,
      "image" | "imageColorSpace" | "background" | "intensity" | "rotationDeg" | "rotation"
    >
  >;

  /** Scene light with its supported property set. Blender deg_builder_relations.cc:3082–3107. */
  export interface IEmitter {
    /** Stable id, kind, world transform and photometric values at rest. */
    readonly light: IAutoMovieLight;

    /** Null for a source without a visible body. */
    readonly practical: IAutoMovieEnvironmentLightSet.IPractical | null;

    /** Only properties supported by this kind, including their numeric domains. */
    readonly channels: readonly IAutoMovieEnvironmentLightSet.IChannel[];
  }

  /** Binding to a fixed emitter on a model. OSM2World AttachmentConnector.java:86–105. */
  export interface IPractical {
    /** Placed model occurrence. */
    readonly entryId: string;

    /** Part carrying the emitter. */
    readonly partId: string;

    /** Emissive material on the part. */
    readonly materialId: string;

    /** Model socket or affordance identifying the emitter. */
    readonly affordanceId: string;

    /** Fixed emitter-to-part placement in metres. */
    readonly frame: IAutoMovieRigidTransform;
  }

  /** Property metadata without playback callbacks. Babylon.js fbxFileLoader.pure.ts:3576–3590. */
  export interface IChannel {
    /** Animated light axis. */
    readonly property: AutoMovieLightProperty;

    /** Shape of one sample in the light's declared units. */
    readonly valueType: AutoMovieChannelValueType;

    /** Per-component limits. Rotation additionally requires a unit quaternion. */
    readonly bounds: IAutoMovieLightChannelBounds;
  }
}
