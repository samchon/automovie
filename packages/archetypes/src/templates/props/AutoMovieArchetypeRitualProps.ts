import type { IAutoMovieModelDeclaration, IAutoMovieModelYieldSqueeze, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareRitualPropsPart } from "../../internal/templates/ritualprops/declareRitualPropsPart";

/** Declares contemplative ritual props: meditation cushion, prayer mat, incense stick and burner. */
export namespace AutoMovieArchetypeRitualProps {
  export type Kind = "meditationCushion" | "prayerMat" | "incenseStick" | "incenseBurner";
  export type Affordance = "seat" | "top" | "kneeZone" | "palmZone" | "foreheadZone" | "grip" | "tip" | "ashMount";
  export type MeditationCushionDimension = "diameter" | "height" | "mass";
  export type PrayerMatZone = "kneeDistance" | "palmDistance" | "foreheadDistance" | "zoneWidth" | "zoneDepth";
  export type PrayerMatDimension = "width" | "length" | "thickness" | "mass" | PrayerMatZone;
  export type IncenseStickDimension = "length" | "coreDiameter" | "coatedDiameter" | "bareLength" | "mass";
  export type IncenseBurnerDimension = "diameter" | "height" | "wallThickness" | "floorThickness" | "ashDepth" | "footHeight" | "footDiameter" | "mass";
  export type Dimension = MeditationCushionDimension | PrayerMatDimension | IncenseStickDimension | IncenseBurnerDimension;
  export const COLORS = {
    cloth: "#6d2f4b", piping: "#4a1f33", mat: "#2e6b5e", border: "#b8952f", arch: "#7c2f2a",
    tassels: "#e6d9b8", splint: "#c9a066", coating: "#5a3a2a", ember: "#e05a1f", bowl: "#8a6d3b", ash: "#b7b2a8",
  } as const;
  export type Colored = keyof typeof COLORS;
  export interface IRing { readonly at: number; readonly radius: number }
  export interface ICushionBuild { readonly panel: readonly IRing[]; readonly piping: readonly IRing[]; readonly side: readonly IRing[] }
  export interface IBorder { readonly from: number; readonly to: number }
  export interface IWoven { readonly across: number; readonly along: number }
  export interface ITassels { readonly count: number; readonly width: number; readonly length: number; readonly root: number; readonly thickness: number }
  export interface IMatBuild { readonly border: IBorder; readonly arch: readonly IWoven[]; readonly tassels: ITassels }
  export interface IBurnerBuild { readonly body: readonly IRing[]; readonly mouth: readonly IRing[]; readonly feet: number; readonly ash: number }
  export interface IBuilds {
    readonly meditationCushion: ICushionBuild;
    readonly prayerMat: IMatBuild;
    readonly incenseBurner: IBurnerBuild;
  }
  export const BUILDS: Readonly<IBuilds> = {
    meditationCushion: {
      panel: [{ at: 0, radius: 0.74 }, { at: 0.05, radius: 0.87 }],
      piping: [{ at: 0.05, radius: 0.89 }, { at: 0.07, radius: 0.89 }],
      side: [{ at: 0.07, radius: 0.88 }, { at: 0.17, radius: 0.96 }, { at: 0.33, radius: 1 }, { at: 0.67, radius: 1 }, { at: 0.83, radius: 0.96 }, { at: 0.93, radius: 0.88 }],
    },
    prayerMat: {
      border: { from: 0.04, to: 0.08 },
      arch: [
        { across: -0.3, along: -0.42 }, { across: 0.3, along: -0.42 }, { across: 0.3, along: 0.2 },
        { across: 0.27, along: 0.27 }, { across: 0.17, along: 0.34 }, { across: 0, along: 0.42 },
        { across: -0.17, along: 0.34 }, { across: -0.27, along: 0.27 }, { across: -0.3, along: 0.2 },
      ],
      tassels: { count: 24, width: 0.6, length: 0.03, root: 0.2, thickness: 0.5 },
    },
    incenseBurner: {
      body: [{ at: 0, radius: 0.72 }, { at: 0.35, radius: 0.9 }, { at: 0.7, radius: 0.98 }, { at: 1, radius: 1 }],
      mouth: [{ at: 0.5, radius: 0.98 }, { at: 1, radius: 0.91 }],
      feet: 0.54,
      ash: 0.07,
    },
  };
  export const REFERENCE: Readonly<{
    meditationCushion: Readonly<Record<MeditationCushionDimension, number>>;
    prayerMat: Readonly<Record<PrayerMatDimension, number>>;
    incenseStick: Readonly<Record<IncenseStickDimension, number>>;
    incenseBurner: Readonly<Record<IncenseBurnerDimension, number>>;
  }> = {
    meditationCushion: { diameter: 0.33, height: 0.18, mass: 1.8 },
    prayerMat: { width: 0.7, length: 1.15, thickness: 0.006, kneeDistance: 0.42, palmDistance: 0.9, foreheadDistance: 1, zoneWidth: 0.4, zoneDepth: 0.14, mass: 0.8 },
    incenseStick: { length: 0.23, coreDiameter: 0.0015, coatedDiameter: 0.004, bareLength: 0.04, mass: 0.001 },
    incenseBurner: { diameter: 0.1, height: 0.055, wallThickness: 0.004, floorThickness: 0.005, ashDepth: 0.03, footHeight: 0.012, footDiameter: 0.014, mass: 0.8 },
  };
  export const CHOICES = { kind: ["meditationCushion", "prayerMat", "incenseStick", "incenseBurner"] as const } as const;
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;
  export interface IMeditationCushionPartParams extends Readonly<Partial<Record<Exclude<MeditationCushionDimension, "mass">, PartMeasure>>> {
    readonly kind?: "meditationCushion";
    readonly squeeze?: IAutoMovieModelYieldSqueeze;
    readonly build?: Readonly<Partial<ICushionBuild>>;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly kg?: number;
  }
  export interface IPrayerMatPartParams extends Readonly<Partial<Record<Exclude<PrayerMatDimension, "mass">, PartMeasure>>> {
    readonly kind: "prayerMat";
    readonly build?: Readonly<Partial<IMatBuild>>;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly kg?: number;
  }
  export interface IIncenseStickPartParams extends Readonly<Partial<Record<Exclude<IncenseStickDimension, "mass">, PartMeasure>>> {
    readonly kind: "incenseStick";
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly kg?: number;
  }
  export interface IIncenseBurnerPartParams extends Readonly<Partial<Record<Exclude<IncenseBurnerDimension, "mass">, PartMeasure>>> {
    readonly kind: "incenseBurner";
    readonly build?: Readonly<Partial<IBurnerBuild>>;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly kg?: number;
  }
  export type IPartParams = IMeditationCushionPartParams | IPrayerMatPartParams | IIncenseStickPartParams | IIncenseBurnerPartParams;
  /** Declare a ritual prop on the origin. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareRitualPropsPart(params, REFERENCE, BUILDS, COLORS);
  }
}
