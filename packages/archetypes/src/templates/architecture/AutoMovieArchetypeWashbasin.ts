import { WASHBASIN_BANDS } from "../../internal/templates/washbasin/WASHBASIN_BANDS";
import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { declareWashbasinPart } from "../../internal/templates/washbasin/declareWashbasinPart";

import type { AutoMovieArchetypeMixer } from "./AutoMovieArchetypeMixer";

/** A washbasin on a wall with a mixer tap. */
export namespace AutoMovieArchetypeWashbasin {
  /** The affordance ids. The basin stands against the wall at `Z = 0` and faces `+Z`. */
  export type Affordance = "bowl" | "lift" | "edge" | "mouth" | "tap";

  /** The dimensions of the published basin and mixer. */
  export type Published =
    | "basinDepth"
    | "bowlDepth"
    | "bowlWidth"
    | "depth"
    | "tapHeight"
    | "tapOutlet"
    | "tapReach"
    | "width";

  /** The dimensions no sheet gives, which the author always states. */
  export type Authored =
    | "floorThickness"
    | "leverDepth"
    | "leverHeight"
    | "leverWidth"
    | "mass"
    | "rim"
    | "spoutDiameter"
    | "tapDiameter";

  /** The dimensions, metres, degrees and kilograms. */
  export type Dimension = Published | Authored | "leverLift" | "leverTurn";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    basinDepth: "m",
    bowlDepth: "m",
    bowlWidth: "m",
    depth: "m",
    tapHeight: "m",
    tapOutlet: "m",
    tapReach: "m",
    width: "m",
    floorThickness: "m",
    leverDepth: "m",
    leverHeight: "m",
    leverWidth: "m",
    mass: "kg",
    rim: "m",
    spoutDiameter: "m",
    tapDiameter: "m",
    leverLift: "degrees",
    leverTurn: "degrees",
  };

  /** The published figures and ranges of a washbasin. */
  export const BANDS: Readonly<
    Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>
  > = WASHBASIN_BANDS;

  /** What has a color of its own. */
  export type Colored = "body" | "fittings" | "lever";

  /** The authored colors where the author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = {
    body: "#eef0ee",
    fittings: "#c9ccd1",
    lever: "#b9bcc0",
  };

  /** Reference installation measurements in metres and kilograms. */
  export const REFERENCE = {
    mass: 16,
    rim: 0.865,
    floorThickness: 0.015,
    tapDiameter: 0.04,
    spoutDiameter: 0.02,
    leverWidth: 0.015,
    leverHeight: 0.012,
    leverDepth: 0.09,
  } as const;

  /** What a washbasin part is made to: any size over {@link REFERENCE} and {@link BANDS}. */
  export interface IPartParams
    extends Readonly<
      Partial<Record<Exclude<Dimension, "mass">, IAutoMovieModelDeclaration.IBind<number, string>>>
    > {
    /** Its mass when empty, kilograms. */
    readonly mass?: number;

    /** The water that leaves the spout. Absent, nothing pours and there is no `pouring`. */
    readonly stream?: AutoMovieArchetypeMixer.IStream;

    /** High-detail forms of single solids, keyed `<member>-<solid>`. */
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /**
   * Declare a washbasin as a part whose controls, ports and sites carry the names of
   * {@link Affordance}, with the site `leverGrip` on the lever. Its `base` port is on the wall at
   * the height of the floor.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareWashbasinPart(params);
  }
}
