import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { HANDHELD_DEVICE_MODELS } from "../../../internal/handheld-electronics/HANDHELD_DEVICE_MODELS";
import { HANDHELD_DEVICE_UNITS } from "../../../internal/handheld-electronics/HANDHELD_DEVICE_UNITS";
import { createDeviceArchetype } from "../../../internal/handheld-electronics/createDeviceArchetype";
import { AutoMovieArchetypeCamera } from "./AutoMovieArchetypeCamera";
import { AutoMovieArchetypePhone } from "./AutoMovieArchetypePhone";
import { AutoMovieArchetypeRadio } from "./AutoMovieArchetypeRadio";
import { AutoMovieArchetypeRemote } from "./AutoMovieArchetypeRemote";
import { AutoMovieArchetypeTablet } from "./AutoMovieArchetypeTablet";

/** Creates phones, compact cameras, remotes, tablets and two-way radios. */
export namespace AutoMovieArchetypeDevice {
  /**
   * Build the saved phone, camera, remote, tablet or two-way radio.
   *
   * @param params Source, optional scene id and catalogue selection.
   * @param seed Draw a complete row when the selection is open.
   * @returns An upright device declaration.
   */
  export function create(
    params: AutoMovieArchetypeDevice.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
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
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    phone: true,
    camera: true,
    remote: true,
    tablet: true,
    walkieTalkie: true,
  });

  /**
   * The affordance ids across the kinds; each kind builds the subset its own
   * producer lists:
   *
   * - `grip`: the hand's power grip on the case's back, across its `thickness`:
   *   over the lower part of a phone or remote, the full height of a tablet or
   *   radio, or a camera's grip bar.
   * - `pinch`: a lateral pinch across the case near its bottom; a phone and a
   *   remote.
   * - `support`: the lower outer edge braced from below; a camera.
   * - `face`: the display, on the front of a phone or tablet and on the back of
   *   a camera.
   * - `lens`: the lens on a camera's front or a phone's or tablet's back.
   * - `viewfinder`: the window over a camera's screen.
   * - `button`, `key0` and on: a remote's keys; `button` is also a camera's
   *   shutter key.
   * - `speaker`, `talk`, `talkPush`, `volume`, `channel`: a radio's front speaker,
   *   talk key with its pressed face, and knobs.
   * - `topButton`, `topButtonPush`: a tablet's power key and its pressed face.
   * - `earpiece`, `microphone`, `sideButton`, `sideButtonPush`, `topEdge`,
   *   `selfiePinch`: a phone's receiver, bottom microphone, lateral wake button
   *   and its pressed face, top edge and extended selfie grip.
   */
  export type Affordance =
    | AutoMovieArchetypePhone.Affordance
    | AutoMovieArchetypeCamera.Affordance
    | AutoMovieArchetypeRemote.Affordance
    | AutoMovieArchetypeTablet.Affordance
    | AutoMovieArchetypeRadio.Affordance;

  /**
   * Case width along X, height along Y and thickness along Z in metres, and body
   * mass in kilograms. Camera thickness excludes the lens and depth includes it.
   */
  export type Dimension = "width" | "height" | "thickness" | "mass" | "depth";

  /** Units shared by the device bands and catalogue figures. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    HANDHELD_DEVICE_UNITS;

  /**
   * Saved kind with what its producer takes: a catalogue model, which determines
   * all dimensions together, or the author's own sizes. A kind known only at run
   * time leaves the model to the seed.
   */
  export type IParams = { [K in Kind]: IKindParams<K> }[Kind] | IOpenParams;

  /** One kind's parameters, offering only the models that kind reads. */
  export type IKindParams<K extends Kind> = {
    /** Selects the catalogue. */
    kind: K;
  } & Partial<Record<Dimension, number>> &
    Parameters<IProducers[K]>[0];

  /** A kind known only at run time, built as one of its makers' models. */
  export interface IOpenParams extends Partial<Record<Dimension, number>> {
    location?: IAutoMovieCompilerLocation;
    /** Selects the catalogue. */
    kind: Kind;

    /** Scene object ID, defaulting to `device`. */
    id?: string;
  }

  /**
   * A key in an edge of an upright case, flush with it. `at` is its middle along
   * the edge: a share of the height on a side edge, and of the width from the
   * middle toward `+X` on the top. Its `length` along the edge is a share of the
   * same measure; its `breadth` across the case, its `depth` into it and its
   * `travel` are shares of the thickness.
   *
   * The `plate` that holds it is so many key lengths long and the `opening` in
   * that plate so many times the key's size. The `room` behind the key is so
   * many strokes deep, at least one.
   */
  export interface IEdgeKey {
    at: number;
    length: number;
    breadth: number;
    depth: number;
    travel: number;
    plate: number;
    opening: number;
    room: number;
  }

  /**
   * How a hand holds an upright case: the middle `y` and the `length` of the grip
   * on its back, of the height, and the height of the lateral `pinch` above the
   * bottom edge in metres.
   */
  export interface IHold {
    y: number;
    length: number;
    pinch: number;
  }

  /** Dimensions of one catalogue entry, in metres and kilograms. */
  export type Figures = Readonly<Partial<Record<Dimension, number>>>;

  /**
   * The read model names each kind selects from in `MODELS`, `never` for a kind
   * without read models.
   */
  export interface IKindModels {
    /** Paired Apple handset sizes. */
    phone: "iphone16" | "iphone16Plus";

    /** Ricoh's GR III and Fujifilm's X100VI. */
    camera: "grIII" | "x100vi";

    /** Apple Siri Remote. */
    remote: "siri";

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

  /** Named device factories by saved selector. */
  export interface IProducers {
    /** Smartphone factory with a catalogue choice. */
    phone: (
      params: AutoMovieArchetypePhone.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypePhone.Affordance,
      AutoMovieArchetypeDevice.Dimension
    >;

    /** Compact camera factory with a catalogue body choice. */
    camera: (
      params: AutoMovieArchetypeCamera.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeCamera.Affordance,
      AutoMovieArchetypeCamera.Dimension
    >;

    /** Remote-control factory with a catalogue choice. */
    remote: (
      params: AutoMovieArchetypeRemote.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeRemote.Affordance,
      AutoMovieArchetypeDevice.Dimension
    >;

    /** Tablet factory for Wi-Fi and cellular configurations. */
    tablet: (
      params: AutoMovieArchetypeTablet.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeTablet.Affordance,
      AutoMovieArchetypeDevice.Dimension
    >;

    /** Radio factory with a catalogue battery and body configuration. */
    walkieTalkie: (
      params: AutoMovieArchetypeRadio.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeRadio.Affordance,
      AutoMovieArchetypeDevice.Dimension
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
