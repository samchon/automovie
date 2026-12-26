import type { IAutoMovieHumanPair } from "../anatomy";
import type { AutoMovieBodySide } from "../../skeleton";
import type { IAutoMovieHumanEarPlate } from "./IAutoMovieHumanEarPlate";
import type { IAutoMovieHumanTusk } from "./IAutoMovieHumanTusk";

/**
 * Independent construction choices on a measured person.
 *
 * An omitted part or side uses its anatomical profile. An unavailable
 * implementation or revision leaves that side at its default and reports
 * the selection path. An empty selection changes no part.
 */
export interface IAutoMovieHumanParts {
  readonly ears?: Readonly<Partial<IAutoMovieHumanPair<IAutoMovieHumanParts.IEar>>>;
  /** Independent regions. Omit a paired side to select both. */
  readonly sections?: readonly IAutoMovieHumanParts.ISection[];
  /** Independent tooth extensions. The first valid selection owns its root. */
  readonly tusks?: readonly IAutoMovieHumanTusk[];
}

export namespace IAutoMovieHumanParts {
  /** A region of one continuous section drawing. */
  export type Region =
    | "neck" | "chest" | "trunk" | "pelvis"
    | "upperArm" | "lowerArm" | "upperLeg" | "lowerLeg"
    | "palm" | "thumb" | "index" | "middle" | "ring" | "pinky"
    | "foot" | "bigtoe" | "indextoe" | "middletoe" | "ringtoe" | "littletoe";

  /**
   * An independent drawing for the named section stations, with the surrounding
   * joins and measured girths retained. Assign each region and side once.
   * The first valid assignment stands if two rows overlap.
   */
  export interface ISection {
    readonly region: Region;
    /** Omit for neck, chest, trunk and pelvis. */
    readonly side?: AutoMovieBodySide;
    /** Name of a section builder. "anatomical" revision "1" keeps the measured form. */
    readonly factory: string;
    readonly revision: string;
    /** Positive dimensionless profile samples in station order for a supplied builder. */
    readonly profile?: readonly number[];
  }

  /**
   * The auricle and its hollow share the tragion and one outline.
   *
   * Both processes resolve the same factory and revision. "anatomical"
   * revision "1" uses the measured ear without an outline. "outline"
   * revision "1" requires a closed radial profile in the ear plate.
   */
  export interface IEar {
    /** Implementation identifier within the ear factories. */
    readonly factory: string;
    /** Exact implementation revision. */
    readonly revision: string;
    /**
     * Positive dimensionless radii at equal fractions of one turn, starting
     * below the concha and going up the back on either side. Omit the repeated
     * endpoint. The profile fits the measured length and plate breadth.
     *
     * @minItems 3
     */
    readonly reach?: readonly number[];
    /** Deform the selected shell and hollow together about the tragion. */
    readonly plate?: IAutoMovieHumanEarPlate;
  }
}
