import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { PADEL_COURT_LENGTH } from "../../../internal/sport-implements/PADEL_COURT_LENGTH";
import { PADEL_COURT_NET } from "../../../internal/sport-implements/PADEL_COURT_NET";
import { PADEL_COURT_REFERENCE } from "../../../internal/sport-implements/PADEL_COURT_REFERENCE";
import { PADEL_COURT_STEP } from "../../../internal/sport-implements/PADEL_COURT_STEP";
import { PADEL_COURT_UNITS } from "../../../internal/sport-implements/PADEL_COURT_UNITS";
import { PADEL_COURT_WALL } from "../../../internal/sport-implements/PADEL_COURT_WALL";
import { PADEL_COURT_WIDTH } from "../../../internal/sport-implements/PADEL_COURT_WIDTH";
import { createPadelCourtArchetype } from "../../../internal/sport-implements/createPadelCourtArchetype";

/** A padel court with its glass walls, mesh fences and net. */
export namespace AutoMovieArchetypePadelCourt {
  /**
   * A padel court, the International Padel Federation's unless the author states
   * other sizes: the playing area 20 m long along Z and 10 m wide along X,
   * divided by a net 88 cm high at its centre, closed at each end by a back wall
   * 3 m high and on each side by a wall 3 m high for the first 2 m from the back
   * wall and 2 m high for the next 2 m. A wire fence on a steel frame rises over
   * the walls, to 4 m at the ends and to 3 m between them, and closes the sides
   * but for one opening at the net. The model's origin is the floor under the
   * net's centre, and the scene's ground is the floor.
   *
   * A ball is played off glass and fence alike, and each stops it. `net` is the
   * net's top centre, `end` and `far` the middles of the two back walls' feet.
   * Left is `+X`, the left of a player who faces the far end.
   *
   * @param params The mass and any size the author states.
   * @param seed The draw's seed; no dimension is left to draw.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypePadelCourt.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypePadelCourt.Affordance,
    AutoMovieArchetypePadelCourt.Dimension
  > {
    return createPadelCourtArchetype(params, seed);
  }

  /* Companion types and constants of {@link AutoMovieArchetypePadelCourt.create}. */
  /**
   * `net`, the net's top centre; `end` and `far`, the middles of the two back
   * walls' feet.
   */
  export type Affordance = "net" | "end" | "far";

  /**
   * The sizes that are the reference's unless the author states them, metres
   * unless stated:
   *
   * - `length`, `width`: the playing area between the walls' inner faces.
   * - `net`, `netEnd`: the net's height at its centre and at its posts.
   * - `netBand`, `netBandThickness`: the white band along its upper edge.
   * - `netMesh`, `twine`: the greatest distance between its strings, and their
   *   thickness.
   * - `post`, `postHeight`: a net post's side and height.
   * - `wall`, `step`: how high the back walls with the first side panels stand,
   *   and the second side panels.
   * - `panel`, `sheet`: a side panel's length, and the glass's thickness.
   * - `fence`, `endFence`: how high the fence rises along the sides, and over the
   *   back walls and the first side panels.
   * - `openingWidth`, `openingHeight`: the way in on each side.
   * - `mesh`, `wire`: the greatest distance between the fence's wires, and their
   *   thickness.
   * - `frame`: the side of the frame's square posts.
   * - `netDensity`, `fenceDensity`: how dense the net and the fence are as whole
   *   sheets, relative to the glass.
   */
  export type Shape =
    | "length"
    | "width"
    | "net"
    | "netEnd"
    | "netBand"
    | "netBandThickness"
    | "netMesh"
    | "twine"
    | "post"
    | "postHeight"
    | "wall"
    | "step"
    | "panel"
    | "sheet"
    | "fence"
    | "endFence"
    | "openingWidth"
    | "openingHeight"
    | "mesh"
    | "wire"
    | "frame"
    | "netDensity"
    | "fenceDensity";

  /** The dimensions: a {@link Shape} and `mass`, the court's in kilograms. */
  export type Dimension = Shape | "mass";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    PADEL_COURT_UNITS;

  /** What a size is where the author states none. */
  export const REFERENCE: Readonly<Record<Shape, number>> =
    PADEL_COURT_REFERENCE;

  /** The author states the mass, and any size other than the rule's. */
  export interface IParams extends Partial<Record<Shape, number>> {
    location?: IAutoMovieCompilerLocation;

    /** The whole mass of walls, fence, frame and net, kilograms. */
    mass: number;

    /** The model's id, unique in a scene; `padelCourt` when absent. */
    id?: string;
  }

  /** The playing area's length, metres: FIP Rules of Padel, 20 m. */
  export const LENGTH: number = PADEL_COURT_LENGTH;

  /** The playing area's width, metres: FIP Rules of Padel, 10 m. */
  export const WIDTH: number = PADEL_COURT_WIDTH;

  /** The net's height at its centre, metres: FIP Rules of Padel, 0.88 m. */
  export const NET: number = PADEL_COURT_NET;

  /**
   * The back walls' and the first side panels' height, metres: FIP Rules of
   * Padel, 3 m.
   */
  export const WALL: number = PADEL_COURT_WALL;

  /** The second side panels' height, metres: FIP Rules of Padel, 2 m. */
  export const STEP: number = PADEL_COURT_STEP;
}
