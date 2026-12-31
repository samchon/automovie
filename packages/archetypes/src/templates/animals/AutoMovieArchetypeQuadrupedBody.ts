import type { IAutoMovieModelDeclaration, IAutoMoviePart, IAutoMoviePartAssembly, IAutoMoviePartLeaf, IAutoMoviePartUse } from "@automovie/interface";

import { MODEL_MIRROR } from "../../internal/templates/fauna/entity-rigs/MODEL_MIRROR";
import type { IQuadrupedJointAngles } from "../../internal/templates/fauna/quadruped-anatomy/IQuadrupedJointAngles";
import type { IQuadrupedJointRanges } from "../../internal/templates/fauna/quadruped-anatomy/IQuadrupedJointRanges";
import type { IQuadrupedProportionsBodyMass } from "../../internal/templates/fauna/quadruped-anatomy/IQuadrupedProportionsBodyMass";
import type { IQuadrupedProportionsChain } from "../../internal/templates/fauna/quadruped-anatomy/IQuadrupedProportionsChain";
import type { IQuadrupedProportionsColors } from "../../internal/templates/fauna/quadruped-anatomy/IQuadrupedProportionsColors";
import type { IQuadrupedProportionsCroup } from "../../internal/templates/fauna/quadruped-anatomy/IQuadrupedProportionsCroup";
import type { IQuadrupedProportionsHead } from "../../internal/templates/fauna/quadruped-anatomy/IQuadrupedProportionsHead";
import type { IQuadrupedProportionsLengths } from "../../internal/templates/fauna/quadruped-anatomy/IQuadrupedProportionsLengths";
import type { IQuadrupedProportionsNeck } from "../../internal/templates/fauna/quadruped-anatomy/IQuadrupedProportionsNeck";
import type { IQuadrupedProportionsRay } from "../../internal/templates/fauna/quadruped-anatomy/IQuadrupedProportionsRay";
import type { IQuadrupedProportionsSection } from "../../internal/templates/fauna/quadruped-anatomy/IQuadrupedProportionsSection";
import type { IQuadrupedProportionsStance } from "../../internal/templates/fauna/quadruped-anatomy/IQuadrupedProportionsStance";
import type { IQuadrupedProportionsTail } from "../../internal/templates/fauna/quadruped-anatomy/IQuadrupedProportionsTail";
import type { QuadrupedProportion } from "../../internal/templates/fauna/quadruped-anatomy/QuadrupedProportion";
import type { QuadrupedScapulaBone } from "../../internal/templates/fauna/quadruped-anatomy/QuadrupedScapulaBone";
import type { AutoMovieArchetypeMatter } from "../../primitives/physics/AutoMovieArchetypeMatter";
import type { PartMeasure } from "../../internal/templates/fauna/animal-parts/PartMeasure";
import { declareAnyQuadrupedPart } from "../../internal/templates/fauna/animal-parts/declareAnyQuadrupedPart";
import { QUADRUPED_TAIL } from "../../internal/templates/fauna/quadruped-anatomy/QUADRUPED_TAIL";
import type { AutoMovieArchetypeEquid } from "../../internal/templates/fauna/support/AutoMovieArchetypeEquid";

/**
 * A four-legged animal's body as one bar per bone: the bone vocabulary every
 * quadruped shares and the proportions that tell one species from another.
 *
 * The animal stands square on level ground, facing `+Z`, with the middle of its
 * trunk over the origin. Its bones are a trunk, the hindquarters behind it, a
 * neck, a head, a tail of three caudal bars, and four bones down each limb;
 * each is a bar from joint to joint, so the animal is posed by moving joints.
 * The trunk and the hindquarters are the barrel, an oval capsule whose
 * section's perimeter is the heart girth. A species differs from another only
 * by its `IBody`: bone lengths and standing angles as fractions of the height
 * at the withers and degrees, mass shares as fractions, and the few shapes
 * of the head, neck and tail.
 *
 * Beside its feet, `haunches` and `muzzle` it states where it rests when it lies
 * or kneels: `sternum`, and for each side `Flank`, `Carpus`, `Stifle` and `Hock`
 * after `left` or `right`.
 */
export namespace AutoMovieArchetypeQuadrupedBody {
  /** The four limbs. */
  export type Limb = "leftFore" | "rightFore" | "leftHind" | "rightHind";

  /** Every limb, in a fixed order. */
  export const LIMBS: readonly Limb[] = [
    "leftFore",
    "rightFore",
    "leftHind",
    "rightHind",
  ];

