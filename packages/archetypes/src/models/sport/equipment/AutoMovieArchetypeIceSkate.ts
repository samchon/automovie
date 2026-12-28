import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../../internal/animal-parts/PartMeasure";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { ICE_SKATE_REFERENCE } from "../../../internal/sport-implements/ICE_SKATE_REFERENCE";
import { ICE_SKATE_UNITS } from "../../../internal/sport-implements/ICE_SKATE_UNITS";
import { SPORT_COLORS } from "../../../internal/sport-implements/SPORT_COLORS";
import { SPORT_DRESSES } from "../../../internal/sport-implements/SPORT_DRESSES";
import { createIceSkateArchetype } from "../../../internal/sport-implements/createIceSkateArchetype";
import { declareIceSkatePart } from "../../../internal/sport-parts/declareIceSkatePart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Constructs one hockey skate. */
export namespace AutoMovieArchetypeIceSkate {
  /**
   * One hockey skate, standing on its runner with the toe toward `+Z`.
   *
   * The runner is ground hollow, so it meets the ice in two edges, and rockered,
   * so it touches at its middle and rises toward both ends. Two holders carry
   * the boot: a sole, a wall round the foot, a toe cap and an ankle shell that
   * leans forward. The boot is open where a foot and a leg go in. A size the
   * author does not state is the reference's.
   *
   * Use `detail: "high"` for the waisted towers of the blade's holder.
   *
   * @param params The boot's, holder's and runner's sizes and the mass.
   * @param seed The draw's seed; no dimension is left to draw.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeIceSkate.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeIceSkate.Affordance,
    AutoMovieArchetypeIceSkate.Dimension
  > {
    const { detail, ...skate } = params;
    return dressModel(
      createIceSkateArchetype(skate, seed),
      detail,
      SPORT_DRESSES.iceSkate,
    );
  }

  /**
   * The affordance ids. Each site is an unrotated socket frame with `+Y` up:
   *
   * - `boot`: the top of the boot's sole under the heel, a quarter of the foot's
   *   length behind the boot's middle, where the wearer's foot seats.
   * - `blade`: the middle of the hollow at the ice, the model's origin, where the
   *   skate stands.
   * - `leftEdge`, `rightEdge`: the runner's two edges at its middle, half the
   *   steel's thickness to `+X` and `-X`, the left and right of a skater facing
   *   the toe; a skater carves on one of them.
   *
   * `ankle` is the shell's joint, degrees that the leg leans toward the toe.
   */
  export type Affordance =
    | "boot"
    | "blade"
    | "leftEdge"
    | "rightEdge"
    | "ankle";

  /**
   * The sizes that are the reference's unless the author states them, metres:
   *
   * - `foot`, `blade`: the boot's and the runner's length.
   * - `wall`: how thick the boot's walls and its toe cap are.
   * - `quarter`: how high the wall stands round the foot over the sole.
   * - `cuffLength`, `cuffWidth`: the ankle shell, front to back and across. The
   *   boot's heel is rounded by half of `cuffWidth` too, so the shell stands
   *   flush with it; a shell wider than the boot is reported.
   * - `toe`: how far the toe cap reaches back from the boot's front.
   * - `flex`: how far the ankle shell leans forward, degrees.
   * - `holderLength`, `holderWidth`, `holderSpacing`: each holder and the
   *   distance between the middles of the two.
   * - `hollow`: the radius the steel is ground to across.
   * - `rocker`: the radius it is ground to lengthwise.
   */
  export type Shape =
    | "foot"
    | "blade"
    | "wall"
    | "quarter"
    | "cuffLength"
    | "cuffWidth"
    | "toe"
    | "flex"
    | "holderLength"
    | "holderWidth"
    | "holderSpacing"
    | "hollow"
    | "rocker";

  /**
   * The dimensions: a {@link Shape} and
   *
   * - `width`: the boot's width at the ball of the foot, metres; toward the heel
   *   it narrows to `cuffWidth`.
   * - `sole`: the height of the boot's sole, metres.
   * - `collar`: the ankle shell's height, metres.
   * - `holder`: a holder's height, metres.
   * - `steel`, `thickness`: the runner's height and thickness, metres.
   * - `mass`: the whole skate, kilograms.
   * - `grind`: how deep the hollow is, metres, which the compiler works out.
   * - `rise`: how high the runner's ends stand over the ice, metres, worked out
   *   the same way.
   */
  export type Dimension =
    | Shape
    | "width"
    | "sole"
    | "collar"
    | "holder"
    | "steel"
    | "thickness"
    | "mass"
    | "grind"
    | "rise";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    ICE_SKATE_UNITS;

  /** What a size is where the author states none. */
  export const REFERENCE = {
    ...ICE_SKATE_REFERENCE,
    mass: 0.7,
    width: 0.1,
    sole: 0.045,
    collar: 0.115,
    holder: 0.029,
    steel: 0.015,
    thickness: 0.003,
  } as const;

  /**
   * The parts that have a color of their own:
   *
   * - `boot`, `toeCap`, `ankleShell`: the boot, its toe and what goes round the ankle.
   * - `runner`, `edges`: the steel and its two ground edges.
   * - `holders`: what holds the steel under the boot.
   */
  export type Colored = "boot" | "toeCap" | "ankleShell" | "runner" | "edges" | "holders";

  /** The authored colors, which stand where an author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = SPORT_COLORS.iceSkate;

  /** The author states the mass and every main section, sizes in metres. */
  export interface IParams
    extends Partial<Record<Shape, number>>, AutoMovieArchetypeDetail.IOptions {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    location?: IAutoMovieCompilerLocation;

    /** The whole skate's mass, kilograms. */
    mass: number;
    width: number;
    sole: number;
    collar: number;
    holder: number;
    steel: number;
    thickness: number;

    /** Scene id, unique when staging more than one skate. */
    id?: string;
  }

  /** A hockey skate as one part, metres, degrees and kilograms. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass" | "grind" | "rise">, PartMeasure>>> {
    readonly massKg?: PartMeasure;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Declare an ice hockey skate as one part exposing `boot`, `blade`, `leftEdge`, `rightEdge` and `ankle`. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareIceSkatePart(params);
  }
}
