import type {
  IAutoMoviePartSpace,
} from "@automovie/interface";

import { declareBuildingSpace } from "../../internal/templates/declareBuildingSpace";
import { declareLiftSpace } from "../../internal/templates/declareLiftSpace";
import type { AutoMovieEnvironmentLayout } from "../layout/AutoMovieEnvironmentLayout";
import type { AutoMovieEnvironmentSite } from "../../primitives/AutoMovieEnvironmentSite";

/** Structure layouts populated with supplied parts. */
export namespace AutoMovieEnvironmentStructure {
  /** Input composing a building of keyed levels, rooms, stairs and mounted openings as a space. */
  export interface IBuildingSpaceProps extends AutoMovieEnvironmentSite.ILayoutSpaceBase {
    /** Entry identifier for the building within `layout`; defaults to `"building"`. */
    readonly buildingId?: string;

    /** Building levels, rooms, bare openings and interior stairs. */
    readonly building: AutoMovieEnvironmentLayout.IBuildingProps;

    /** Optional seed forwarded to the layout declaration. */
    readonly seed?: number;
  }

  /** Input composing a vertical lift shaft, keyed stops and optional part placements as a space. */
  export interface ILiftSpaceProps extends AutoMovieEnvironmentSite.ILayoutSpaceBase {
    /** Entry identifier for the lift within `layout`; defaults to `"lift"`. */
    readonly liftId?: string;

    /** Lift stops, rest state, clearances and the caller's car, landing doors and call plate. */
    readonly lift: AutoMovieEnvironmentLayout.ILiftProps;

    /** Optional seed forwarded to the layout declaration. */
    readonly seed?: number;
  }

  /** Compose a multi-level building with bare openings, stairs, mounted part openings and child spaces. */
  export function building(input: IBuildingSpaceProps): IAutoMoviePartSpace {
    return declareBuildingSpace(input);
  }

  /** Compose a vertical lift shaft with keyed stops and optional part placements as a reusable space. */
  export function lift(input: ILiftSpaceProps): IAutoMoviePartSpace {
    return declareLiftSpace(input);
  }
}
