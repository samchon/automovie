import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../../internal/animal-parts/PartMeasure";
import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { SKI_BANDS } from "../../../internal/sport-implements/SKI_BANDS";
import { SKI_LENGTHS } from "../../../internal/sport-implements/SKI_LENGTHS";
import { SKI_REFERENCE } from "../../../internal/sport-implements/SKI_REFERENCE";
import { SKI_UNITS } from "../../../internal/sport-implements/SKI_UNITS";
import { SPORT_COLORS } from "../../../internal/sport-implements/SPORT_COLORS";
import { SPORT_DRESSES } from "../../../internal/sport-implements/SPORT_DRESSES";
import { createSkiArchetype } from "../../../internal/sport-implements/createSkiArchetype";
import { declareSkiPart } from "../../../internal/sport-parts/declareSkiPart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** One alpine ski with its binding, for downhill skiing. */
export namespace AutoMovieArchetypeSki {
  /**
   * An alpine ski lying flat on the snow, its tip toward `-Z`.
   *
   * Its length is one of LINE Blend's four, given or drawn from the seed, or the
   * author's own. It is narrowest under the boot, widens in a curve to where it
   * meets the snow before and behind, and turns up at both ends. Unloaded it
   * stands on those two places with its middle arched above the snow. Its
   * middle is as thick as Rossignol's patent claims for an alpine ski. A toe and
   * a heel piece leave a boot's sole between them. The heel piece holds the boot until the
   * channel `bindingRelease` of the staging is above 0, and then tips back by the joint
   * `heelLift`. A ski with a stated `flex` bends up at its ends by the channel `flex`,
   * metres, and down where that is negative. A size the author does not state is the
   * reference's.
   *
   * Use `detail: "high"` for toe and heel pieces with a housing on a plate and a jaw.
   *
   * @param params The length and any size the author states.
   * @param seed Supply a seed for any unfixed choices or measurements.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeSki.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeSki.Affordance,
    AutoMovieArchetypeSki.Dimension
  > {
    const { detail, ...ski } = params;
    return dressModel(createSkiArchetype(ski, seed), detail, SPORT_DRESSES.ski);
  }

  /**
   * The affordance ids, all at the stance, 20 mm behind the ski's centre:
   *
   * - `stance`: the ski's top under the boot, where the binding holds the boot,
   *   an unrotated surface frame with `+Y` up, the waist's width along `X` and
   *   the boot sole's length along `Z`.
   * - `rest`: the running surface under the stance, an unrotated frame with `+Y`
   *   up, the waist's width along `X` and `contact` along `Z`. It lies the
   *   camber above the snow until a skier's weight presses it flat.
   * - `leftEdge`, `rightEdge`: the base's two side edges on `-X` and `+X`, the
   *   left and right of a skier who faces the tip. Each is a ledge `contact`
   *   long with `+Y` up and `+X` along the edge, toward the tail on the left
   *   edge and toward the tip on the right; a turning skier sets the ski on one
   *   of them.
   * - `heelLift`: the heel piece's hinge, degrees from closed.
   * - `flexBend<k>`: the hinges of a ski with a `flex`, from the tip.
   */
  export type Affordance =
    | "stance"
    | "rest"
    | "leftEdge"
    | "rightEdge"
    | "heelLift"
    | `flexBend${number}`;

  /** What a size is where the author states none. */
  export const REFERENCE: Readonly<Record<Shape, number>> = SKI_REFERENCE;

  /**
   * The sizes that are the reference's unless the author states them, metres unless
   * stated:
   *
   * - `tip`, `waist`, `tail`: how wide the ski is where it meets the snow in
   *   front, under the boot and where it meets the snow behind.
   * - `stance`: how far behind the ski's middle the boot's middle stands,
   *   negative ahead of it.
   * - `tipLength`, `tipRise`, `tailLength`, `tailRise`: how long each turned-up
   *   end is and how high it ends.
   * - `endWidth`, `endThickness`: how wide the ski ends, and how thick it is from
   *   where it meets the snow to its ends.
   * - `camber`: how high the unloaded ski arches under the boot.
   * - `contact`: how long the base's and the edges' marked places are.
   * - `soleLength`: the boot sole between the binding's two pieces.
   * - `bindingLength`, `bindingWidth`, `bindingHeight`: each of those pieces.
   * - `heelLift`: how far the heel piece tips back, degrees.
   * - `linearMass`: what the ski weighs for each metre, kilograms. It follows
   *   from `mass` where the author states that.
   */
  export type Shape =
    | "tip"
    | "waist"
    | "tail"
    | "stance"
    | "tipLength"
    | "tipRise"
    | "tailLength"
    | "tailRise"
    | "endWidth"
    | "endThickness"
    | "camber"
    | "contact"
    | "soleLength"
    | "bindingLength"
    | "bindingWidth"
    | "bindingHeight"
    | "heelLift"
    | "linearMass";

  /**
   * The dimensions: a {@link Shape} and
   *
   * - `length`: the ski, metres, its picked length's or the author's.
   * - `thickness`: its middle, metres.
   * - `mass`: one ski with its binding, kilograms; `length` times `linearMass`
   *   where the author states none.
   * - `flex`: how far an end goes up at the most with the boot held, metres; a ski
   *   without it is stiff.
   */
  export type Dimension = Shape | "length" | "thickness" | "mass" | "flex";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = SKI_UNITS;

  /** LINE Blend's lengths. */
  export type Length = keyof typeof SKI_LENGTHS;

  /** Each length LINE Blend lists, metres. */
  export const LENGTHS: Readonly<
    Record<Length, Readonly<Partial<Record<Dimension, number>>>>
  > = SKI_LENGTHS;

  /**
   * The parts that have a color of their own:
   *
   * - `ski`: the ski.
   * - `binding`: the toe piece and the heel piece.
   */
  export type Colored = "ski" | "binding";

  /** The authored colors, which stand where an author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = SPORT_COLORS.ski;

  /**
   * The parameters: the length and any size the author states. A `specimen`
   * states its `length`; a listed size brings its own.
   */
  export interface IParams
    extends
      Partial<Record<Dimension, number>>,
      AutoMovieArchetypeDetail.IOptions {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    location?: IAutoMovieCompilerLocation;
    /** LINE Blend's size or `specimen`; a listed one, drawn from the seed, when absent. */
    size?: Length | "specimen";

    /** The model's id, unique in a scene; `ski` when absent. */
    id?: string;
  }

  /** The band of the drawn dimension. */
  export const BANDS: Readonly<Record<"thickness", IAutoMovieModelBand>> =
    SKI_BANDS;

  /**
   * The names a caller may choose from, by the parameter that takes them. A `specimen`,
   * of which the author states the sizes, is not among them.
   */
  export const CHOICES = {
    size: kindsOf<Length>(SKI_LENGTHS),
  } as const;

  /** An alpine ski as one part, metres, degrees and kilograms. */
  export interface IPartParams
    extends Readonly<Partial<Record<Shape | "length" | "thickness", PartMeasure>>> {
    readonly size?: Length;
    readonly massKg?: PartMeasure;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare an alpine ski as one part lying along `Z` with its tip toward `-Z`.
   *
   * Exposes `stance`, `rest`, `leftEdge`, `rightEdge`, `heelLift` and `bindingRelease`.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareSkiPart(params);
  }
}
