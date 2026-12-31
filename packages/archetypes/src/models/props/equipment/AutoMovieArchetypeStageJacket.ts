import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelYieldSheet,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { dressModel } from "../../../internal/detail-forms/dressModel";
import { FITTING_DETAILS } from "../../../internal/prop-detail/FITTING_DETAILS";
import { STAGE_JACKET_COLORS } from "../../../internal/stage-prop-geometry/STAGE_JACKET_COLORS";
import { STAGE_JACKET_REFERENCE } from "../../../internal/stage-prop-geometry/STAGE_JACKET_REFERENCE";
import { createStageJacketArchetype } from "../../../internal/stage-prop-geometry/createStageJacketArchetype";
import { declareStageJacketPart } from "../../../internal/stage-prop-geometry/declareStageJacketPart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares an open-front short-sleeve jacket of panels for staging, stiff or with limp fronts and sleeves. */
export namespace AutoMovieArchetypeStageJacket {
  /**
   * An open-front short-sleeve stage jacket with two hollow sleeve passages.
   *
   * The model's origin is at the middle of the upper back. Positive Y points up
   * and positive Z faces forward. Each sleeve's opening faces up in model space
   * and fits around the wearer's upper arm. One visible zipper pull travels
   * along the placket from its lower stop toward the neck.
   *
   * @param params Measured dimensions in metres and complete mass in kilograms.
   * @param seed Optional draw identity.
   * @returns A staging model with sleeve and zipper contacts. Without `sheet` it is stiff.
   */
  export function create(
    params: AutoMovieArchetypeStageJacket.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeStageJacket.Affordance,
    AutoMovieArchetypeStageJacket.Dimension
  > {
    const { detail, ...physical } = params;
    return dressModel(
      createStageJacketArchetype(physical, seed),
      detail,
      FITTING_DETAILS.stageJacket,
    );
  }

  /**
   * The affordance ids. The jacket's origin is the middle of the upper back,
   * `+Y` up and `+Z` forward:
   *
   * - `leftSleeveMouth`, `rightSleeveMouth`: each sleeve's top opening at the
   *   shoulder line on `+X` and `-X`, an aperture `sleeveWidth` square whose
   *   `+Y` points back along `-Z`, and its +Z points down the sleeve.
   * - `leftSleeveExit`, `rightSleeveExit`: where the arm leaves each sleeve, at
   *   the sleeve's bottom `sleeveLength` below, an unrotated socket.
   * - `grip`: the front collar edge, a handle `collarLength` long that a hand
   *   holds in a power grip round its `collarDiameter`, its `+Y` out along `+Z`; any turn about it is the same
   *   grasp.
   * - `backCollar`: the same handle on the back panel's collar edge, its `+Y` out
   *   along `-Z`, which a dresser standing behind the wearer takes.
   * - `wear`: the origin, an unrotated socket that seats on the wearer's upper
   *   back.
   * - `zip`: the zipper pull on the front placket, a slider whose travel moves it
   *   up toward the neck by up to `zipTravel`.
   * - `leftLapel`, `rightLapel`: the inner edge of each front panel a quarter of
   *   the way down it, pinched.
   * - `frontLeftEdge`, `frontRightEdge`: the same edge three quarters of the way
   *   down.
   * - `leftPocket`, `rightPocket`: the mouth cut into each front panel,
   *   `pocketWidth` wide and `pocketMouth` high. Behind it a bag `pocketRoom`
   *   thick hangs `pocketDepth` down from the mouth's upper edge.
   * - `leftShoulderSeam`, `rightShoulderSeam`: the top edge of the back panel
   *   `shoulderSeam` from its middle, on `+X` and `-X`, pinched
   *   from behind with `+Y` out along `-Z`, so two hands hold the jacket up for
   *   its wearer.
   * - `frontLeftSeam`, `frontRightSeam`: the top edge of each front panel, along
   *   which it is sewn to the shoulder.
   *
   * The lapels, the front edges and the pockets follow a limp front.
   */
  export type Affordance =
    | "leftSleeveMouth"
    | "leftSleeveExit"
    | "rightSleeveMouth"
    | "rightSleeveExit"
    | "grip"
    | "backCollar"
    | "wear"
    | "zip"
    | "leftLapel"
    | "rightLapel"
    | "frontLeftEdge"
    | "frontRightEdge"
    | "leftPocket"
    | "rightPocket"
    | "leftShoulderSeam"
    | "rightShoulderSeam"
    | "frontLeftSeam"
    | "frontRightSeam";

  /** Torso, sleeves and zipper travel in metres, complete mass in kilograms. */
  export type Measure =
    | "mass"
    | "width"
    | "depth"
    | "length"
    | "sleeveWidth"
    | "sleeveLength"
    | "zipTravel";

  /**
   * The measures every jacket needs, and sizes in metres that have a value of
   * their own until the author states them:
   *
   * - `wall`: every panel's thickness.
   * - `backRoom`: how much farther out the back hangs than the fronts.
   * - `frontWidth`: each front panel; 0.42 of `width` when absent.
   * - `collarHeight`: the band across the opening.
   * - `collarDiameter`, `collarLength`: the round holds at the collar.
   * - `zipStop`: the track beyond each end of the pull's travel.
   * - `pullWidth`, `pullHeight`: the zipper's pull.
   * - `pocketAcross`, `pocketDrop`: the mouth's middle from its front's middle,
   *   toward the side seam and down; 0.15 of the front's width and a quarter of
   *   the panel's height when absent.
   * - `pocketWidth`, `pocketMouth`: the mouth; half the front wide when absent.
   * - `pocketDepth`, `pocketRoom`, `lining`: the bag's height, its room for the
   *   hand and its cloth; a quarter of the panel high when absent.
   * - `shoulderSeam`: where each shoulder is pinched, from the back's middle; 0.4
   *   of `width` when absent.
   */
  export type Dimension =
    | Measure
    | "wall"
    | "backRoom"
    | "frontWidth"
    | "collarHeight"
    | "collarDiameter"
    | "collarLength"
    | "zipStop"
    | "pullWidth"
    | "pullHeight"
    | "pocketAcross"
    | "pocketDrop"
    | "pocketWidth"
    | "pocketMouth"
    | "pocketDepth"
    | "pocketRoom"
    | "lining"
    | "shoulderSeam";

  /**
   * One complete layout for display and for callers without a measured stage
   * jacket. Its sizes are estimates that an author can state over.
   */
  export const REFERENCE: Readonly<Partial<Record<Dimension, number>>> = {
    ...STAGE_JACKET_REFERENCE,
    width: 0.39,
    depth: 0.3,
    length: 0.48,
    sleeveWidth: 0.19,
    sleeveLength: 0.04,
    zipTravel: 0.15,
    mass: 0.46,
  };

  /** Input constraints and optional scene identity. */
  export interface IParams
    extends
      Record<Measure, number>,
      Partial<Record<Exclude<Dimension, Measure>, number>>,
      AutoMovieArchetypeDetail.IOptions {
    location?: IAutoMovieCompilerLocation;
    /** The garment's stable scene identity. */
    id?: string;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** What was measured of the cloth panels, sleeves and pocket linings. Without it the cloth stays stiff. */
    sheet?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;
  }

  /** What has a colour of its own. */
  export type Colored = "cloth" | "seam" | "zipper" | "pull" | "collar";

  /** The authored colours of a stage jacket whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = STAGE_JACKET_COLORS;

  /** A size of a part in metres, or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What a short-sleeve stage jacket is made of as a part. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly sheet?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;
    readonly kg?: number;
  }

  /** Declare an open-front short-sleeve stage jacket with `zip` slider, sleeves and pockets. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareStageJacketPart(params);
  }
}
