import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { BIRD_BANDS } from "../../../internal/bird-geometry/BIRD_BANDS";
import { BIRD_BUILD } from "../../../internal/bird-geometry/BIRD_BUILD";
import { BIRD_COLORS } from "../../../internal/bird-geometry/BIRD_COLORS";
import { BIRD_UNITS } from "../../../internal/bird-geometry/BIRD_UNITS";
import { createBird } from "../../../internal/bird-geometry/createBird";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";
import type { PartMeasure } from "../../../internal/animal-parts/PartMeasure";
import { declareBirdPart } from "../../../internal/animal-parts/declareBirdPart";

/** Constructs a pigeon for the bird flight and walk laws. */
export namespace AutoMovieArchetypeBird {
  /**
   * A rock pigeon (Columba livia) standing, wings spread level. The floor is
   * at `Y = 0` midway between the feet, the bill faces `+Z` and the wings
   * spread along `X`.
   *
   * The wings and the legs are articulated; the bones' lengths are the mean
   * adult male rock pigeon's of Johnston (1990, Wilson Bulletin 102:213-225),
   * scaled by the drawn length against the build's `boneLength`; the wing's mean
   * chord is the span over the pigeon's aspect ratio 6.5 (Pennycuick 1990,
   * DOI 10.1242/jeb.150.1.171). A leg turns as far as guineafowl's joints do;
   * the hocks bend and twist, the toes only bend.
   *
   * @param params Source location, optional model id, build and dimensions, the
   *   pigeon's or a specimen's.
   * @param seed Draws unfixed banded dimensions.
   * @returns The standing, articulated pigeon model declaration.
   */
  export function create(
    params: AutoMovieArchetypeBird.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeBird.Affordance,
    AutoMovieArchetypeBird.Dimension
  > {
    return createBird(params, seed);
  }

  /**
   * The affordance ids: wing hinges (`leftShoulder`, `rightShoulder`,
   * `leftWrist`, `rightWrist`) and leg ball joints (`leftKnee`, `rightKnee`,
   * `leftHock`, `rightHock`, `leftFoot`, `rightFoot`).
   */
  export type Affordance =
    | "leftShoulder"
    | "rightShoulder"
    | "leftWrist"
    | "rightWrist"
    | Leg;

  /** The knee, hock and base of the toes of each leg. */
  export type Leg = `${"left" | "right"}${"Knee" | "Hock" | "Foot"}`;

  /**
   * Bill tip to tail tip (`length`) and wingtip to wingtip spread level
   * (`span`), metres, and `mass`, kilograms.
   */
  export type Dimension = "length" | "span" | "mass";

  /** Source location, optional model id and fixed dimensions. */
  export interface IParams
    extends
      Partial<Record<Dimension, number>>,
      AutoMovieArchetypeDetail.IOptions {
    /** Where the production declares this model. */
    location?: IAutoMovieCompilerLocation;

    /** The scene model id, which defaults to bird. */
    id?: string;

    /**
     * Whether the dimensions are the rock pigeon's published ones or a
     * specimen's, all stated by the author; published when absent.
     */
    sizes?: "published" | "specimen";

    /** What the bird is made to, over {@link BUILD}. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * What has a color of its own:
   *
   * - `plumage`: the trunk, the tail and the arm wings.
   * - `hood`: the head and the neck.
   * - `primaries`: the hand wings.
   * - `bill`: the bill.
   * - `legs`: the legs and the toes.
   */
  export type Colored =
    | "plumage"
    | "hood"
    | "primaries"
    | "bill"
    | "legs";

  /** What a bird is made to, beside its dimensions. */
  export interface IBuild {
    /** Its humerus on a bird `boneLength` long, metres. */
    humerus: number;

    /** Its ulna on that bird, metres. */
    ulna: number;

    /** Its tibiotarsus on that bird, metres. */
    tibiotarsus: number;

    /** Its tarsometatarsus on that bird, metres. */
    tarsometatarsus: number;

    /** Its middle toe on that bird, metres. */
    middleToe: number;

    /** The length of the bird these bones belong to, metres; another keeps their shares. */
    boneLength: number;

    /** The standing tarsus off the vertical, forward, degrees. */
    tarsusSlope: number;

    /** The standing tibia off the vertical, backward, degrees. */
    tibiaSlope: number;

    /** The whole flexing travel of the leg at the body, half each way from rest, degrees. */
    kneeFlexion: number;

    /** Its whole travel sideways, half each way, degrees. */
    kneeAbduction: number;

    /** Its whole turn about the tibia, half each way, degrees. */
    kneeTwist: number;

    /** The whole flexing travel of the hock from the straight leg, degrees. */
    hockFlexion: number;

    /** The hock's whole turn about the tarsus, half each way, degrees. */
    hockTwist: number;

    /** The turn of the toes on the tarsus each way from rest, degrees. */
    toeTurn: number;

    /** The span squared over the wing area. */
    aspectRatio: IAutoMovieModelDeclaration.IExpression<never>;

    /** The trunk's radius, a share of the length as every measure down to `legRadius`. */
    trunkRadius: number;

    /** From the trunk's middle to each of its round ends. */
    trunkReach: number;

    /** The head's middle above the breast's top. */
    neckRise: number;

    /** The head's middle ahead of the breast's. */
    neckReach: number;

    /** The neck's radius. */
    neckRadius: number;

    /** The head's radius. */
    headRadius: number;

    /** The bill ahead of the head. */
    bill: number;

    /** The bill's radius. */
    billRadius: number;

    /** The tail's width. */
    tailWidth: number;

    /** The thickness of a wing and the tail. */
    wingThickness: number;

    /** The shoulder ahead of the trunk's middle. */
    shoulderAhead: number;

    /** A leg's radius. */
    legRadius: number;

    /** The shoulder from the trunk's axis, a share of the trunk's radius. */
    shoulderInset: number;

    /** The leg from the trunk's middle, a share of the trunk's radius. */
    legInset: number;

    /** The shoulder above the trunk's axis, a share of the trunk's radius. */
    shoulderRise: number;

    /** The neck's root above the breast's middle, a share of the trunk's radius. */
    neckRoot: number;

    /** The tail's root behind the rump's middle, a share of the trunk's radius. */
    tailRoot: number;

    /** The bill's root ahead of the head's middle, a share of the head's radius. */
    billRoot: number;

    /** The part of the tibiotarsus inside the belly, a share of that bone. */
    tibiaHidden: number;

    /** The chord at the wrist over the wing's mean chord. */
    armChord: number;

    /** The chord at the tip over the mean chord. */
    tipChord: number;

    /** The share of the arm chord ahead of the hinges. */
    leadShare: number;

    /** The shoulder's turn each way from level, degrees. */
    stroke: number;

    /** The wrist's turn back from the spread wing, degrees. */
    tuck: number;
  }

  /** The rock pigeon's build, with the measured values' sources. */
  export const BUILD: Readonly<IBuild> = BIRD_BUILD;

  /** The authored colors of the pigeon whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = BIRD_COLORS;

  /** Units of the dimensions. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    BIRD_UNITS;

  /** The rock pigeon's bands, each with its source. */
  export const BANDS: Readonly<Record<Dimension, IAutoMovieModelBand>> =
    BIRD_BANDS;

  /** Parameters for the pure declarative bird part template. */
  export interface IPartParams {
    readonly length?: PartMeasure;
    readonly span?: PartMeasure;
    readonly massKg?: PartMeasure;
    readonly stroke?: PartMeasure;
    readonly tuck?: PartMeasure;
    readonly material?: string;
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
  }

  /** Declare a pure composable bird part assembly with articulated wings and legs. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareBirdPart(params);
  }
}
