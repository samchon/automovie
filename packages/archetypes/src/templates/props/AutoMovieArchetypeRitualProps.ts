import { RITUAL_PROPS_REFERENCE } from "../../internal/templates/ritualprops/RITUAL_PROPS_REFERENCE";
import { RITUAL_PROPS_BUILDS } from "../../internal/templates/ritualprops/RITUAL_PROPS_BUILDS";
import { RITUAL_PROPS_COLORS } from "../../internal/templates/ritualprops/RITUAL_PROPS_COLORS";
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
  export const COLORS = RITUAL_PROPS_COLORS;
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
  export const BUILDS: Readonly<IBuilds> = RITUAL_PROPS_BUILDS;
  export const REFERENCE: Readonly<{
    meditationCushion: Readonly<Record<MeditationCushionDimension, number>>;
    prayerMat: Readonly<Record<PrayerMatDimension, number>>;
    incenseStick: Readonly<Record<IncenseStickDimension, number>>;
    incenseBurner: Readonly<Record<IncenseBurnerDimension, number>>;
  }> = RITUAL_PROPS_REFERENCE;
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
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareRitualPropsPart(params);
  }
}
