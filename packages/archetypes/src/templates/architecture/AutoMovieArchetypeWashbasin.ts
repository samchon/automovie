import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { declareWashbasinPart } from "../../internal/templates/washbasin/declareWashbasinPart";
import { AutoMovieArchetypeDraw } from "../../primitives/assembly/AutoMovieArchetypeDraw";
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

  const KINGSTON_SOURCE = {
    type: "web" as const,
    title: "Kohler Kingston K-2005 wall-mount basin specification sheet",
    address: "https://techcomm.kohler.com/techcomm/pdf/K-2005_spec_US-CA_Kohler_en.pdf" as const,
    reads: "21-1/4 x 18-1/8 in (540 x 460 mm), basin 16 x 10 in (406 x 254 mm), basin depth 10-1/8 in (257 mm)",
  } as const;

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

  /** The published figures and ranges of a washbasin. */
  export const BANDS: Readonly<
    Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>
  > = {
    width: AutoMovieArchetypeDraw.value("m", 0.54, KINGSTON_SOURCE),
    depth: AutoMovieArchetypeDraw.value("m", 0.46, KINGSTON_SOURCE),
    bowlWidth: AutoMovieArchetypeDraw.value("m", 0.406, KINGSTON_SOURCE),
    bowlDepth: AutoMovieArchetypeDraw.value("m", 0.254, KINGSTON_SOURCE),
    basinDepth: AutoMovieArchetypeDraw.value("m", 0.257, KINGSTON_SOURCE),
    tapHeight: AutoMovieArchetypeDraw.band("m", 0.146, 0.169, TAP_SOURCE),
    tapReach: AutoMovieArchetypeDraw.band("m", 0.106, 0.109, TAP_SOURCE),
    tapOutlet: AutoMovieArchetypeDraw.band("m", 0.056, 0.095, TAP_SOURCE),
  };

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
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareWashbasinPart(params);
  }
}
