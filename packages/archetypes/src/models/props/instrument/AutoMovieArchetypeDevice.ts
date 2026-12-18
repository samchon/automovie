import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
} from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { HANDHELD_DEVICE_BANDS } from "../../../internal/handheld-electronics/HANDHELD_DEVICE_BANDS";
import { HANDHELD_DEVICE_MODELS } from "../../../internal/handheld-electronics/HANDHELD_DEVICE_MODELS";
import { HANDHELD_DEVICE_UNITS } from "../../../internal/handheld-electronics/HANDHELD_DEVICE_UNITS";
import { createDeviceArchetype } from "../../../internal/handheld-electronics/createDeviceArchetype";
import { AutoMovieArchetypeCamera } from "./AutoMovieArchetypeCamera";
import { AutoMovieArchetypePhone } from "./AutoMovieArchetypePhone";
import { AutoMovieArchetypeRadio } from "./AutoMovieArchetypeRadio";
import { AutoMovieArchetypeRemote } from "./AutoMovieArchetypeRemote";
import { AutoMovieArchetypeTablet } from "./AutoMovieArchetypeTablet";

/** Replays saved handheld device recipes through their named producers. */
export namespace AutoMovieArchetypeDevice {
  /**
   * Build the saved phone, camera, remote, tablet or two-way radio.
   *
   * @param params Saved kind, optional scene ID and applicable fixed settings.
   *   Camera, tablet and radio use `model`. Saved phone and remote records
   *   ignore the field and use their bands.
   * @param seed Numeric seed for omitted dimensions or model. Without it, bands
   *   use midpoints and catalogues use their first entry.
   * @returns The admitted model or independent authored input findings.
   */
  export function create(
    params: AutoMovieArchetypeDevice.IParams,
    seed?: number,
  ): AutoMovieArchetype.IConstruction<
    AutoMovieArchetypeDevice.Affordance,
    AutoMovieArchetypeDevice.Dimension
  > {
    return createDeviceArchetype(params, seed);
  }

  /**
   * The kinds, each built by its own producer: `phone`
   * (`AutoMovieArchetypePhone`), `camera`, a compact camera
   * (`AutoMovieArchetypeCamera`), `remote`, a remote control
   * (`AutoMovieArchetypeRemote`), `tablet` (`AutoMovieArchetypeTablet`) and
   * `walkieTalkie`, a two-way radio (`AutoMovieArchetypeRadio`).
   */
  export type Kind = "phone" | "camera" | "remote" | "tablet" | "walkieTalkie";

  /** Saved device selectors in their catalogue order. */
  export const KINDS: readonly Kind[] = [
    "phone",
    "camera",
    "remote",
    "tablet",
    "walkieTalkie",
  ];

  /**
   * The affordance ids across the kinds; each kind builds the subset its own
   * producer lists:
   *
   * - `grip`: the hand's power grip on the case's back, across its `thickness`:
   *   over the lower 60% of a phone's or remote's height, the full height of a
   *   tablet or radio, or a camera's grip bar.
   * - `pinch`: a lateral pinch across the case 2 cm above its bottom; a phone and
   *   a remote.
   * - `support`: the lower outer edge braced from below; a camera.
   * - `screen`: the display, on the front of a phone or tablet and on the back of
   *   a camera.
   * - `lens`: the lens on a camera's front or a phone's back.
   * - `button`: a remote's front button or a camera's shutter button.
   * - `speaker`: a walkie-talkie's front speaker grille.
   */
  export type Affordance =
    | "grip"
    | "pinch"
    | "support"
    | "screen"
    | "lens"
    | "button"
    | "speaker";

  /**
   * Case width along X, height along Y and thickness along Z in metres, and body
   * mass in kilograms. Camera thickness excludes its forward lens projection.
   */
  export type Dimension = "width" | "height" | "thickness" | "mass";

  /** Units shared by the device bands and catalogue figures. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    HANDHELD_DEVICE_UNITS;

  /**
   * Saved kind, optional ID and applicable fixed dimensions or catalogue model.
   * Saved phone and remote recipes ignore a recorded model field.
   */
  export type IParams = {
    [K in Kind]: IKindParams<K>;
  }[Kind];

