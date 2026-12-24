import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelYieldSqueeze,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { KENDO_ARMOUR_REFERENCE } from "../../../internal/sport-implements/KENDO_ARMOUR_REFERENCE";
import { KENDO_ARMOUR_UNITS } from "../../../internal/sport-implements/KENDO_ARMOUR_UNITS";
import { createKendoArmourArchetype } from "../../../internal/sport-implements/createKendoArmourArchetype";
import { KENDO_ARMOUR_FIK_SOURCE } from "../../../internal/wearable-geometry/KENDO_ARMOUR_FIK_SOURCE";

/** One piece of kendo armour or bogu: helmet, breastplate, glove or waist guard. */
export namespace AutoMovieArchetypeKendoArmour {
  /**
   * A piece of kendo armour (bogu), worn on one body region: the helmet
   * (`men`), the trunk protector (`do`), the padded gauntlet (`kote`) or the
   * waist flaps (`tare`).
   *
   * Each piece stands as worn by a body standing at the origin facing `+Z`,
   * `+Y` up and the wearer's left toward `+X`. `wear` is the socket the body
   * region goes into, `+Y` toward it: the men's padded inside top rests on the
   * head's crown, the do's inside centre on the solar plexus, the kote's inside
   * back on the back of the hand with the fingers along `+Y`, and the tare's
   * belt on the lower abdomen. The struck regions the rules name are surfaces
   * facing out of the piece: the men's top (`men`) and its throat flap
   * (`tsuki`), the do's right and left sides (`migiDo`, `hidariDo`) and the
   * kote's wrist cuff (`kote`). The tare is protection and names none.
   *
   * The pieces follow their wearer by joints: the men's shoulder flaps and
   * throat flap, the kote's wrist, and the tare's belt sides and flaps.
   *
   * @param params The kind and any dimension the author fixes.
   * @param seed Supply a seed for any unfixed choices or measurements.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeKendoArmour.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeKendoArmour.Affordance,
    AutoMovieArchetypeKendoArmour.Dimension
  > {
    return createKendoArmourArchetype(params, seed);
  }

  /**
   * The pieces of the armour (bogu):
   *
   * - `men`: the helmet with its grille, shoulder flaps and throat flap.
   * - `do`: the breastplate with its padded chest.
   * - `kote`: a padded glove.
   * - `tare`: the waist protector.
   */
  export type Kind = "men" | "do" | "kote" | "tare";

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    men: true,
    do: true,
    kote: true,
    tare: true,
  });

  /** What a piece's parts are made of: quilted cotton, metal bars, the plate. */
  export type Material = "pad" | "grille" | "plate";

  /**
   * The affordance ids:
   *
   * - `wear`: the socket the body region goes into, `+Y` toward it.
   * - `men`: the men's top, the struck head region, facing up.
   * - `tsuki`: the men's throat flap, the thrust region, facing forward.
   * - `migiDo`, `hidariDo`: the do's right and left sides, facing out and
   *   forward.
   * - `kote`: the kote's wrist cuff on the back of the hand's side.
   * - `liftLeft`, `liftRight`: the hinges of the men's shoulder flaps, which
   *   lift outward.
   * - `throat`: the hinge of the throat flap, which gives way backward.
   * - `wrist`: the kote's hinge, which bends the mitten toward the palm.
   * - `wrapLeft`, `wrapRight`: the hinges of the tare's belt sides, which wrap
   *   back round the hips.
   * - `hangLeft`, `hangMiddle`, `hangRight`: the hinges of the front flaps, which
   *   swing forward.
   * - `hangRearLeft`, `hangRearRight`: the rear flaps' hinges, which follow the
   *   front ones.
   *
   * The struck regions are the rules' datotsu-bui (FIK, Article 14).
   */
  export type Affordance =
    | "wear"
    | "men"
    | "tsuki"
    | "migiDo"
    | "hidariDo"
    | "kote"
    | "liftLeft"
    | "liftRight"
    | "throat"
    | "wrist"
    | "wrapLeft"
    | "wrapRight"
    | "hangLeft"
    | "hangMiddle"
    | "hangRight"
    | "hangRearLeft"
    | "hangRearRight";

  /** The struck regions a valid strike or thrust lands on, in the rules' order. */
  export const STRUCK: readonly Affordance[] = [
    "men",
    "kote",
    "migiDo",
    "hidariDo",
    "tsuki",
  ];

  /**
   * The free dimensions, metres unless stated:
   *
   * - `width`: the men's shell across, the do across, the kote's mitten across,
   *   the tare's belt laid flat.
   * - `height`: the men from the throat flap's foot to its top, the do's and a
   *   front flap's height, the kote from cuff to fingertip.
   * - `depth`: the men front to back, the do's front before the solar plexus, the
   *   tare's belt off the abdomen, the kote's mitten thickness.
   * - `padThickness`: the padding, and the do's plate.
   * - `crownHeight`: the men's shell from the brow up.
   * - `grilleHeight`, `grilleBulge`: the grille from the brow to its lowest bar,
   *   and how far it stands before the shell.
   * - `barDiameter`: a bar of the grille.
   * - `throatWidth`, `throatSwing`: the throat flap, and how far it gives way,
   *   degrees.
   * - `shoulderLength`, `shoulderDepth`: a shoulder flap down and front to back.
   * - `shoulderSpread`, `shoulderSwing`: a shoulder flap's lean outward at rest
   *   and its further lift, degrees.
   * - `plateHeight`: the do's plate, below its chest.
   * - `wrap`: how far the do's sides reach back from its front.
   * - `chestArc`: the part of the plate's half round that the chest covers,
   *   degrees.
   * - `cuffLength`, `cuffDiameter`: the kote's cuff.
   * - `wristBend`: how far the kote bends toward the palm, degrees.
   * - `wearReach`: the middle of the hand's back beyond the kote's wrist.
   * - `strikeReach`: the struck place on the cuff before the wrist.
   * - `thumbDiameter`, `thumbLength`: the kote's thumb.
   * - `thumbGap`: the opening of the mitten's wall round the thumb, degrees.
   * - `thumbSpread`: the thumb from the fingers' way, degrees.
   * - `beltHeight`: the tare's belt.
   * - `beltTurn`, `beltBend`: a belt side's turn back at rest and its further
   *   wrap, degrees.
   * - `flapWidth`, `flapSwing`: a front flap, and how far it swings, degrees.
   * - `rearFlapWidth`, `rearFlapHeight`: a rear flap.
   * - `mass`: kilograms.
   */
  export type Dimension =
    | "width"
    | "height"
    | "depth"
    | "padThickness"
    | "crownHeight"
    | "grilleHeight"
    | "grilleBulge"
    | "barDiameter"
    | "throatWidth"
    | "throatSwing"
    | "shoulderLength"
    | "shoulderDepth"
    | "shoulderSpread"
    | "shoulderSwing"
    | "plateHeight"
    | "wrap"
    | "chestArc"
    | "cuffLength"
    | "cuffDiameter"
    | "wristBend"
    | "wearReach"
    | "strikeReach"
    | "thumbDiameter"
    | "thumbLength"
    | "thumbGap"
    | "thumbSpread"
    | "beltHeight"
    | "beltTurn"
    | "beltBend"
    | "flapWidth"
    | "flapSwing"
    | "rearFlapWidth"
    | "rearFlapHeight"
    | "mass";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    KENDO_ARMOUR_UNITS;

  /** What a size is that neither its author nor a share of the piece gives. */
  export const REFERENCE: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, number>>>>
  > = KENDO_ARMOUR_REFERENCE;

  /**
   * The parameters: the kind, its outer sizes, its padding and mass, and any
   * lesser size its author measured. A size of another kind is reported.
   */
  export interface IParams extends Partial<Record<Dimension, number>> {
    location?: IAutoMovieCompilerLocation;
    width: number;
    height: number;
    depth: number;
    mass: number;
    padThickness: number;
    /** Which piece. */
    kind: Kind;
    /**
     * The men's level bars; 14 when absent.
     *
     * @type uint32
     * @minimum 1
     */
    bars?: number;
    /** The hand a kote is made for; `right` when absent. */
    hand?: "left" | "right";
    /** How heavy each material is beside the others; the references when absent. */
    densities?: Readonly<Partial<Record<Material, number>>>;
    /** How the padding gives way to a strike; rigid when absent. */
    padding?: Omit<IAutoMovieModelYieldSqueeze, "type">;

    /** The model's id, unique in a scene; `kendo <kind>` names it when absent. */
    id?: string;
  }

  /** The rule source of the struck regions. */
  export const SOURCE: string = KENDO_ARMOUR_FIK_SOURCE;
}
