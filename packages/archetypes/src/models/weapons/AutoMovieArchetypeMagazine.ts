import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { kindsOf } from "../../internal/authored-measures/kindsOf";
import { dressModel } from "../../internal/detail-forms/dressModel";
import { declareMagazinePart } from "../../internal/magazine-parts/declareMagazinePart";
import { MAGAZINE_BANDS } from "../../internal/stage-prop-geometry/MAGAZINE_BANDS";
import { MAGAZINE_BUILD } from "../../internal/stage-prop-geometry/MAGAZINE_BUILD";
import { MAGAZINE_COLORS } from "../../internal/stage-prop-geometry/MAGAZINE_COLORS";
import { MAGAZINE_DRESS } from "../../internal/stage-prop-geometry/MAGAZINE_DRESS";
import { MAGAZINE_REFERENCE } from "../../internal/stage-prop-geometry/MAGAZINE_REFERENCE";
import { MAGAZINE_ROUND } from "../../internal/stage-prop-geometry/MAGAZINE_ROUND";
import { MAGAZINE_ROUNDS } from "../../internal/stage-prop-geometry/MAGAZINE_ROUNDS";
import { MAGAZINE_UNITS } from "../../internal/stage-prop-geometry/MAGAZINE_UNITS";
import { AutoMovieArchetypeHandgun } from "./AutoMovieArchetypeHandgun";
import { createMagazineArchetype } from "../../internal/stage-prop-geometry/createMagazineArchetype";
import { drawMagazine } from "../../internal/stage-prop-geometry/drawMagazine";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";

