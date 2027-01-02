import { TAP_BANDS } from "../../internal/templates/tap/TAP_BANDS";
import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { declareTapPart } from "../../internal/templates/tap/declareTapPart";

import type { AutoMovieArchetypeMixer } from "./AutoMovieArchetypeMixer";

/** A single-lever mixer tap, which turns for heat and lifts for flow. */
export namespace AutoMovieArchetypeTap {
  /** The affordance ids. */
  export type Affordance = "lever" | "lift" | "mouth";

  /** The dimensions of the published series. */
  export type Published = "height" | "reach" | "outlet";

  /** The dimensions, metres, degrees and kilograms. */
  export type Dimension =
    | Published
    | "diameter"
    | "spoutDiameter"
    | "leverWidth"
    | "leverHeight"
    | "leverDepth"
    | "turn"
    | "lift"
    | "mass";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    height: "m",
    diameter: "m",
    reach: "m",
    outlet: "m",
    spoutDiameter: "m",
    leverWidth: "m",
    leverHeight: "m",
    leverDepth: "m",
    turn: "degrees",
    lift: "degrees",
    mass: "kg",
  };

  /** The parts that have a color of their own. */
  export type Colored = "body" | "lever";

  /** The authored colors of a mixer whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = {
    body: "#c9ccd1",
    lever: "#b9bcc0",
  };

  /** The published series' range of each dimension it gives. */
  export const BANDS: Readonly<Record<Published, IAutoMovieModelBand>> = TAP_BANDS;

  /** Reference installation measurements in metres, degrees and kilograms. */
  export const REFERENCE = {
    diameter: 0.04,
    spoutDiameter: 0.02,
    turn: 90,
    lift: 25,
    leverWidth: 0.015,
    leverHeight: 0.012,
    leverDepth: 0.09,
    mass: 1,
  } as const;

  /** What a mixer tap part is made to: any size over {@link REFERENCE} and {@link BANDS}. */
  export interface IPartParams
    extends Readonly<
      Partial<Record<Exclude<Dimension, "mass">, IAutoMovieModelDeclaration.IBind<number, string>>>
    > {
    /** Its mass, kilograms. */
    readonly mass?: number;

    /** The water that leaves the spout. Absent, nothing pours and there is no `pouring`. */
    readonly stream?: AutoMovieArchetypeMixer.IStream;

    /** High-detail forms of single solids, keyed `<member>-<solid>`. */
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /**
   * Declare a mixer tap as a part whose controls, ports and sites carry the names of
   * {@link Affordance}, with the site `leverGrip` on the lever. Its `base` port is in the middle
   * of its foot on the counter.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareTapPart(params);
  }
}