  /** One kind's parameters, offering only the models that kind reads. */
  export interface IKindParams<K extends Kind> extends Partial<
    Record<Dimension, number>
  > {
    /** Selects the producer and its bands or catalogue. */
    kind: K;

    /**
     * Catalogue choice for camera, tablet or radio. Saved phone and remote
     * recipes ignore this field. Their named inputs require its omission.
     */
    model?: IKindModels[K];

    /** Scene object ID, defaulting to `device`. */
    id?: string;
  }

  /** Dimensions of one catalogue entry, in metres and kilograms. */
  export type Figures = Readonly<Partial<Record<Dimension, number>>>;

  /**
   * The read model names each kind selects from in `MODELS`, `never` for a kind
   * without read models.
   */
  export interface IKindModels {
    /** A phone takes its dimensions from bands. */
    phone: never;

    /** Ricoh's GR III and Fujifilm's X100VI. */
    camera: "grIII" | "x100vi";

    /** A remote takes its dimensions from bands. */
    remote: never;

    /** Apple's 10th-generation iPad without and with a cellular radio. */
    tablet: "wifi" | "cellular";

    /** The batteries of Motorola's CP200d. */
    walkieTalkie: "nimh1400" | "liIon1600" | "liIon2250" | "liIon2900";
  }

  /**
   * Model labels for the compact cameras, tablet configurations and radio
   * battery configurations.
   */
  export type Model = IKindModels[Kind];

  /**
   * Catalogue dimensions and mass by device kind and model. Each row keeps its
   * correlated figures.
   */
  export const MODELS: Readonly<{
    [K in Kind]?: Readonly<Record<IKindModels[K], Figures>>;
  }> = HANDHELD_DEVICE_MODELS;

  /**
   * Applicable free dimensions by kind. Phone and remote use bands for their
   * entire size and mass.
   */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = HANDHELD_DEVICE_BANDS;

  /** Named device factories by saved selector. */
  export interface IProducers {
    /** Smartphone factory with optional fixed band dimensions. */
    phone: (
      params?: AutoMovieArchetypePhone.IParams,
      seed?: number,
    ) => AutoMovieArchetype.IConstruction<
      AutoMovieArchetypePhone.Affordance,
      AutoMovieArchetypePhone.Dimension
    >;

    /** Compact camera factory with a catalogue body choice. */
    camera: (
      params?: AutoMovieArchetypeCamera.IParams,
      seed?: number,
    ) => AutoMovieArchetype.IConstruction<
      AutoMovieArchetypeCamera.Affordance,
      AutoMovieArchetypeCamera.Dimension
    >;

    /** Remote-control factory with optional fixed band dimensions. */
    remote: (
      params?: AutoMovieArchetypeRemote.IParams,
      seed?: number,
    ) => AutoMovieArchetype.IConstruction<
      AutoMovieArchetypeRemote.Affordance,
      AutoMovieArchetypeRemote.Dimension
    >;

    /** Tablet factory for Wi-Fi and cellular configurations. */
    tablet: (
      params?: AutoMovieArchetypeTablet.IParams,
      seed?: number,
    ) => AutoMovieArchetype.IConstruction<
      AutoMovieArchetypeTablet.Affordance,
      AutoMovieArchetypeTablet.Dimension
    >;

    /** Radio factory with a catalogue battery and body configuration. */
    walkieTalkie: (
      params?: AutoMovieArchetypeRadio.IParams,
      seed?: number,
    ) => AutoMovieArchetype.IConstruction<
      AutoMovieArchetypeRadio.Affordance,
      AutoMovieArchetypeRadio.Dimension
    >;
  }

  /**
   * Public factories keyed by saved kind. Pass each selected factory its own
   * options.
   */
  export const PRODUCERS: Readonly<IProducers> = {
    phone: AutoMovieArchetypePhone.create,
    camera: AutoMovieArchetypeCamera.create,
    remote: AutoMovieArchetypeRemote.create,
    tablet: AutoMovieArchetypeTablet.create,
    walkieTalkie: AutoMovieArchetypeRadio.create,
  };
}