/** Declares a box magazine that comes off its gun. */
export namespace AutoMovieArchetypeMagazine {
  /**
   * A detachable box magazine: a pistol's or a rifle's.
   *
   * It stands on its base plate at the origin, its feed lips up along `+Y` and
   * its front, where the rounds' noses point, toward `+Z`. `feed` is the top,
   * facing up, the end that leads into the gun's magazine well. `rest` is the
   * base plate's underside, facing down: the palm strikes it to seat the
   * magazine, and the magazine is seated when its `rest` coincides with the
   * gun's `magazine` socket, the well's mouth facing down out of the grip
   * (`AutoMovieArchetypeHandgun`), so the body stands up inside the well.
   * `grip` is the body a hand closes round, taken from the `-X` side. A rifle's
   * magazine bends forward to its base. Each is an inert prop: a hollow box with
   * a base plate, lips and a follower, and one dummy round on top where it is
   * full. The box is lower before the lips, so the topmost round leaves straight
   * ahead.
   *
   * The `follower` goes down under the rounds that are pressed in and comes up as they
   * leave. Its spring is not drawn, and a staging moves it. Rounds that a staging loads
   * or feeds are models of their own: the lowest one lies on `column`, each next one its
   * thickness higher. `AutoMovieMotionHandling.feed` of `@automovie/motions` lets the
   * slide or the bolt of a gun take the topmost one to the `chamber`.
   *
   * @param params The kind, whether it is loaded and any dimension the author
   *   fixes.
   * @param seed Draws each dimension left free inside its band. Without a seed
   *   a free dimension is reported.
   * @returns The admitted model or independent authored input findings.
   */
  export function create(
    params: AutoMovieArchetypeMagazine.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeMagazine.Affordance,
    AutoMovieArchetypeMagazine.Dimension
  > {
    const { detail, ...own } = params;
    return dressModel(
      createMagazineArchetype(own, seed),
      detail,
      MAGAZINE_DRESS,
      () => drawMagazine(own),
    );
  }

  /**
   * The kinds:
   *
   * - `pistol`: a pistol's double-stack magazine.
   * - `rifle`: a rifle's 30-round magazine.
   */
  export type Kind = "pistol" | "rifle";

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    pistol: true,
    rifle: true,
  });

  /**
   * What a full magazine's rounds add, kilograms: the G17 Gen5's 945 less 708 g
   * with its 17 rounds, and the PMAG 30's 503 less 146 g.
   */
  export const ROUNDS: Readonly<Record<Kind, number>> = {
    pistol: AutoMovieArchetypeHandgun.AMMUNITION.fullSize,
    rifle: 0.357,
  };

  /** The compiler relations for the full load corresponding to {@link ROUNDS}. */
  export const LOAD_MASSES: typeof MAGAZINE_ROUNDS = MAGAZINE_ROUNDS;

  /**
   * The affordance ids:
   *
   * - `feed`: the top, facing up, which leads into the well.
   * - `grip`: the body, taken from `-X`.
   * - `rest`: the base plate's underside, facing down; coincident with the gun's
   *   `magazine` socket when seated.
   * - `follower`: the follower, a slider that is pressed down, 0 where the model has it,
   *   at most halfway down the box.
   * - `column`: the rear end of the follower's top, facing up with `+Z` along the noses
   *   of the rounds, riding `follower`.
   */
  export type Affordance = "feed" | "grip" | "rest" | "follower" | "column";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `length`: base plate to feed lips, along `Y`.
   * - `width`: across the base plate, along `X`.
   * - `depth`: front to back with the bend, along `Z`.
   * - `mass`: empty, kilograms.
   * - `wall`: the shell's and the lips' thickness.
   * - `basePlate`, `flange`: the base plate's height, and how far it stands out
   *   on either side.
   * - `curve`: how far forward of the top the base lies.
   * - `upperCurve`: how much of `curve` the upper half bends by; a quarter of it
   *   when absent.
   * - `lip`, `lipLength`: how far each lip reaches in from the wall, and along it.
   * - `front`: how much lower the box ends before the lips. A round leaves straight
   *   ahead where it is no less than the round's diameter.
   * - `follower`, `followerDrop`: the follower's thickness, and what lies free
   *   between the lips and the follower or the round on it.
   * - `roundDiameter`, `roundLength`, `noseLength`: of a full magazine, its
   *   topmost round and the part of it that narrows.
   * - `tipDiameter`: across that round's point; a fifth of `roundDiameter` when
   *   absent.
   * - `rounds`: of a full magazine, the mass of all its rounds, kilograms.
   */
  export type Dimension =
    | "length"
    | "width"
    | "depth"
    | "mass"
    | "wall"
    | "basePlate"
    | "flange"
    | "curve"
    | "upperCurve"
    | "lip"
    | "lipLength"
    | "front"
    | "follower"
    | "followerDrop"
    | "roundDiameter"
    | "roundLength"
    | "noseLength"
    | "tipDiameter"
    | "rounds";

  /** What a size no maker publishes is where the author states none, by kind. */
  export const REFERENCE: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, number>>>>
  > = MAGAZINE_REFERENCE;

  /** The same for what a full magazine has more. */
  export const ROUND = {
    pistol: { ...MAGAZINE_ROUND.pistol, rounds: ROUNDS.pistol },
    rifle: { ...MAGAZINE_ROUND.rifle, rounds: ROUNDS.rifle },
  } as const;

  /** Proportions of the topmost round of a full magazine. */
  export interface IBuild {
    /**
     * The rounding of its nose: at `along`, a share of the nose from its foot, the round
     * has `closed` by that share of the way from its own width to the tip's.
     */
    nose: { along: number; closed: number };
  }

  /** The proportions of a magazine whose author states none; the sizes are estimates. */
  export const BUILD: Readonly<IBuild> = MAGAZINE_BUILD;

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = MAGAZINE_UNITS;

  /**
   * The parameters: the kind, whether it is loaded, and any free dimension
   * fixed to a value inside its band.
   */
  export interface IParams
    extends
      Partial<Record<Dimension, number>>,
      AutoMovieArchetypeDetail.IOptions {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Which magazine. */
    kind: Kind;

    /**
     * Whether the outer sizes and the empty mass are the maker's, as when
     * absent, or a `specimen`'s, each of which the author states.
     */
    model?: "published" | "specimen";

    /**
     * Whether it is full, which shows its topmost round and adds the rounds'
     * mass; empty when absent.
     */
    loaded?: boolean;

    /** The model's id, unique in a scene; `magazine` when absent. */
    id?: string;

    /** What differs from {@link BUILD}. */
    build?: Readonly<Partial<IBuild>>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** The band of each dimension a maker publishes, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>>>
  > = MAGAZINE_BANDS;

  /** What has a colour of its own. */
  export type Colored = "shell" | "follower" | "round";

  /** The authored colours of a magazine whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = MAGAZINE_COLORS;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** The kind and what differs from its published magazine and from {@link REFERENCE}. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass" | "rounds">, PartMeasure>>> {
    /** Which magazine; a pistol's when absent. */
    readonly kind?: Kind;

    /** Whether it is full, which shows its topmost round and adds the rounds' mass. */
    readonly loaded?: boolean;

    /**
     * The empty magazine's mass, kilograms. Absent, the published one has its own mass and any
     * other one weighs by its matter.
     */
    readonly kg?: number;

    /** The mass of all the rounds of a full one, kilograms; that of {@link ROUNDS} when absent. */
    readonly rounds?: number;

    /** What differs from {@link BUILD}. */
    readonly build?: Readonly<Partial<IBuild>>;
  }

  /**
   * Declare a box magazine on its base plate at the origin, its front toward `+Z`.
   *
   * It carries every place of {@link Affordance}. The move `follower` goes down under the rounds
   * that are pressed in, with the topmost round of a full magazine.
   *
   * @param params What differs from the published magazine.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareMagazinePart(params);
  }
}