  /**
   * The bones, each also the id of the part that draws it: the trunk (with the
   * shoulder blades and the pelvis's front), the hindquarters (the pelvis
   * behind the hip joints and the buttock's muscles, out to the point of
   * buttock), the neck, the head, the head's optional jaw, lip and ears
   * (`FACE`) and the tail's three caudal bars (`TAIL`); down a fore limb the
   * humerus, the radius, the cannon and the pastern (with the hoof or the paw);
   * down a hind limb the femur, the tibia, the cannon and the pastern. The cannon is
   * the metacarpus or metatarsus and the pastern the digit, under the names a
   * horse's carry. Every limb bone hangs from the one above it; a fore limb's
   * uppermost hangs from its shoulder blade, which hangs from the trunk, and a
   * hind limb's from the hindquarters.
   */
  export type Bone =
    | "trunk"
    | "hindquarters"
    | "neck"
    | "head"
    | "tail"
    | "tailMiddle"
    | "tailTip"
    | FaceBone
    | QuadrupedScapulaBone
    | LimbBone;

  /**
   * A bar of the head that only some species lay, hung from the head: the
   * lower jaw, the upper lip and the ears.
   */
  export type FaceBone = "jaw" | "lip" | "leftEar" | "rightEar";

  /** A bone down a limb, from the humerus or the femur to the pastern. */
  export type LimbBone =
    | `${"leftFore" | "rightFore"}${"Humerus" | "Radius" | "Cannon" | "Pastern"}`
    | `${"leftHind" | "rightHind"}${"Femur" | "Tibia" | "Cannon" | "Pastern"}`;

  /**
   * The tail's caudal bars from the dock out, each a third of the tail and
   * hanging from the one before; the first hangs from the hindquarters. They
   * are also the ids of the parts that draw them.
   */
  export const TAIL: readonly ["tail", "tailMiddle", "tailTip"] = QUADRUPED_TAIL;

  /**
   * The head's optional bars, each a bone hung from the head where the species
   * lays its part, and the id of that part.
   */
  export const FACE: readonly FaceBone[] = [
    "jaw",
    "lip",
    "leftEar",
    "rightEar",
  ];

  /**
   * Each limb's four bones from the top down, which are also the ids of the
   * parts that draw them.
   */
  export const BONES: Readonly<
    Record<Limb, readonly [LimbBone, LimbBone, LimbBone, LimbBone]>
  > = {
    leftFore: [
      "leftForeHumerus",
      "leftForeRadius",
      "leftForeCannon",
      "leftForePastern",
    ],
    rightFore: [
      "rightForeHumerus",
      "rightForeRadius",
      "rightForeCannon",
      "rightForePastern",
    ],
    leftHind: [
      "leftHindFemur",
      "leftHindTibia",
      "leftHindCannon",
      "leftHindPastern",
    ],
    rightHind: [
      "rightHindFemur",
      "rightHindTibia",
      "rightHindCannon",
      "rightHindPastern",
    ],
  };

  /**
   * The dimensions every quadruped draws, metres unless stated:
   *
   * - `withersHeight`: the withers above the ground, which scales every bone.
   * - `mass`: body mass, kilograms.
   * - `girth`: the heart girth's circumference, which sizes the barrel.
   * - `collarWidth`: the collar's width along the neck, at most the neck's length.
   *   Only an animal with a collar or a lead has it.
   *
   * How fast an animal steps is no measure of its body: a gait takes it as its
   * own `body.tempo`.
   */
  export type Dimension = "withersHeight" | "mass" | "girth" | "collarWidth";

  /**
   * Id of the map that changes the left and the right of the animal's rig. Each
   * limb's id in `LIMBS` is also that of the end that stands on its sole.
   */
  export const MIRROR: typeof MODEL_MIRROR = MODEL_MIRROR;

  /** Radii of each limb segment's bar, relative to withers height. */
  export interface IBoneRadii {
    /** Radius of the upper limb bar (humerus or femur), / withers height. */
    readonly upperLimb: QuadrupedProportion;

    /** Radius of the lower limb bar (radius or tibia), / withers height. */
    readonly lowerLimb: QuadrupedProportion;

    /** Radius of the cannon bar, / withers height. */
    readonly cannon: QuadrupedProportion;

    /** Radius of the pastern bar, / withers height. */
    readonly pastern: QuadrupedProportion;
  }

  /** A species' body: the proportions the rig and the bars are built from. */
  export interface IBody {
    /**
     * Bone lengths as fractions of withers height, from the top of each limb
     * down, and the torso's axial control span.
     */
    lengths: Readonly<IQuadrupedProportionsLengths>;

    /**
     * Directions of each limb's bones at rest, from the top down, degrees from
     * down toward the front.
     */
    stance: Readonly<IQuadrupedProportionsStance>;

