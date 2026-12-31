import type {
  IAutoMovieColor,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareCompactMirrorPart } from "../../internal/templates/compactmirror/declareCompactMirrorPart";

/** Declares a pocket compact mirror and a handled vanity mirror. */
export namespace AutoMovieArchetypeCompactMirror {
  /** Mirror kinds. */
  export type Kind = "clamshellCompact" | "handMirror";
  /** Public places and controls. */
  export type Affordance = "lidHinge" | "baseGrip" | "lidTab" | "pan" | "worn" | "grip" | "face";
  /** Compact dimensions. */
  export type CompactDimension = "diameter" | "thickness" | "mass";
  /** Hand mirror dimensions. */
  export type HandMirrorDimension =
    | "diameter"
    | "thickness"
    | "frameWidth"
    | "handleLength"
    | "handleWidth"
    | "handleThickness"
    | "mass";
  /** Any mirror dimension. */
  export type Dimension = CompactDimension | HandMirrorDimension;
  /** Hinge knuckle proportions. */
  export interface IKnuckle {
    readonly width: number;
    readonly play: number;
    readonly behind: number;
    readonly leaf: number;
  }
  /** Clamshell build proportions. */
  export interface IClamshellBuild {
    readonly chamfer: number;
    readonly opening: number;
    readonly tab: number;
    readonly tabDepth: number;
    readonly tabRoot: number;
    readonly pan: number;
    readonly glass: number;
    readonly knuckle: IKnuckle;
  }
  /** Hand mirror build proportions. */
  export interface IHandMirrorBuild {
    readonly bevel: number;
    readonly back: number;
    readonly glass: number;
  }
  /** Clamshell coloured parts. */
  export type ClamshellColored = "case" | "pan" | "glass";
  /** Hand mirror coloured parts. */
  export type HandMirrorColored = "frame" | "glass";
  /** Default colours per kind. */
  export const COLORS: Readonly<{
    clamshellCompact: Readonly<Record<ClamshellColored, string>>;
    handMirror: Readonly<Record<HandMirrorColored, string>>;
  }> = {
    clamshellCompact: { case: "#3a3a3a", pan: "#d8c8b8", glass: "#cfd8dc" },
    handMirror: { frame: "#2c2f33", glass: "#cfd8dc" },
  };
  /** Default builds per kind. */
  export const BUILDS: Readonly<{
    clamshellCompact: IClamshellBuild;
    handMirror: IHandMirrorBuild;
  }> = {
    clamshellCompact: {
      chamfer: 0.1,
      opening: 150,
      tab: 0.25,
      tabDepth: 0.3,
      tabRoot: 0.04,
      pan: 0.2,
      glass: 0.05,
      knuckle: { width: 0.13, play: 0.005, behind: 1.2, leaf: 0.03 },
    },
    handMirror: { bevel: 0.15, back: 0.75, glass: 0.05 },
  };
  /** Reference sizes per kind. */
  export const REFERENCE: Readonly<{
    clamshellCompact: Readonly<Record<CompactDimension, number>>;
    handMirror: Readonly<Record<HandMirrorDimension, number>>;
  }> = {
    clamshellCompact: { diameter: 0.082, thickness: 0.0228, mass: 0.09 },
    handMirror: {
      diameter: 0.15,
      thickness: 0.012,
      frameWidth: 0.012,
      handleLength: 0.11,
      handleWidth: 0.028,
      handleThickness: 0.012,
      mass: 0.25,
    },
  };
  /** Names a caller may choose from. */
  export const CHOICES = { kind: ["clamshellCompact", "handMirror"] as const } as const;
  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;
  /** Pocket compact parameters. */
  export interface ICompactPartParams
    extends Readonly<Partial<Record<Exclude<CompactDimension, "mass">, PartMeasure>>> {
    readonly kind?: "clamshellCompact";
    readonly build?: Readonly<Partial<IClamshellBuild>>;
    readonly colors?: Readonly<Partial<Record<ClamshellColored, string>>>;
    readonly powder?: Pick<IAutoMovieColor, "r" | "g" | "b">;
    readonly kg?: number;
  }
  /** Hand mirror parameters. */
  export interface IHandMirrorPartParams
    extends Readonly<Partial<Record<Exclude<HandMirrorDimension, "mass">, PartMeasure>>> {
    readonly kind: "handMirror";
    readonly build?: Readonly<Partial<IHandMirrorBuild>>;
    readonly colors?: Readonly<Partial<Record<HandMirrorColored, string>>>;
    readonly kg?: number;
  }
  /** Either mirror's part parameters. */
  export type IPartParams = ICompactPartParams | IHandMirrorPartParams;
  /** Declare a mirror lying on the origin. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareCompactMirrorPart(params, REFERENCE, BUILDS, COLORS);
  }
}
