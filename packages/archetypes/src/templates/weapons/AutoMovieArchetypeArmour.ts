import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartYield,
} from "@automovie/interface";

import { ARMOUR_MODELS_DATA } from "../../internal/templates/weapons/ARMOUR_MODELS_DATA";
import { declareArmourPart } from "../../internal/templates/weapons/declareArmourPart";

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
  export interface IHeadForm {
    readonly shell: "dome" | "brimmed";
  }
  export interface ITrunkForm {
    readonly shell: "trunk";
    readonly wall: "plate" | "mail";
  }
  export interface ILimbForm {
    readonly shell: "limb";
    readonly segment: Segment;
  }
  export type IForm = IHeadForm | ITrunkForm | ILimbForm;
  export interface IVisor {
    readonly proud: number;
    readonly temple: number;
    readonly pin: number;
    readonly lift: number;
  }
  export interface ITorso {
    readonly neck: IAutoMovieModelDeclaration.IExpression<never>;
    readonly shoulder: IAutoMovieModelDeclaration.IExpression<never>;
    readonly arm: IAutoMovieModelDeclaration.IExpression<never>;
    readonly spread: IAutoMovieModelDeclaration.IExpression<never>;
  }
  export interface IHand {
    readonly cuff: IAutoMovieModelDeclaration.IExpression<never>;
    readonly palm: IAutoMovieModelDeclaration.IExpression<never>;
    readonly depth: IAutoMovieModelDeclaration.IExpression<never>;
    readonly thumb: IAutoMovieModelDeclaration.IExpression<never>;
    readonly fingerBend: number;
    readonly thumbBend: number;
  }
  export interface IBuild {
    readonly facet: number;
    readonly rim: number;
    readonly brow: number;
    readonly crown: IAutoMovieModelDeclaration.IExpression<never>;
    readonly lining: number;
    readonly visor: IVisor;
    readonly torso: ITorso;
    readonly hand: IHand;
    readonly opening: Readonly<Record<"cuirass" | "limb", number>>;
  }
  export const REFERENCE = {
    openHelmet: { thickness: 0.002 }, closedHelmet: { thickness: 0.002 },
    brimmedHelmet: { thickness: 0.002 }, cuirass: {}, mail: { depth: 0.28 },
    gauntlet: { thickness: 0.0015 }, vambrace: { thickness: 0.0015 }, greave: { thickness: 0.0015 },
  } as const;
  export const BANDS: Readonly<Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>> = {
    openHelmet: {},
    closedHelmet: {},
    brimmedHelmet: {},
    cuirass: {
      thickness: {
        minimum: 0.0015,
        maximum: 0.003,
        unit: "m",
        source: {
          type: "web",
          title: "Alan Williams, What can scientific analysis tell us about the effectiveness of medieval arms and armour?, p. 172",
          address: "https://wratislavia.antiqua.uwr.edu.pl/wp-content/uploads/sites/573/2025/02/10-What-can-scientific-analysis-tell-us-about-the-effectiveness-of-medieval-arms-and-armour.pdf",
          reads: "comfortable-weight breastplates between 1.5 and 3 mm, limb armour thinner",
        },
      },
    },
    mail: {},
    gauntlet: {},
    vambrace: {},
    greave: {},
  };
  export const BUILD: Readonly<IBuild> = {
    facet: 22.5, rim: 45, brow: -22.5, crown: 0.375, lining: 0.02,
    visor: { proud: 1.06, temple: 10, pin: 0.006, lift: 70 },
    torso: { neck: 1 / 3, shoulder: 1 / 6, arm: 1 / 3, spread: 1 / 3 },
    hand: { cuff: 1 / 3, palm: 116 / 193, depth: 0.75, thumb: 1 / 3, fingerBend: 90, thumbBend: 60 },
    opening: { cuirass: 100, limb: 120 },
  };
  export type RecordSizes = Readonly<{
    readonly height: number;
    readonly width: number;
    readonly depth: number | null;
    readonly mass: number;
  }>;
  export interface IKindModels {
    readonly openHelmet: keyof typeof ARMOUR_MODELS_DATA.openHelmet;
    readonly closedHelmet: keyof typeof ARMOUR_MODELS_DATA.closedHelmet;
    readonly brimmedHelmet: keyof typeof ARMOUR_MODELS_DATA.brimmedHelmet;
    readonly cuirass: keyof typeof ARMOUR_MODELS_DATA.cuirass;
    readonly mail: keyof typeof ARMOUR_MODELS_DATA.mail;
    readonly gauntlet: keyof typeof ARMOUR_MODELS_DATA.gauntlet;
    readonly vambrace: keyof typeof ARMOUR_MODELS_DATA.vambrace;
    readonly greave: keyof typeof ARMOUR_MODELS_DATA.greave;
  }
  export type Model = IKindModels[Kind];
  export const MODELS: Readonly<{ [K in Kind]: Readonly<Record<IKindModels[K], RecordSizes>> }> = ARMOUR_MODELS_DATA;
  export const CHOICES = { kind: KINDS } as const;
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;
  export interface IMail {
    readonly wall?: PartMeasure;
    readonly fabric?: Extract<IAutoMoviePartYield, { readonly type: "sheet" }>["fabric"];
    readonly source?: string;
  }
  export interface IPartParams {
    readonly kind?: Kind;
    readonly form?: IForm;
    readonly model?: string;
    readonly side?: "left" | "right";
    readonly width?: PartMeasure;
    readonly height?: PartMeasure;
    readonly depth?: PartMeasure;
    readonly thickness?: PartMeasure;
    readonly kg?: PartMeasure;
    readonly mail?: IMail;
    readonly build?: Partial<IBuild>;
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