    /**
     * A limb stated as a source rig's four bars instead of by `lengths` and
     * `stance`. The compiler scales its bars by one factor until the sole meets
     * the floor with the top joint at its height.
     */
    chains?: Readonly<Record<"fore" | "hind", Readonly<IQuadrupedProportionsChain>>>;

    /** The back's height as a fraction of the height at the withers. */
    back: IAutoMovieModelDeclaration.IExpression<never>;

    /**
     * The point of buttock behind the point of shoulder, as a fraction of the
     * height at the withers.
     */
    buttock: IAutoMovieModelDeclaration.IExpression<never>;

    /**
     * The hindquarters' rounded end on a croup shorter than the barrel is deep.
     * Absent, that end is as deep as the barrel and reaches the point of buttock
     * at the hip joints' height.
     */
    croup?: Readonly<IQuadrupedProportionsCroup>;

    /**
     * Optional fractions of the complete model mass, including equipment.
     * Without shares, the compiler allocates the mass left after explicit
     * component weights in proportion to volume.
     */
    mass?: Readonly<IQuadrupedProportionsBodyMass>;

    /**
     * The withers' ball's radius as a fraction of the height at the withers;
     * its top stands at the withers height, just behind the neck's root.
     */
    withers: IAutoMovieModelDeclaration.IExpression<never>;

    /**
     * The neck's root below the back and the neck bar's radius, fractions of
     * the height at the withers.
     */
    neck: Readonly<IQuadrupedProportionsNeck>;

    /**
     * The head, fractions of the height at the withers: the poll above the back
     * and ahead of the shoulder joints, the nose below and ahead of the poll,
     * the head bar's radius, and the mouth's corners above and behind the
     * nose.
     */
    head: Readonly<IQuadrupedProportionsHead>;

    /**
     * The tail, fractions of the height at the withers: its bar's radius, its
     * tip from its root, and its root from the hip joints. A root stated as one
     * number is instead up and back from the hindquarters' rounded end's
     * centre, a fraction of the barrel's half-depth.
     */
    tail: Readonly<IQuadrupedProportionsTail>;

    /**
     * Each limb bone's radius, from the top down, as a fraction of the height
     * at the withers.
     */
    bones: Readonly<IBoneRadii>;

    /**
     * The shoulder blades, which carry the fore limbs. Absent, they are those of
     * `SCAPULA`, measured on the horse.
     */
    scapula?: Readonly<IScapula>;

    /**
     * The share of the hindquarters' run behind the hip joints over which the
     * torso's coat passes from them to the trunk; 0.4 when absent. It shapes the
     * drawn coat alone.
     */
    croupBlend?: number;

    /** The barrel's width against its depth at the heart girth. */
    section: Readonly<IQuadrupedProportionsSection>;

    /** Where the limbs' sagittal planes stand from the median plane. */
    track: ITrack;

    /** The coat's color, and the tail's. */
    colors: Readonly<IQuadrupedProportionsColors>;

    /**
     * Known foot contact material; absent means unknown friction, never an
     * assumed hoof or rubber paw.
     */
    foot?: AutoMovieArchetypeMatter.Material;
  }

  /** A shoulder blade as one bar that turns against the trunk. */
  export interface IScapula {
    /** The blade's length, a fraction of the height at the withers. */
    length: number;

    /** Its lean at rest, degrees from up toward the back. */
    slope: number;

    /**
     * The point it turns about, down from its upper end, a fraction of its
     * length.
     */
    centre: IAutoMovieModelDeclaration.IExpression<never>;
  }

  /**
   * The blades of a body that states none. The length is a horse's, measured by
   * Matsuura (2008). The lean is an estimate. A blade turns about its upper
   * part (Back et al. 1995); the third is this package's reading of that.
   */
  export const SCAPULA: Readonly<IScapula> = {
    length: 0.311,
    slope: 45,
    centre: { operator: "/", left: 1, right: 3 },
  };

  /** A body whose neck is stated by its own length and pitch. */
  export interface IPitchedBody extends Omit<IBody, "head"> {
    /** The head, whose poll lies at the end of the neck's length and pitch. */
    head: IPitchedHead;
  }

  /** A head at the end of a neck of a stated length and pitch. */
  export interface IPitchedHead extends Omit<IBody["head"], "poll"> {
    /** The neck's length and pitch from its root. */
    poll: Readonly<IQuadrupedProportionsRay>;
  }

  /**
   * The ranges of the joints an author replaces, by the bone each joint moves. A
   * joint and an axis left out keep the species' own range.
   */
  export type IRanges = Readonly<
    Partial<
      Record<Exclude<Bone, "trunk">, Readonly<Partial<IQuadrupedJointRanges>>>
    >
  >;

