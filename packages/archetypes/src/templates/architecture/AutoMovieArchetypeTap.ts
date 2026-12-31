import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { declareTapPart } from "../../internal/templates/tap/declareTapPart";
import { AutoMovieArchetypeDraw } from "../../primitives/assembly/AutoMovieArchetypeDraw";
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

  const TAP_SOURCE = {
    type: "several" as const,
    sources: [
      {
        type: "web" as const,
        title: "Weinmann & Schanz, GROHE Eurosmart S-size washbasin mixer",
        address: "https://weinmann-schanz.de/de/en/Plumbing/Brand-search/Grohe/Bath-fittings/Series/Eurosmart/Grohe-Eurosmart-S-size-washbasin-mixer-sid1384227.html" as const,
      },
      {
        type: "web" as const,
        title: "Galaxus, GROHE Eurosmart single-lever basin mixer S-size",
        address: "https://www.galaxus.de/en/s4/product/grohe-eurosmart-single-lever-basin-mixer-s-size-bathroom-fittings-11042650" as const,
      },
    ],
    reads: "146 to 169 mm high, the outlet 56 to 95 mm high, a projection of 106 to 109 mm",
  } as const;

  /** The published series' range of each dimension it gives. */
  export const BANDS: Readonly<Record<Published, IAutoMovieModelBand>> = {
    height: AutoMovieArchetypeDraw.band("m", 0.146, 0.169, TAP_SOURCE),
    reach: AutoMovieArchetypeDraw.band("m", 0.106, 0.109, TAP_SOURCE),
    outlet: AutoMovieArchetypeDraw.band("m", 0.056, 0.095, TAP_SOURCE),
  };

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
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareTapPart(params);
  }
}
