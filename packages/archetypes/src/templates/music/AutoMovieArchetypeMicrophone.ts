import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelLine,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareMicrophonePart } from "../../internal/templates/microphone/declareMicrophonePart";

/** Declares a microphone, or a stand that holds one. */
export namespace AutoMovieArchetypeMicrophone {
  /** Kinds of microphone or stand. */
  export type Kind = "handheld" | "boomStand" | "straightStand" | "lavalier" | "deskStand";
  /** Floor stand kinds. */
  export type StandKind = "boomStand" | "straightStand";
  /** Stand configuration. */
  export interface IStandForm { top: "boom" | "clip"; foot: "legs" | "base"; }
  /** Affordance ids. */
  export type Affordance =
    | "grip" | "head" | "height" | "tilt" | "heightClutch" | "tiltKnob"
    | "jaw" | "mount" | "shaftGrip" | "wear" | "cableRoot" | "rest" | "muteButton";
  /** Every dimension. */
  export type Dimension =
    | "length" | "head" | "tail" | "minHeight" | "maxHeight" | "boom" | "spread" | "mass"
    | "lower" | "upper" | "leg" | "hub" | "overlap" | "clip" | "tilt"
    | "capsuleLength" | "capsuleDiameter" | "windscreenDiameter" | "mountLength"
    | "clipWidth" | "clipHeight" | "clipThickness" | "jawGap" | "cableLength" | "cableDiameter"
    | "baseDiameter" | "topDiameter" | "baseHeight" | "baseMass" | "rubberThickness"
    | "neckReach" | "neckRise" | "neckDiameter" | "grilleDiameter" | "grilleLength"
    | "muteDiameter" | "muteHeight" | "muteReach" | "muteTravel";
  /** Ring definition for desk stand grille/button. */
  export interface IRing { at: number; radius: number; }
  /** Lavalier build. */
  export interface ILavalierBuild { foam: number; bend: number; lever: number; mount: number; }
  /** Desk stand build. */
  export interface IDeskBuild { grille: readonly IRing[]; band: number; bandPlace: number; button: readonly IRing[]; }
  /** Floor stand build. */
  export interface IStandBuild {
    clutch: { thick: number; long: number; turn: number };
    knob: { thick: number; reach: number; turn: number };
    boom: number;
    clip: number;
  }
  /** All builds. */
  export interface IBuilds { stand: IStandBuild; lavalier: ILavalierBuild; deskStand: IDeskBuild; }

  /** Default builds. */
  export const BUILDS: Readonly<IBuilds> = {
    lavalier: { foam: 0.8, bend: 0.25, lever: 0.25, mount: 2 },
    stand: { clutch: { thick: 1.4, long: 1.2, turn: 90 }, knob: { thick: 1.2, reach: 1.5, turn: 180 }, boom: 1, clip: 1 },
    deskStand: {
      grille: [{ at: 0.25, radius: 1 }, { at: 0.75, radius: 1 }, { at: 1, radius: 0.8 }],
      band: 0.12, bandPlace: 0.5,
      button: [{ at: 0, radius: 1 }, { at: 0.75, radius: 1 }, { at: 1, radius: 0.8 }],
    },
  };

