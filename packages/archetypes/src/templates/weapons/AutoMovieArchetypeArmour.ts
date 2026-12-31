import type { AutoMovieModelUnit, IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartYield } from "@automovie/interface";

import { declareArmourPart } from "../../../internal/templates/weapons/declareArmourPart";

/** Plate, mail and limb armour pieces worn on a declared bone. */
export namespace AutoMovieArchetypeArmour {
  export type Kind = "openHelmet" | "closedHelmet" | "brimmedHelmet" | "cuirass" | "mail" | "gauntlet" | "vambrace" | "greave";
  export type LimbKind = "gauntlet" | "vambrace" | "greave";
  export type Segment = "hand" | "lowerArm" | "upperArm" | "lowerLeg" | "upperLeg";
  export type FingerPart = "fingers" | "fingertips" | "thumb" | "thumb-tip";
  export type SegmentBone = "MiddleProximal" | "ThumbProximal";
  export type Affordance = "wear" | "visor" | "open" | "fingers" | "thumb" | "frontYoke" | "backYoke";
  export type Colored = "steel" | "leather" | "mail";
  export const COLORS: Readonly<Record<Colored, string>> = {
    steel: "#8a8d91", leather: "#4a3324", mail: "#6c7076",
  };
  export type Dimension =
    | "height" | "width" | "depth" | "thickness" | "pad" | "mass" | "headRadius"
    | "shellRadius" | "crownRadius" | "rimAngle" | "rimDrop" | "chestBreadth";
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    height: "m", width: "m", depth: "m", thickness: "m", pad: "m", mass: "kg",
    headRadius: "m", shellRadius: "m", crownRadius: "m", rimAngle: "degrees",
    rimDrop: "m", chestBreadth: "m",
  };
  export const KINDS: readonly Kind[] = [
    "openHelmet", "closedHelmet", "brimmedHelmet", "cuirass", "mail", "gauntlet", "vambrace", "greave",
  ];
  export const FINGERS: Readonly<Record<FingerPart, SegmentBone>> = {
    fingers: "MiddleProximal", fingertips: "MiddleProximal", thumb: "ThumbProximal", "thumb-tip": "ThumbProximal",
  };
  export const REFERENCE = {
    openHelmet: { thickness: 0.002 }, closedHelmet: { thickness: 0.002 },
    brimmedHelmet: { thickness: 0.002 }, cuirass: {}, mail: { depth: 0.28 },
    gauntlet: { thickness: 0.0015 }, vambrace: { thickness: 0.0015 }, greave: { thickness: 0.0015 },
  } as const;
  export const BANDS: Readonly<Record<Kind, Readonly<Record<string, never>>>> = {
    openHelmet: {}, closedHelmet: {}, brimmedHelmet: {}, cuirass: {}, mail: {},
    gauntlet: {}, vambrace: {}, greave: {},
  };
  export const BUILD = {
    facet: 22.5, rim: 45, brow: -22.5, crown: 0.375, lining: 0.02,
    visor: { proud: 1.06, temple: 10, pin: 0.006, lift: 70 },
    torso: { neck: 1 / 3, shoulder: 1 / 6, arm: 1 / 3, spread: 1 / 3 },
    hand: { cuff: 1 / 3, palm: 116 / 193, depth: 0.75, thumb: 1 / 3, fingerBend: 90, thumbBend: 60 },
    opening: { cuirass: 100, limb: 120 },
  } as const;
  export const CHOICES = { kind: KINDS } as const;
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;
  export interface IMail {
    readonly wall?: PartMeasure;
    readonly fabric?: Extract<IAutoMoviePartYield, { readonly type: "sheet" }>["fabric"];
    readonly source?: string;
  }
  export interface IPartParams {
    readonly kind?: Kind;
    readonly side?: "left" | "right";
    readonly width?: PartMeasure;
    readonly height?: PartMeasure;
    readonly depth?: PartMeasure;
    readonly thickness?: PartMeasure;
    readonly kg?: PartMeasure;
    readonly mail?: IMail;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Name the bone a kind of armour covers, a limb piece on the stated side. */
  export function bone(kind: LimbKind, side: "left" | "right"): string;
  export function bone(kind: Exclude<Kind, LimbKind>): string;
  export function bone(kind: Kind, side: "left" | "right" = "left"): string {
    if (kind === "openHelmet" || kind === "closedHelmet" || kind === "brimmedHelmet") return "head";
    if (kind === "cuirass" || kind === "mail") return "chest";
    const part = kind === "gauntlet" ? "Hand" : kind === "vambrace" ? "Forearm" : "Shin";
    return `${side}${part}`;
  }

  /** Declare one armour piece with its wear sites and kind-specific controls. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareArmourPart(params);
  }
}
