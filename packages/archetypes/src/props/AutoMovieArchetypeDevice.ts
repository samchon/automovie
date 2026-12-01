import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeCamera } from "./AutoMovieArchetypeCamera";
import { AutoMovieArchetypePhone } from "./AutoMovieArchetypePhone";
import { AutoMovieArchetypeRadio } from "./AutoMovieArchetypeRadio";
import { AutoMovieArchetypeRemote } from "./AutoMovieArchetypeRemote";
import { AutoMovieArchetypeTablet } from "./AutoMovieArchetypeTablet";
import { HandheldDevice } from "./internal/HandheldDevice";
import { ArchetypeDraw } from "../core/internal/ArchetypeDraw";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { HandheldDeviceData } from "./internal/HandheldDeviceData";
import { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";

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
   * @returns The selected device with its original `device` default ID and
   *   local contact frames.
   * @throws {AutoMovieArchetypeRefusal} If the kind, a consumed model or a
   *   dimension is inadmissible.
   */
  export function create(
    params: AutoMovieArchetypeDevice.IParams,
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeDevice.Affordance,
    AutoMovieArchetypeDevice.Dimension
  > {
    const kind: AutoMovieArchetypeDevice.Kind = params.kind;

    // Saved model inputs are a wider union. The selected draw checks them with the selected kind's table.
    // The saved input spans every variant, so each variant narrows its own kind
    // and model against the lists it makes before it draws.
    const variants: Readonly<
      Record<
        AutoMovieArchetypeDevice.Kind,
        (
          params: AutoMovieArchetypeDevice.IParams,
          seed?: number,
        ) => AutoMovieArchetype<
          AutoMovieArchetypeDevice.Affordance,
          AutoMovieArchetypeDevice.Dimension
        >
      >
    > = {
      phone: ({ model: _model, ...rest }, s) =>
        AutoMovieArchetypePhone.create(rest, s),
      camera: (p, s) =>
        AutoMovieArchetypeCamera.create(
          {
            ...p,
            model: ArchetypeDraw.admit("device", "model", p.model, [
              "grIII",
              "x100vi",
            ] as const),
          },
          s,
        ),
      remote: ({ model: _model, ...rest }, s) =>
        AutoMovieArchetypeRemote.create(rest, s),
      tablet: (p, s) =>
        AutoMovieArchetypeTablet.create(
          {
            ...p,
            model: ArchetypeDraw.admit("device", "model", p.model, [
              "wifi",
              "cellular",
            ] as const),
          },
          s,
        ),
      walkieTalkie: (p, s) =>
        AutoMovieArchetypeRadio.create(
          {
            ...p,
            model: ArchetypeDraw.admit("device", "model", p.model, [
              "nimh1400",
              "liIon1600",
              "liIon2250",
              "liIon2900",
            ] as const),
          },
          s,
        ),
    };
    return variants[kind](params, seed);
  }

  /**
   * The kinds, each built by its own producer: `phone`
   * (`AutoMovieArchetypePhone`), `camera`, a compact camera
   * (`AutoMovieArchetypeCamera`), `remote`, a remote control
   * (`AutoMovieArchetypeRemote`), `tablet` (`AutoMovieArchetypeTablet`) and
   * `walkieTalkie`, a two-way radio (`AutoMovieArchetypeRadio`).
   */
  export type Kind = HandheldDevice.Kind;

  /** Saved device selectors in their catalogue order. */
  export const KINDS: readonly HandheldDevice.Kind[] = [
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
   * - `grip`: the hand's power grip on the case's back, across its thickness;
   *   every kind.
   * - `pinch`: a lateral pinch across the case 2 cm above its bottom; a phone and
   *   a remote.
   * - `support`: the lower outer edge braced from below; a camera.
   * - `screen`: the display, on the front of a phone or tablet and on the back of
   *   a camera.
   * - `lens`: the lens on a camera's front or a phone's back.
   * - `button`: a remote's front button or a camera's shutter button.
   * - `speaker`: a walkie-talkie's front speaker grille.
   */
  export type Affordance = HandheldDevice.Affordance;

  /**
   * Case width, height and thickness in metres and body mass in kilograms.
   * Camera thickness excludes its forward lens projection.
   */
  export type Dimension = HandheldDevice.Dimension;

  /** Units shared by the device bands and catalogue figures. */
  export const UNITS: Readonly<
    Record<HandheldDevice.Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    width: "m",
    height: "m",
    thickness: "m",
    mass: "kg",
  };

  /**
   * Saved kind, optional ID and applicable fixed dimensions or catalogue model.
   * Saved phone and remote recipes ignore a recorded model field.
   */
  export type IParams = HandheldDevice.IParams;

  /** Dimensions of one catalogue entry, in metres and kilograms. */
  export type Figures = HandheldDevice.Figures;

  /**
   * Model labels for the compact cameras, tablet configurations and radio
   * battery configurations.
   */
  export type Model = HandheldDevice.Model;

  /**
   * Catalogue dimensions and mass by device kind and model. Each row keeps its
   * correlated figures.
   */
  export const MODELS: Readonly<{
    [HandheldDevice.K in HandheldDevice.Kind]?: Readonly<
      Record<
        HandheldDevice.IKindModels[HandheldDevice.K],
        HandheldDevice.Figures
      >
    >;
  }> = {
    camera: {
      grIII: { width: 0.1094, height: 0.0619, thickness: 0.0332, mass: 0.257 },
      x100vi: { width: 0.128, height: 0.0748, thickness: 0.0553, mass: 0.471 },
    },
    tablet: {
      wifi: { width: 0.1795, height: 0.2486, thickness: 0.007, mass: 0.477 },
      cellular: {
        width: 0.1795,
        height: 0.2486,
        thickness: 0.007,
        mass: 0.481,
      },
    },
    walkieTalkie: {
      nimh1400: {
        width: 0.0615,
        height: 0.1277,
        thickness: 0.042,
        mass: 0.406,
      },
      liIon1600: {
        width: 0.0615,
        height: 0.1277,
        thickness: 0.039,
        mass: 0.341,
      },
      liIon2250: {
        width: 0.0615,
        height: 0.1277,
        thickness: 0.044,
        mass: 0.346,
      },
      liIon2900: {
        width: 0.0615,
        height: 0.1277,
        thickness: 0.044,
        mass: 0.348,
      },
    },
  };

  /**
   * Applicable free dimensions by kind. Phone and remote use bands for their
   * entire size and mass.
   */
  export const BANDS: Readonly<
    Record<
      HandheldDevice.Kind,
      Readonly<
        Partial<Record<HandheldDevice.Dimension, IAutoMovieArchetypeBand>>
      >
    >
  > = {
    phone: {
      width: AutoMovieArchetypeBand.metres(
        0.0642,
        0.078,
        HandheldDeviceData.PHONE,
        true,
      ),
      height: AutoMovieArchetypeBand.metres(
        0.1315,
        0.1634,
        HandheldDeviceData.PHONE,
        true,
      ),
      thickness: AutoMovieArchetypeBand.metres(
        0.00564,
        0.00875,
        HandheldDeviceData.PHONE,
        true,
      ),
      mass: HandheldDeviceData.kg(0.135, 0.249, HandheldDeviceData.PHONE, true),
    },
    camera: {},
    remote: {
      width: AutoMovieArchetypeBand.metres(
        0.035,
        0.042,
        HandheldDeviceData.REMOTE,
        true,
      ),
      height: AutoMovieArchetypeBand.metres(
        0.136,
        0.142,
        HandheldDeviceData.REMOTE,
        true,
      ),
      thickness: AutoMovieArchetypeBand.metres(
        0.00925,
        0.02,
        HandheldDeviceData.REMOTE,
        true,
      ),
      mass: HandheldDeviceData.kg(
        0.0434,
        0.085,
        HandheldDeviceData.REMOTE,
        true,
      ),
    },
    tablet: {},
    walkieTalkie: {},
  };

  /** Named device factories by saved selector. */
  export interface IProducers {
    /** Smartphone factory with optional fixed band dimensions. */
    phone: typeof AutoMovieArchetypePhone.create;

    /** Compact camera factory with a catalogue body choice. */
    camera: typeof AutoMovieArchetypeCamera.create;

    /** Remote-control factory with optional fixed band dimensions. */
    remote: typeof AutoMovieArchetypeRemote.create;

    /** Tablet factory for Wi-Fi and cellular configurations. */
    tablet: typeof AutoMovieArchetypeTablet.create;

    /** Radio factory with a catalogue battery and body configuration. */
    walkieTalkie: typeof AutoMovieArchetypeRadio.create;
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
