import type {
  AutoMovieBodySide,
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanAppearance,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanDentition,
  IAutoMovieHumanEar,
  IAutoMovieHumanEyeGlobeMeasures,
  IAutoMovieHumanHeadIdentity,
  IAutoMovieHumanOralAnatomy,
  IAutoMovieHumanParts,
  IAutoMovieHumanPreparedSkin,
} from "@automovie/interface";

import type { IHumanBrowSet } from "../internal/brow-appearance/IHumanBrowSet";
import type { IHumanLashSet } from "../internal/eyelashes/IHumanLashSet";
import type { IHumanSkinSketch } from "../internal/profile-loft/IHumanSkinSketch";
import type { IHumanEar } from "../internal/profile-loft/face/IHumanEar";
import type { IHumanHead } from "../internal/profile-loft/face/IHumanHead";
import type { IHumanLidOpening } from "../internal/profile-loft/face/IHumanLidOpening";
import type { IHumanMouth } from "../internal/profile-loft/face/IHumanMouth";
import type { IHumanLimbForm } from "../internal/profile-loft/limb/IHumanLimbForm";
import type { IHumanScalpHair } from "../internal/scalp-hair/IHumanScalpHair";

/**
 * Independent builders available to one construction.
 *
 * Supply these as `modelFactories.human` to each compiler and to the
 * parameter and preparation readers in every process. Only the selected
 * names, revisions and controls travel with the person. Use a new revision
 * whenever a builder, its input rules or its findings change.
 */
export interface IAutoMovieHumanPartFactories {
  /** Additional ear builders by name. The built-in names remain reserved. */
  readonly ears?: Readonly<Record<string, IAutoMovieHumanPartFactories.IEar>>;
  /** Builders for sections of a continuous trunk, limb or digit drawing. */
  readonly sections?: Readonly<Record<string, IAutoMovieHumanPartFactories.ISections>>;
  /** Facial profiles by implementation name. The anatomical name is reserved. */
  readonly features?: Readonly<Record<string, IAutoMovieHumanPartFactories.IFeature>>;
  /** Optional hair builders. These affect appearance only. */
  readonly attachments?: Readonly<Record<string, IAutoMovieHumanPartFactories.IAttachment>>;
}

export namespace IAutoMovieHumanPartFactories {
  /** The jaw profile and rotation centre share a frame with the dental arches. */
  export interface IJaw extends Pick<IAutoMovieHumanHeadIdentity,
    "mandibularWidth" | "jawAheadOfTragion" | "jawBelowTragion" |
    "pogonionAboveMenton" | "pogonionAheadOfGlabella" | "submentalInclination"> {
    /** Distance between the upper first molars in millimetres, before individual tooth edits. */
    readonly intermolarWidth?: number;
  }

  /** Profiles on the head tube, by anatomical relief name. Keep each address. */
  export type IRelief = IHumanLimbForm["swellings"];

  /** Products consumed before the skeleton, the surface or the oral cavity is drawn. */
  export interface IFeatureParts {
    readonly jaw: IJaw;
    readonly teeth: IAutoMovieHumanDentition;
    readonly globe: IAutoMovieHumanEyeGlobeMeasures;
    readonly skull: IRelief;
    readonly face: IRelief;
    readonly brow: IRelief;
    readonly nose: IRelief;
    readonly nostril: IHumanSkinSketch;
    readonly socket: IHumanSkinSketch;
    readonly lids: IHumanLidOpening;
    readonly lips: IHumanMouth;
    readonly tongue: IAutoMovieHumanOralAnatomy["tongue"];
    readonly mouth: Pick<IAutoMovieHumanOralAnatomy, "cavity" | "pharynx" | "palate">;
  }

  /** Landmarks required by particular openings and the oral lining. */
  export interface IFeatureSites {
    readonly jaw: undefined;
    readonly teeth: undefined;
    readonly globe: undefined;
    readonly skull: undefined;
    readonly face: undefined;
    readonly brow: undefined;
    readonly nose: undefined;
    readonly socket: IHumanLidOpening;
    readonly lids: AutoMovieVector3Tuple;
    readonly lips: Pick<IHumanHead, "landmarks" | "front" | "stomion">;
    readonly nostril: Pick<IHumanHead, "landmarks" | "front" | "nose">;
    readonly mouth: Pick<IAutoMovieHumanOralAnatomy, "teeth" | "tongue">;
    readonly tongue: Pick<IAutoMovieHumanOralAnatomy, "teeth">;
  }

  export interface IFeatureFrame {
    readonly joints: Readonly<Record<string, AutoMovieVector3Tuple>>;
    readonly accuracyMm: number;
  }

  /**
   * Draw a paired profile in the left frame. Skin coordinates are millimetres
   * left, up and forward. Inside the mouth they are forward, up and right.
   * The jaw, teeth and globes determine joint placement before surface drawing.
   */
  export interface IFeatureInput<K extends IAutoMovieHumanParts.Feature> {
    readonly selection: IAutoMovieHumanParts.IFeature;
    readonly side: AutoMovieBodySide | undefined;
    readonly measurements: IAutoMovieHumanBodyMeasures;
    readonly identity: Readonly<IAutoMovieHumanHeadIdentity>;
    readonly sites: IFeatureSites[K];
    readonly anatomical: () => IFeatureParts[K];
    readonly report: (note: IAutoMovieConstructionDiagnostic) => void;
    /** Absent only for a profile that precedes joint placement. */
    readonly frame: Frames[K];
  }