  /**
   * What an author changes on a species' stock body, to make another breed, age
   * or individual of it.
   *
   * Every field left out keeps the species' own value. A measured weight belongs
   * to its own cohort, so a body of another size or shape also needs the
   * animal's own `mass`.
   */
  export interface IBuild {
    /**
     * Height at the withers, metres. It scales the whole animal, with its girth
     * unless `girth` states that.
     */
    withers?: number;

    /** The heart girth, metres. */
    girth?: number;

    /**
     * The proportions that replace the species' own, each as a whole: a head
     * stated here is the complete head. A `buttock` without a `croup` takes the
     * place of the species' own croup.
     */
    body?: Readonly<Partial<Omit<IPitchedBody, "mass" | "colors">>>;

    /** Measured limb joint angles that replace the species' own. */
    angles?: Readonly<Partial<IQuadrupedJointAngles>>;

    /** Joint ranges that replace the species' own. */
    ranges?: IRanges;
  }

  /**
   * Every limb's sagittal plane, through the shoulder joints' centres. The hind
   * limbs share it because a sound horse's hind and fore hooves on one side
   * print in one line: at the walk their average lateral offset is 1.7 cm slow
   * and 3.1 cm fast over 15 horses (Vincelette 2021, Fossil Record 24:151, Sect.
   * 3.1).
   */
  export type ITrack = IShoulderTrack | IFlankTrack;

  /** The limbs' planes placed by the shoulder joints. */
  export interface IShoulderTrack {
    /**
     * The planes from the median plane, as a fraction of the height at the
     * withers.
     */
    shoulders: IAutoMovieModelDeclaration.IExpression<never>;
  }

  /** The limbs' planes placed inside the barrel. */
  export interface IFlankTrack {
    /**
     * The planes from the median plane, as a fraction of the barrel's half
     * width.
     */
    flank: IAutoMovieModelDeclaration.IExpression<never>;
  }

  /** What an author may state of any four-legged animal that is one part. */
  export interface IAnimalPartParams {
    /** Metres; the whole animal grows with it. */
    readonly withersHeight?: PartMeasure;

    /** The heart girth, metres; its kind's share of the height when absent. */
    readonly girth?: PartMeasure;

    /** Kilograms of the whole animal with its tack and without what is attached. */
    readonly massKg?: PartMeasure;

    /** Another breed, age or individual: its proportions, joint angles and joint ranges. */
    readonly build?: IBuild;

    /** Tack made to this animal's own body. */
    readonly tack?: AutoMovieArchetypeEquid.ITack;

    /** What differs from the colors of its kind, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<IQuadrupedProportionsColors>>;

    /** The saddle's middle behind the shoulder joints, metres; estimated when absent. */
    readonly saddleBehind?: PartMeasure;

    /** A part whose `base` stands on the back at `saddleMount`. */
    readonly saddleAttachment?: IAutoMoviePart | IAutoMoviePartUse;

    /** A part whose `base` lies at the poll, `+Y` along the head, at `headgearMount`. */
    readonly headAttachment?: IAutoMoviePart | IAutoMoviePartUse;

    /** A part whose `base` lies over the shoulder joints, `+Y` ahead, at `hitchMount`. */
    readonly neckAttachment?: IAutoMoviePart | IAutoMoviePartUse;

    /** Surface that takes the place of the barrel's middle bar in high detail. */
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
  }

  /** What an author states of an animal of no particular kind. */
  export interface IPartParams extends IAnimalPartParams {
    readonly withersHeight: PartMeasure;
    readonly girth: PartMeasure;
    readonly massKg: PartMeasure;

    /** Its proportions; a horse's when absent. */
    readonly body?: Readonly<Omit<IBody, "mass" | "colors">>;

    /** `skin` when absent. */
    readonly material?: string;

    /** Material of the feet; `hoof` when absent. */
    readonly footMaterial?: string;
  }

  /**
   * Declare a four-legged animal of its author's proportions as one part.
   *
   * It stands square on its `base` with the middle of its trunk over it, `+Z` ahead. Every bone
   * is a port and a control of its own name in degrees, positive where the far end of a hanging
   * bar swings back. A bone that also turns aside or about itself has the controls
   * `<bone>Abduction` and `<bone>Twist`, which a pair takes alike in a mirrored pose. Its joints
   * allow what a dog's do where `build` states nothing else.
   */
  export function part(params: IPartParams): IAutoMoviePartAssembly {
    return declareAnyQuadrupedPart(params);
  }
}
