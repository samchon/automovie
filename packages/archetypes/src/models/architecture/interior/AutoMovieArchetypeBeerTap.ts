import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { dressModel } from "../../../internal/detail-forms/dressModel";
import { FIXTURE_DETAILS } from "../../../internal/fixture-detail/FIXTURE_DETAILS";
import { declareBeerTapPart } from "../../../internal/part-templates/interior/declareBeerTapPart";
import { BEER_TAP_BANDS } from "../../../internal/plumbing-fixtures/BEER_TAP_BANDS";
import { BEER_TAP_COLORS } from "../../../internal/plumbing-fixtures/BEER_TAP_COLORS";
import { BEER_TAP_UNITS } from "../../../internal/plumbing-fixtures/BEER_TAP_UNITS";
import { createBeerTap } from "../../../internal/plumbing-fixtures/createBeerTap";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** A beer tower on a bar with two faucets, each opened by a lever a hand pulls. */
export namespace AutoMovieArchetypeBeerTap {
  /**
   * A two-faucet beer tower on a bar counter: a column on a round base under a
   * tee head, a standard faucet out of each side of the head's front.
   *
   * The counter is the `XZ` plane, the tower's base centred on the origin, the
   * faucets facing the bartender at `+Z`, spaced along `X`. Each faucet's shank
   * leaves the head's front face at the head's middle height; its spout hangs
   * the maker's drop under the shank and its lever stud rises over the spout.
   * `leftMouth` and `rightMouth` are the spouts' tips, sockets facing down,
   * under which a glass is held; `leftTap` and `rightTap` are the lever studs'
   * tops, where a tap handle screws on and a hand pulls it. The tap handle
   * itself is not built. `leftPull` and `rightPull` are the studs' hinges in the
   * faucets, which a pull toward the bartender turns.
   *
   * @param params Any dimension the author fixes.
   * @param seed Draws within each free dimension's band.
   * @returns The fixture declaration.
   */
  export function create(
    params: AutoMovieArchetypeBeerTap.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeBeerTap.Affordance,
    AutoMovieArchetypeBeerTap.Dimension
  > {
    const { detail, ...own } = params;
    return dressModel(
      createBeerTap(own, seed),
      detail,
      FIXTURE_DETAILS.beerTap,
    );
  }

  /**
   * The affordance ids:
   *
   * - `leftMouth`, `rightMouth`: the spouts' tips at `+X` and `-X`, facing down.
   * - `leftTap`, `rightTap`: the lever studs' tops, where a handle is pulled.
   * - `leftPull`, `rightPull`: the studs' hinges, opening toward `+Z`.
   */
  export type Affordance =
    | "leftMouth"
    | "rightMouth"
    | "leftTap"
    | "rightTap"
    | "leftPull"
    | "rightPull";

  /**
   * The dimensions of the published tower and faucets, metres:
   *
   * - `height`: the head's top above the counter.
   * - `columnDiameter`, `baseDiameter`, `headDiameter`: the round parts'.
   * - `spacing`: between the faucets' centres.
   * - `faucetLength`, `faucetOut`: the faucet's end and its spout, out from the
   *   head's front.
   * - `faucetDrop`: from the shank's centre down to the spout's tip.
   * - `studRise`: from that tip up to the top of the lever's stud.
   */
  export type Published =
    | "height"
    | "columnDiameter"
    | "baseDiameter"
    | "headDiameter"
    | "spacing"
    | "faucetLength"
    | "faucetOut"
    | "faucetDrop"
    | "studRise";

  /**
   * The published dimensions and those no drawing gives:
   *
   * - `plate`: the base's thickness.
   * - `bodyWidth`, `studWidth`: the diameters of the faucet's bars.
   * - `headWidth`: the head's length across the bar.
   * - `pull`: a lever's turn from closed to open, degrees.
   * - `mass`: kilograms.
   */
  export type Dimension =
    | Published
    | "plate"
    | "bodyWidth"
    | "studWidth"
    | "headWidth"
    | "pull"
    | "mass";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    BEER_TAP_UNITS;

  /**
   * The parts that have a color of their own:
   *
   * - `tower`: the base, the column and the head.
   * - `faucets`: both faucets with their spouts and studs.
   */
  export type Colored = "tower" | "faucets";

  /** The authored colors of a tower whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> =
    BEER_TAP_COLORS;

  /** The parameters: the author's measures and those of a tower they measured. */
  export interface IParams
    extends
      AutoMovieArchetypeDetail.IOptions,
      Partial<Record<Published, number>>,
      Record<Exclude<Dimension, Published>, number> {
    /** The model's id, unique in a scene; `beerTap` when absent. */
    id?: string;
    location?: IAutoMovieCompilerLocation;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /**
     * `published`, when absent, is the tower and the faucet of the read
     * drawings. `specimen` is one the author measured, who then states every
     * dimension.
     */
    source?: "published" | "specimen";
  }

  /** The published figure of each dimension that the drawings give. */
  export const BANDS: Readonly<Record<Published, IAutoMovieModelValue>> =
    BEER_TAP_BANDS;

  /** Reference installation measurements in metres, degrees and kilograms. */
  export const REFERENCE = {
    plate: 0.01,
    bodyWidth: 0.025,
    studWidth: 0.01,
    headWidth: 0.305,
    pull: 40,
    mass: 5,
  } as const;

  /** What a beer tower part is made to: any size over {@link BANDS} and {@link REFERENCE}. */
  export interface IPartParams
    extends Readonly<
      Partial<Record<Exclude<Dimension, "mass">, IAutoMovieModelDeclaration.IBind<number, string>>>
    > {
    /** Its mass when empty, kilograms. */
    readonly mass?: number;

    /** High-detail forms of single solids, keyed `<member>-<solid>`. */
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /**
   * Declare a beer tower as a part whose controls, ports and sites carry the names of
   * {@link Affordance}. Its `base` port is in the middle of its foot on the counter.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareBeerTapPart(params);
  }
}
