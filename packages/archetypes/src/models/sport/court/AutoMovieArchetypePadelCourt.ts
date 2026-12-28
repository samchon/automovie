import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../../internal/animal-parts/PartMeasure";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { declarePadelCourtPart } from "../../../internal/sport-parts/declarePadelCourtPart";
import{ PADEL_COURT_REFERENCE } from "../../../internal/sport-implements/PADEL_COURT_REFERENCE";
import { PADEL_COURT_UNITS } from "../../../internal/sport-implements/PADEL_COURT_UNITS";
import { SPORT_COLORS } from "../../../internal/sport-implements/SPORT_COLORS";
import { SPORT_DRESSES } from "../../../internal/sport-implements/SPORT_DRESSES";
import { createPadelCourtArchetype } from "../../../internal/sport-implements/createPadelCourtArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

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
   * Use `detail: "high"` for posts of rolled square tube with plugged ends.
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
    const { detail, ...court } = params;
    return dressModel(
      createPadelCourtArchetype(court, seed),
      detail,
      SPORT_DRESSES.padelCourt,
    );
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
  export const REFERENCE = {
    ...PADEL_COURT_REFERENCE,
    mass: 8000,
  } as const;

  /**
   * The parts that have a color of their own:
   *
   * - `net`, `band`: the net and the tape along its top.
   * - `glass`: the walls.
   * - `steel`: the frame, the fence and the net's posts.
   */
  export type Colored = "net" | "band" | "glass" | "steel";

  /** The authored colors, which stand where an author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = SPORT_COLORS.padelCourt;

  /** The author states the mass, and any size other than the rule's. */
  export interface IParams
    extends Partial<Record<Shape, number>>, AutoMovieArchetypeDetail.IOptions {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    location?: IAutoMovieCompilerLocation;

    /** The whole mass of walls, fence, frame and net, kilograms. */
    mass: number;

    /** The model's id, unique in a scene; `padelCourt` when absent. */
    id?: string;
  }

  /** A padel court enclosure as one part, metres and kilograms. */
  export interface IPartParams extends Readonly<Partial<Record<Shape, PartMeasure>>> {
    readonly massKg?: PartMeasure;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a padel court enclosure as one part centred under its net.
   *
   * Exposes `net`, `end` and `far`.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declarePadelCourtPart(params);
  }
}
