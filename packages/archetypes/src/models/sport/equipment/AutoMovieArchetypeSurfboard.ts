import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../../internal/animal-parts/PartMeasure";
import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { SPORT_DRESSES } from "../../../internal/sport-implements/SPORT_DRESSES";
import { declareSurfboardPart } from "../../../internal/sport-parts/declareSurfboardPart";
import { SURFBOARD_COLORS } from "../../../internal/wearable-geometry/SURFBOARD_COLORS";
import { SURFBOARD_MODELS } from "../../../internal/wearable-geometry/SURFBOARD_MODELS";
import { SURFBOARD_REFERENCE } from "../../../internal/wearable-geometry/SURFBOARD_REFERENCE";
import { SURFBOARD_UNITS } from "../../../internal/wearable-geometry/SURFBOARD_UNITS";
import { createSurfboardArchetype } from "../../../internal/wearable-geometry/createSurfboardArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** A surfboard with its fins. */
export namespace AutoMovieArchetypeSurfboard {
  /**
   * A shortboard lying flat on the ground, its length along `Z` and its nose
   * toward `-Z`.
   *
   * It is one of the maker's three boards read, the model given or one drawn
   * from the seed, or a `specimen` of the author's own sizes. It is widest at
   * its middle, level along its deck, and narrows, thins and bends up toward its
   * nose and tail. `top` is the level top, the surface the feet stand on and the
   * chest lies on. An author who wants fixed places on it for a rider gives
   * their distances, and a board without them has the deck alone. `rail` is the
   * carry grip on the `+X` edge. Both lower rail lines can be sampled on a
   * moving prop.
   *
   * The makers sell the fins apart, so a board has none until `fins` says which.
   * They reach below the origin, into the water or the sand.
   *
   * Use `detail: "high"` for foiled fins.
   *
   * @param params The board and any dimension the author fixes.
   * @param seed Supply a seed for any unfixed choices or measurements.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeSurfboard.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeSurfboard.Affordance,
    AutoMovieArchetypeSurfboard.Dimension
  > {
    const { detail, ...board } = params;
    return dressModel(
      createSurfboardArchetype(board, seed),
      detail,
      SPORT_DRESSES.surfboard,
    );
  }

  /**
   * The boards read, Lost's Driver 2.0 by length: `5'10`, `6'0` and `6'2`. A
   * `specimen` is another board, of which the author states length, width and
   * thickness.
   */
  export type Model = keyof typeof SURFBOARD_MODELS | "specimen";

  /**
   * The fins under the tail: `none`, `single` in the middle, two at the `side`s,
   * or all three of a `thruster`.
   */
  export type Fins = "none" | "single" | "side" | "thruster";

  /**
   * The dimensions, metres unless stated:
   *
   * - `length`, `width`, `thickness`: the board's, its model's.
   * - `deckLength`, `deckWidth`: the level deck, and the breadth that a body may
   *   rest on all along it.
   * - `frontWidth`, `rearWidth`: the board where its level deck ends.
   * - `gauge`: how far from either end `noseWidth` and `tailWidth` are measured.
   * - `noseWidth`, `tailWidth`, `tipWidth`, `tailBlock`: the board there and at
   *   its very ends.
   * - `gaugeThickness`: at the gauge; halfway between the two others when absent.
   * - `tipThickness`: at the very ends.
   * - `noseRise`, `noseRocker`, `tailRise`, `tailRocker`: the underside above the
   *   ground at the gauge and at the end.
   * - `railRound`, `gaugeRound`, `tipRound`: the edge cut from a rail's corners along the
   *   deck, at the gauge and at the very ends.
   * - `mass`: kilograms.
   * - `frontFoot`, `rearFoot`: the middle of each foot's place, ahead of and
   *   behind the board's middle. Each is optional.
   * - `palmAhead`, `palmSpacing`: the two palms' places ahead of the middle, and
   *   between their middles. State both or neither.
   * - `proneBehind`: the middle of the trunk's place behind the board's middle.
   *   Optional.
   * - `footLength`, `palmLength`, `palmWidth`, `trunkLength`: those places along
   *   the board, and a palm's across it.
   * - `finHeight`, `finBase`, `finTip`, `finSweep`, `finThickness`: a fin down,
   *   along its root and its tip, the tip's front behind the root's, and across.
   * - `finRoot`: the fin's tab in the board.
   * - `finInset`, `sideFinInset`: the middle fin's root and the side ones' before
   *   the tail's end.
   * - `sideFinSpacing`: between the side fins.
   * - `finMass`: one fin, kilograms.
   */
  export type Dimension =
    | "length"
    | "width"
    | "thickness"
    | "mass"
    | Place
    | Shape;

