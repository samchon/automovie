import type { AutoMovieModelUnit, IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareMagazinePart } from "../../internal/templates/weapons/declareMagazinePart";

/** A detachable box magazine for a pistol or rifle. */
export namespace AutoMovieArchetypeMagazine {
  export type Kind = "pistol" | "rifle";
  export const KINDS: readonly Kind[] = ["pistol", "rifle"];
  export const ROUNDS: Readonly<Record<Kind, number>> = { pistol: 0.237, rifle: 0.357 };
  export const LOAD_MASSES = {
    pistol: { mass: 0.237 }, rifle: { mass: 0.357 },
  } as const;
  export type Affordance = "feed" | "grip" | "rest" | "follower" | "column";
  export type Dimension =
    | "length" | "width" | "depth" | "mass" | "wall" | "basePlate" | "flange" | "curve"
    | "upperCurve" | "lip" | "lipLength" | "front" | "follower" | "followerDrop"
    | "roundDiameter" | "roundLength" | "noseLength" | "tipDiameter" | "rounds";
  export const REFERENCE = {
    pistol: { length: 0.12555, width: 0.0285, depth: 0.04188, mass: 0.0397 },
    rifle: { length: 0.1905, width: 0.022098, depth: 0.06604, mass: 0.1438 },
  } as const;
  export const ROUND = {
    pistol: { roundDiameter: 0.0098, roundLength: 0.029, noseLength: 0.01, tipDiameter: 0.00196, rounds: ROUNDS.pistol },
    rifle: { roundDiameter: 0.00762, roundLength: 0.045, noseLength: 0.015, tipDiameter: 0.001524, rounds: ROUNDS.rifle },
  } as const;
  export interface IBuild { readonly nose: Readonly<{ along: number; closed: number }>; }
  export const BUILD: Readonly<IBuild> = { nose: { along: 0.5, closed: 0.5 } };
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    length: "m", width: "m", depth: "m", mass: "kg", wall: "m", basePlate: "m", flange: "m",
    curve: "m", upperCurve: "m", lip: "m", lipLength: "m", front: "m", follower: "m",
    followerDrop: "m", roundDiameter: "m", roundLength: "m", noseLength: "m", tipDiameter: "m", rounds: "kg",
  };
  export const BANDS = { pistol: {}, rifle: {} } as const;
  export type Colored = "shell" | "follower" | "round";
  export const COLORS: Readonly<Record<Colored, string>> = {
    shell: "#3f4246", follower: "#55595f", round: "#b08d57",
  };
  export const CHOICES = { kind: KINDS } as const;
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;
  export interface IPartParams {
    readonly kind?: Kind;
    readonly loaded?: boolean;
    readonly length?: PartMeasure;
    readonly width?: PartMeasure;
    readonly depth?: PartMeasure;
    readonly wall?: PartMeasure;
    readonly basePlate?: PartMeasure;
    readonly curve?: PartMeasure;
    readonly upperCurve?: PartMeasure;
    readonly lip?: PartMeasure;
    readonly lipLength?: PartMeasure;
    readonly front?: PartMeasure;
    readonly follower?: PartMeasure;
    readonly followerDrop?: PartMeasure;
    readonly roundDiameter?: PartMeasure;
    readonly roundLength?: PartMeasure;
    readonly noseLength?: PartMeasure;
    readonly tipDiameter?: PartMeasure;
    readonly kg?: PartMeasure;
    readonly rounds?: number;
    readonly build?: Readonly<Partial<IBuild>> & Readonly<Partial<Record<
      "wall" | "basePlate" | "lip" | "lipLength" | "follower" | "followerDrop",
      PartMeasure
    >>>;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Declare a box magazine on its base plate with a sliding follower. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareMagazinePart(params);
  }
}
