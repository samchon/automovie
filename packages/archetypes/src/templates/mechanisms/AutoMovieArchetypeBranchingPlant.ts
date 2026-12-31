import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartRef,
} from "@automovie/interface";

import { declareBranchingPlant } from "../../internal/templates/branching-plant/declareBranchingPlant";
import type { AutoMovieArchetypeBeam } from "../../primitives/media/AutoMovieArchetypeBeam";
import type { AutoMovieArchetypeCluster } from "../../primitives/shapes/AutoMovieArchetypeCluster";
import type { AutoMovieArchetypeContact } from "../../primitives/physics/AutoMovieArchetypeContact";
import type { AutoMovieArchetypeCourse } from "./AutoMovieArchetypeCourse";

/** Trees, shrubs and stems with a tapered trunk, branching course and crown pattern. */
export namespace AutoMovieArchetypeBranchingPlant {
  /** Public maps and mass of the assembled plant. */
  export type Publish = Pick<
    IAutoMoviePartAssembly,
    "ports" | "controls" | "sites" | "bands" | "totalKg" | "rig"
  >;

  /** A branch leaf repeated along a phyllotaxis course with a root-rupture limit. */
  export interface IBranch {
    /** Branch leaf carrying its own root port. */
    readonly part: IAutoMoviePartLeaf;
    /** Course placing the branch copies around the trunk or stem. */
    readonly course: AutoMovieArchetypeCourse.IInput["course"];
    readonly travel?: AutoMovieArchetypeCourse.IInput["travel"];
    /** Carrier port of the trunk where the branch course origin joins. */
    readonly at: IAutoMoviePartRef;
    /** Root site added to the branch leaf, carrying the rupture limit. */
    readonly load: {
      readonly site: string;
      readonly frame: AutoMovieArchetypeContact.Site["frame"];
      readonly rupture: AutoMovieArchetypeContact.Bearing["rupture"];
      readonly root: AutoMovieArchetypeContact.Bearing["root"];
    };
  }

  /** Inputs of one branching plant. */
  export interface IInput {
    /** Local occurrence key of the trunk or stem. */
    readonly base: string;
    /** Tapered elastic trunk or stem declaration. */
    readonly trunk: AutoMovieArchetypeBeam.IInput;
    /** Phyllotaxis branch course and root-rupture load limit. */
    readonly branches?: IBranch;
    /** Crown pattern scattered around the trunk top. */
    readonly crown?: AutoMovieArchetypeCluster.ILooseInput;
    readonly draw?: IAutoMoviePartAssembly["draw"];
    readonly ground?: IAutoMoviePartAssembly["ground"];
    readonly publish?: Publish;
  }

  /** Compose one plant from its tapered trunk, branch course and crown pattern. */
  export function part(input: IInput): IAutoMoviePartAssembly {
    return declareBranchingPlant(input);
  }
}