  export interface IFeatureBuilder<K extends IAutoMovieHumanParts.Feature> {
    readonly region: K;
    readonly revision: string;
    readonly prepare: (input: IFeatureInput<K>) => IFeatureParts[K];
  }

  export type IFeature = {
    [K in IAutoMovieHumanParts.Feature]: IFeatureBuilder<K>;
  }[IAutoMovieHumanParts.Feature];

  /** Geometry prepared for the present skin, before joint and lid binding. */
  export interface IAttachmentParts {
    readonly scalp: IHumanScalpHair | null;
    readonly brow: IHumanBrowSet | undefined;
    readonly lash: IHumanLashSet | undefined;
  }

  /** The colour and drawing controls for the selected part. */
  export interface IAttachmentSources {
    readonly scalp: IAutoMovieHumanAppearance["hair"];
    readonly brow: IAutoMovieHumanAppearance["browPair"]["left"];
    readonly lash: IAutoMovieHumanAppearance["lashPair"]["left"];
  }

  /** Use the supplied rest skin and keep roots in the selected side's frame. */
  export interface IAttachmentInput<K extends keyof IAttachmentParts> {
    readonly skin: IAutoMovieHumanPreparedSkin;
    readonly side: K extends "scalp" ? undefined : AutoMovieBodySide;
    readonly seed?: number;
    readonly source: IAttachmentSources[K];
    /** Prepare this attachment alone with the built-in construction. */
    readonly anatomical: (
      source?: IAttachmentSources[K]
    ) => IAttachmentParts[K];
  }

  /** Draw one independent attachment. Name any missed controls in the result. */
  export interface IAttachmentBuilder<K extends keyof IAttachmentParts> {
    readonly region: K;
    readonly revision: string;
    readonly prepare: (input: IAttachmentInput<K>) => {
      readonly part: IAttachmentParts[K];
      readonly findings?: readonly { readonly path: string; readonly reason: string }[];
    };
  }

  export type IAttachment = IAttachmentBuilder<"scalp"> | IAttachmentBuilder<"brow"> | IAttachmentBuilder<"lash">;

  /** An ellipse around a bone before fitting girths and applying relief. */
  export interface IStation {
    /** Bone index plus distance along that bone in bone lengths. Keep this address. */
    readonly place: number;
    /** Depth divided by breadth. */
    readonly ratio: number;
    /** Relative diagonal lift of the ellipse, greater than minus one. */
    readonly square: number;
    /** Centre coordinates in mean radii from the bone. */
    readonly side: number;
    readonly front: number;
  }

  export interface ISectionInput {
    readonly selection: IAutoMovieHumanParts.ISection;
    /** Absent for a central region. */
    readonly side?: AutoMovieBodySide;
    /** Resolved body dimensions. Lengths and joint coordinates are in millimetres. */
    readonly measurements: IAutoMovieHumanBodyMeasures;
    /** Native joint names and positions in the left, up, forward frame. */
    readonly joints: Readonly<Record<string, AutoMovieVector3Tuple>>;
    readonly accuracyMm: number;
    /** Ordered in the local frame of a left limb. The assembler reflects the right once. */
    readonly stations: readonly IStation[];
  }

  /** A pure section builder. Return the same station addresses in order. */
  export interface ISections {
    readonly revision: string;
    readonly prepare: (input: ISectionInput) => {
      readonly stations: readonly IStation[];
      readonly notes?: readonly IAutoMovieConstructionDiagnostic[];
    };
  }

  /** Curves in the ear plate shared by the outer shell and its cut in the head. */
  export type IEarProfile = IHumanEar;

  /** One side in the left, up, forward frame in millimetres, before reflection. */
  export interface IEarInput {
    /** Anatomical side. The assembler reflects a right profile once. */
    readonly side: AutoMovieBodySide;
    readonly measurements: Readonly<IAutoMovieHumanEar>;
    readonly selection: IAutoMovieHumanParts.IEar;
    /** Greatest drawing error in millimetres. */
    readonly accuracyMm: number;
    /** Ear attachment on the resolved head, in millimetres. */
    readonly tragion: AutoMovieVector3Tuple;
    /** Left distance to the skull surface in millimetres. */
    readonly skull: (height: number, ahead: number) => number;
    /** Construct the measured ear with an optional radial outline by turn. */
    readonly anatomical: (outline?: (turn: number) => number) => IEarProfile;
    /** Report a missed construction requirement beside the closest profile. */
    readonly report: (note: IAutoMovieConstructionDiagnostic) => void;
  }

  /** A pure builder of a complete plate, including its join and hollow. */
  export interface IEar {
    /** Stable identity of this implementation within its name. */
    readonly revision: string;
    /** Whether this implementation requires the authored radial outline. */
    readonly outline: boolean;
    readonly prepare: (input: IEarInput) => IEarProfile;
  }

  type Frames = Record<"jaw" | "teeth" | "globe", undefined> &
    Record<Exclude<IAutoMovieHumanParts.Feature, "jaw" | "teeth" | "globe">, IFeatureFrame>;
}