  /** Reference values for all kinds. */
  export const PART_REFERENCE = {
    handheld: { length: 0.1805, head: 0.0492, tail: 0.02508, mass: 0.33 },
    boomStand: {
      lower: 0.025, upper: 0.019, leg: 0.016, hub: 0.25, overlap: 0.1, clip: 0.04, clipWidth: 0.03,
      tilt: 60, minHeight: 0.914, maxHeight: 1.6, boom: 0.8, spread: 0.65, baseDiameter: 0.25,
      baseHeight: 0.03, mass: 2,
    },
    straightStand: {
      lower: 0.025, upper: 0.019, leg: 0.016, hub: 0.25, overlap: 0.08, clip: 0.04, clipWidth: 0.03,
      tilt: 60, minHeight: 0.87, maxHeight: 1.575, boom: 0.8, spread: 0.65, baseDiameter: 0.25,
      baseHeight: 0.03, mass: 3.6,
    },
    lavalier: {
      capsuleLength: 0.018, capsuleDiameter: 0.006, windscreenDiameter: 0.014, mountLength: 0.009,
      clipWidth: 0.016, clipHeight: 0.022, clipThickness: 0.0015, jawGap: 0.002,
      cableLength: 0.09, cableDiameter: 0.002, mass: 0.012,
    },
    deskStand: {
      baseDiameter: 0.14, topDiameter: 0.1316, baseHeight: 0.022, baseMass: 0.78, rubberThickness: 0.003,
      neckReach: 0.07, neckRise: 0.18, neckDiameter: 0.009, capsuleLength: 0.045, capsuleDiameter: 0.024,
      grilleDiameter: 0.032, grilleLength: 0.026, muteDiameter: 0.014, muteHeight: 0.0035,
      muteReach: 0.0392, muteTravel: 0.002, mass: 0.85,
    },
  } as const;

  /** Reference alias. */
  export const REFERENCE: Readonly<Record<Kind, Readonly<Partial<Record<Dimension, number>>>>> = PART_REFERENCE;
  /** Published bands (empty fallback for part mode). */
  export const BANDS: Readonly<Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>>>> = {
    handheld: {}, boomStand: {}, straightStand: {}, lavalier: {}, deskStand: {},
  };
  /** Units. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    length: "m", head: "m", tail: "m", minHeight: "m", maxHeight: "m", boom: "m", spread: "m", mass: "kg",
    lower: "m", upper: "m", leg: "m", hub: "m", overlap: "m", clip: "m", tilt: "degrees",
    capsuleLength: "m", capsuleDiameter: "m", windscreenDiameter: "m", mountLength: "m",
    clipWidth: "m", clipHeight: "m", clipThickness: "m", jawGap: "m", cableLength: "m", cableDiameter: "m",
    baseDiameter: "m", topDiameter: "m", baseHeight: "m", baseMass: "kg", rubberThickness: "m",
    neckReach: "m", neckRise: "m", neckDiameter: "m", grilleDiameter: "m", grilleLength: "m",
    muteDiameter: "m", muteHeight: "m", muteReach: "m", muteTravel: "m",
  };
  /** Colored parts. */
  export const COLORS = {
    handle: "#2b2d31", grille: "#7d8288", stand: "#1f2124", tubes: "#b9bcc2", locks: "#2b2d31",
    capsule: "#1f2124", foam: "#222428", clip: "#2b2d31", cable: "#181a1d", base: "#2b2d31",
    rubber: "#181a1d", neck: "#4a4d52", mute: "#3a3d42",
  } as const;
  export type Colored = keyof typeof COLORS;
  export const KINDS: readonly Kind[] = ["handheld", "boomStand", "straightStand", "lavalier", "deskStand"];
  export const CHOICES = { kind: KINDS, top: ["boom", "clip"] as const, foot: ["legs", "base"] as const } as const;

  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;
  /** Kind-specific options. */
  export interface IPartForms {
    readonly handheld: object;
    readonly boomStand: Partial<IStandForm> & { readonly build?: Partial<IStandBuild> };
    readonly straightStand: Partial<IStandForm> & { readonly build?: Partial<IStandBuild> };
    readonly lavalier: { readonly build?: Partial<ILavalierBuild>; readonly cable?: IAutoMovieModelLine.IMatter };
    readonly deskStand: { readonly build?: Partial<IDeskBuild> };
  }
  /** Where a handheld microphone or floor stand's sizes come from. */
  export type Size = "published" | "specimen";
  /** Part parameters. */
  export type IPartParams<Own extends Kind = Kind> = {
    readonly [K in Own]: Readonly<Partial<Record<Exclude<keyof (typeof PART_REFERENCE)[K], "mass">, PartMeasure>>> &
      IPartForms[K] & { readonly kind: K; readonly size?: Size; readonly kg?: number };
  }[Own];

  /** A microphone or stand as a composable part. */
  export function part(params: IPartParams = { kind: "handheld" }): IAutoMoviePartAssembly {
    return declareMicrophonePart(params);
  }
}