  /** The sizes that a share of the board or a reference gives when absent. */
  export type Shape =
    | "deckLength"
    | "deckWidth"
    | "frontWidth"
    | "rearWidth"
    | "gauge"
    | "noseWidth"
    | "tailWidth"
    | "tipWidth"
    | "tailBlock"
    | "gaugeThickness"
    | "tipThickness"
    | "noseRise"
    | "noseRocker"
    | "tailRise"
    | "tailRocker"
    | "railRound"
    | "gaugeRound"
    | "tipRound"
    | "footLength"
    | "palmLength"
    | "palmWidth"
    | "trunkLength"
    | "finHeight"
    | "finBase"
    | "finTip"
    | "finSweep"
    | "finThickness"
    | "finRoot"
    | "finInset"
    | "sideFinInset"
    | "sideFinSpacing"
    | "finMass";

  /** The distances that give a rider's places on the deck. */
  export type Place =
    | "frontFoot"
    | "rearFoot"
    | "palmAhead"
    | "palmSpacing"
    | "proneBehind";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = SURFBOARD_UNITS;

  /**
   * Each board's figures, metres: Lost Driver 2.0 size
   * chart, 5'10 x 18.75 x 2.36 in, 6'0 x 19.18 x 2.40 in, 6'2 x 19.50 x 2.50 in
   * (https://lostsurfboards.com/surfboards/driver/).
   */
  export const MODELS: Readonly<
    Record<
      Exclude<Model, "specimen">,
      Readonly<Partial<Record<Dimension, number>>>
    >
  > = SURFBOARD_MODELS;

  /** What a size is that neither its author nor a share of the board gives. */
  export const REFERENCE: Readonly<Partial<Record<Dimension, number>>> = {
    ...SURFBOARD_REFERENCE,
    mass: 3,
    frontFoot: 0.36,
    rearFoot: 0.36,
    palmAhead: 0.3,
    palmSpacing: 0.3,
    proneBehind: 0.15,
  };

  /**
   * The affordance ids:
   *
   * - `top`: the level top, the surface the feet and the chest meet.
   * - `rail`: the `+X` edge at the board's middle and half its thickness, a
   *   handle whose `+X` runs along the edge and whose aperture is the
   *   thickness.
   * - `prone`: the deck patch the trunk lies on, `proneBehind` the middle.
   * - `leftPush`, `rightPush`: the palms' deck patches for a surfer facing the
   *   nose, `palmSpacing` apart and `palmAhead` of the middle.
   * - `frontStance`, `rearStance`: the feet's deck patches, `frontFoot` ahead of
   *   the middle and `rearFoot` behind it.
   * - `leftRail`, `rightRail`: the lower edges beside the level deck for pose
   *   readings, on the left and right of a surfer facing the nose.
   *
   * The model has a rider's place only when its distances are given.
   */
  export type Affordance =
    | "top"
    | "prone"
    | "leftPush"
    | "rightPush"
    | "rail"
    | "frontStance"
    | "rearStance"
    | "leftRail"
    | "rightRail";

  /**
   * The parts that have a color of their own:
   *
   * - `board`: the board.
   * - `fins`: its fins.
   */
  export type Colored = "board" | "fins";

  /** The authored colors of a surfboard whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = SURFBOARD_COLORS;

  /** The board, its measured mass and any fixed places on it for a rider. */
  export interface IParams
    extends
      Partial<Record<Place | Shape, number>>,
      AutoMovieArchetypeDetail.IOptions {
    location?: IAutoMovieCompilerLocation;

    /** Nose to tail, metres; a specimen's alone. */
    length?: number;

    /** Rail to rail at the widest, metres; a specimen's alone. */
    width?: number;

    /** Deck to underside at the middle, metres; a specimen's alone. */
    thickness?: number;

    /** The board's measured mass, kilograms. */
    mass: number;

    /** Which board; one of the maker's, drawn from the seed, when absent. */
    model?: Model;

    /** Which fins it carries; `none` when absent. */
    fins?: Fins;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;

    /** The model's id, unique in a scene; `surfboard` when absent. */
    id?: string;
  }

  /**
   * The names a caller may choose from, by the parameter that takes them. A `specimen`,
   * of which the author states the sizes, is not among them.
   */
  export const CHOICES = {
    model: kindsOf<Exclude<Model, "specimen">>({
      "5'10": true,
      "6'0": true,
      "6'2": true,
    }),
  } as const;

  /** A surfboard as one part, metres and kilograms. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    readonly model?: Model;
    readonly fins?: Fins;
    readonly massKg?: PartMeasure;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a surfboard as one part lying along `Z` with its nose toward `-Z`.
   *
   * Exposes `top`, `rail`, `leftRail`, `rightRail` and optional rider sites.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareSurfboardPart(params);
  }
}
