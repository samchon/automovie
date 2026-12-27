import type {
  AutoMovieAcousticMaterial,
  AutoMovieModelMaterial,
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { kindsOf } from "../../internal/authored-measures/kindsOf";
import { dressModel } from "../../internal/detail-forms/dressModel";
import type { IObjectPart } from "../../internal/object-parts/IObjectPart";
import { PROJECTILE_BALLS } from "../../internal/projectile-geometry/PROJECTILE_BALLS";
import { PROJECTILE_BANDS } from "../../internal/projectile-geometry/PROJECTILE_BANDS";
import { PROJECTILE_COLORS } from "../../internal/projectile-geometry/PROJECTILE_COLORS";
import { PROJECTILE_DRESS } from "../../internal/projectile-geometry/PROJECTILE_DRESS";
import { PROJECTILE_SHAFTS } from "../../internal/projectile-geometry/PROJECTILE_SHAFTS";
import { createProjectileArchetype } from "../../internal/projectile-geometry/createProjectileArchetype";
import { drawProjectileHead } from "../../internal/projectile-geometry/drawProjectileHead";
import { declareProjectilePart } from "../../internal/projectile-parts/declareProjectilePart";
import { PROJECTILE_FLIGHT } from "../../internal/stage-prop-geometry/PROJECTILE_FLIGHT";
import { PROJECTILE_MODELS } from "../../internal/stage-prop-geometry/PROJECTILE_MODELS";
import { PROJECTILE_UNITS } from "../../internal/stage-prop-geometry/PROJECTILE_UNITS";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";

/**
 * Declares something that is shot, thrown or loaded, also as a stage prop: a
 * musket's lead ball, an arrow, a crossbow bolt, a field gun's iron round shot,
 * a hand grenade, a stone to throw or a paper cartridge.
 */
export namespace AutoMovieArchetypeProjectile {
  /**
   * Something a weapon launches or a hand throws, or a soldier loads: a musket
   * ball, an arrow, a crossbow bolt, a field gun's round shot, a hand grenade,
   * a throwing stone or a musket's paper cartridge.
   *
   * A ball, a shot and a stone rest on the floor of their own space on their
   * lowest point; `body` is the ball pinched between the fingers, the shot
   * taken in two hands, or the stone closed round in one hand. A stone is a
   * granite sphere whose diameter follows from its mass and specific gravity.
   * A grenade rests on its body with its fuze up. An arrow or a bolt stands
   * along `+Y` from its butt at the origin to its point: a bolt always has a
   * four-sided steel head, an arrow where the author gives the head's sizes, and
   * either takes the author's `fletching`. A cartridge stands
   * along `+Y` from its ball end at the origin to its powder end. Circular
   * aerodynamic drag is declared directly via `{ type: "circle", diameter }`
   * for round shot and whenever `dragCoefficient` is authored.
   *
   * @param params The source location, kind, specimen where applicable and
   *   authored dimensions.
   * @param seed Draws unspecified specimen choices and banded dimensions.
   * @returns The projectile model declaration.
   */
  export function create(
    params: AutoMovieArchetypeProjectile.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeProjectile.Affordance,
    AutoMovieArchetypeProjectile.Dimension
  > {
    const { detail, ...own } = params;
    const model = createProjectileArchetype(own, seed);
    const headed: boolean = model.parts.some(({ id }) => id === "head");
    return dressModel(model, detail, PROJECTILE_DRESS[own.kind], () =>
      headed ? [drawProjectileHead()] : [],
    );
  }

  /**
   * The kinds: a musket `ball`, an `arrow`, a crossbow `bolt`, a field gun's
   * `roundShot`, a hand `grenade`, a musket's paper `cartridge` and a
   * hand-thrown `stone`.
   */
  export type Kind =
    | "ball"
    | "arrow"
    | "bolt"
    | "roundShot"
    | "grenade"
    | "cartridge"
    | "stone";

  /** The kinds that are a ball, and those that are a shaft. */
  export type BallKind = "ball" | "roundShot" | "grenade" | "stone";
  export type ShaftKind = "arrow" | "bolt";

  /** What a ball is made of, how a hand takes it and how it flies and lands. */
  export interface IBall {
    /** What the model is called. */
    name: string;

    /** What it is made of, and what it sounds as where that is something else. */
    material: AutoMovieModelMaterial;
    acoustic: AutoMovieAcousticMaterial | null;

    /** What it shows and rests on the ground with, if known. */
    surface: AutoMovieModelMaterial | null;

    /** Its colour, as `#rrggbb`. */
    color: string;

    /** Whether a fuze stands on it, which asks for `fuzeRadius` and `length`. */
    fuzed: boolean;

    /** Its drag coefficient on its cross-section, if it has one read. */
    drag: number | null;

    /** Its normal restitution against the ground, if it has one read. */
    restitution: number | null;
  }

  /** What stands on a shaft. */
  export interface IShaft {
    /** What the model is called. */
    name: string;

    /** Whether it has a head, which asks for `head` and `headWidth`. */
    headed: boolean;

    /** How many feathers `fletching` has where it states no count. */
    vanes: number;
  }

  /** What each kind is made of where its author says nothing. */
  export const BALLS: Readonly<Record<BallKind, Readonly<IBall>>> =
    PROJECTILE_BALLS;
  export const SHAFTS: Readonly<Record<ShaftKind, Readonly<IShaft>>> =
    PROJECTILE_SHAFTS;

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    ball: true,
    arrow: true,
    bolt: true,
    roundShot: true,
    grenade: true,
    cartridge: true,
    stone: true,
  });

  /** Measured flight coefficients. */
  export const FLIGHT: Readonly<IFlight> = PROJECTILE_FLIGHT;

  /**
   * The read model names each kind selects from in `MODELS`, `never` for a kind
   * without read models.
   */
  export interface IKindModels {
    /** None: a ball has no read objects. */
    ball: never;

    /** The Westminster Abbey arrow and Mary Rose arrow AZ472/19. */
    arrow: keyof typeof PROJECTILE_MODELS.arrow;

    /** The bolts NMM 11461 and Met 33754. */
    bolt: keyof typeof PROJECTILE_MODELS.bolt;

    /** The 6-pdr. and 12-pdr. field guns' shot. */
    roundShot: keyof typeof PROJECTILE_MODELS.roundShot;

    /** None: a grenade has no read objects. */
    grenade: never;

    /** None: a cartridge has no read objects. */
    cartridge: never;

    /** None: a stone has no read objects. */
    stone: never;
  }

  /**
   * The read objects by kind: an arrow's `westminster`, the Westminster Abbey
   * arrow, and `az472`, Mary Rose arrow AZ472/19; a bolt's `nmm11461` and
   * `met33754`, NMM 11461 and Met 33754; a round shot's `sixPounder` and
   * `twelvePounder`, the 6-pdr. and 12-pdr. field guns' shot.
   */
  export type Model = IKindModels[Kind];

  /** Catalogued specimen measurements only; omitted fields must be authored. */
  export const MODELS: Readonly<{
    [K in Kind]?: Readonly<
      Record<IKindModels[K], Readonly<Partial<Record<Dimension, number>>>>
    >;
  }> = PROJECTILE_MODELS;

  /**
   * The affordance ids:
   *
   * - `body`: a ball, a shot, a grenade's body or a stone, taken from `-X`.
   * - `shaftGrip`: an arrow's or a bolt's shaft, taken from `-Z` anywhere along it.
   * - `nock`: an arrow's or a bolt's butt, facing down along it.
   * - `nockGrip`: an arrow's or a bolt's shaft just ahead of its nock, pinched
   *   there to set the nock on a string.
   * - `tip`: an arrow's or a bolt's point, `+Y` along it.
   * - `grip`: a cartridge's paper, pinched between the thumb and two fingers.
   * - `end`: a cartridge's powder end, `+Y` out along it, which the teeth tear
   *   open.
   */
  export type Affordance =
    | "body"
    | "shaftGrip"
    | "nock"
    | "nockGrip"
    | "tip"
    | "grip"
    | "end";

  /**
   * The projectile dimensions, metres unless stated:
   *
   * - `diameter`: sphere or shaft diameter; on `stone` it follows from
   *   `mass` and `gravity`.
   * - `length`: shaft, grenade or cartridge length.
   * - `head`: length of a bolt's or an arrow's head, a part of `length`.
   * - `headWidth`: the head's width across its base, from corner to corner.
   * - `headMass`: the head's mass; as steel on an ash shaft when absent.
   * - `featherLength`, `featherHeight`, `featherPlace`, `featherThickness`,
   *   `featherMass`: the sizes of `fletching`.
   * - `pinch`: nocking pinch distance ahead of the nock on arrows and bolts.
   * - `fuzeRadius`: radius of the fuze, a cylinder on the ball.
   * - `gravity`: stone specific gravity relative to water.
   * - `mass`: mass in kilograms.
   * - `dragCoefficient`: optional drag coefficient on the circular section.
   * - `restitution`: optional normal restitution coefficient in `[0, 1]`.
   */
  export type Dimension =
    | "diameter"
    | "length"
    | "head"
    | "headWidth"
    | "headMass"
    | FeatherDimension
    | "pinch"
    | "fuzeRadius"
    | "gravity"
    | "mass"
    | "dragCoefficient"
    | "restitution";

  /** The dimensions that `fletching` states. */
  export type FeatherDimension =
    | "featherLength"
    | "featherHeight"
    | "featherPlace"
    | "featherThickness"
    | "featherMass";

  /** Feathers set round a shaft at equal angles, the first toward `+Z`. */
  export interface IFletching {
    /**
     * How many; three on an arrow and two on a bolt when absent.
     *
     * @type uint32
     * @minimum 1
     */
    count?: number;

    /**
     * Length of each along the shaft, metres.
     *
     * @exclusiveMinimum 0
     */
    length: number;

    /**
     * How far each stands off the shaft, metres.
     *
     * @exclusiveMinimum 0
     */
    height: number;

    /**
     * From the nock to their rear end, metres.
     *
     * @exclusiveMinimum 0
     */
    place: number;

    /**
     * Thickness of each, metres; half a millimetre when absent.
     *
     * @exclusiveMinimum 0
     */
    thickness?: number;

    /**
     * Mass of them all, kilograms.
     *
     * @exclusiveMinimum 0
     */
    mass: number;
  }

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = PROJECTILE_UNITS;

  /**
   * The parameters: source location, kind, specimen and authored dimensions.
   */
  export type IParams = {
    [K in Kind]: IKindParams<K>;
  }[Kind];

  /** One kind's parameters, offering only the models that kind reads. */
  export interface IKindParams<K extends Kind>
    extends Partial<Record<Exclude<Dimension, FeatherDimension>, number>>, AutoMovieArchetypeDetail.IOptions {
    /** Where the production declares this model. */
    location?: IAutoMovieCompilerLocation;

    /** Which projectile. */
    kind: K;

    /**
     * Where the sizes come from: `published` takes the kind's published ranges
     * and read objects, `specimen` the author's own for each of them, without a
     * `model`; `published` when absent. A ball's are always the author's.
     */
    sizes?: K extends "ball" ? never : "published" | "specimen";

    /**
     * What a ball is made of or what stands on a shaft, where it differs from its
     * kind's in `BALLS` and `SHAFTS`.
     */
    form?: K extends BallKind
      ? Partial<IBall>
      : K extends ShaftKind
        ? Partial<IShaft>
        : never;

    /** An arrow's or a bolt's feathers; none when absent. */
    fletching?: K extends ShaftKind ? IFletching : never;

    /**
     * What a sphere's body, a shaft or a cartridge is made of; the kind's own
     * when absent. State the `headMass` of a head on a shaft that is not ash.
     */
    material?: AutoMovieModelMaterial;

    /**
     * Which of an arrow's, a bolt's or a round shot's read objects; picked from
     * the seed when absent.
     */
    model?: IKindModels[K];

    /** The model's id, unique in a scene; `projectile` when absent. */
    id?: string;

    /** What differs from {@link COLORS} and from the ball's in `BALLS`, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Support material for ground friction; omitted leaves ground friction unknown. */
    ground?: AutoMovieModelMaterial;
  }

  /** Published ranges by kind; the author states a dimension without one. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>>>
  > = PROJECTILE_BANDS;

  /** Cited drag and restitution data, the shape of `FLIGHT`. */
  export interface IFlight {
    /** A smooth cannonball sphere's drag coefficient on its cross-sectional area. */
    sphere: number;

    /**
     * The normal restitution of a rock striking soil: the ratio of rebound to
     * impact speed, from 0 to 1.
     *
     * @minimum 0
     * @maximum 1
     */
    ground: number;
  }

  /** What has a colour of its own: a shaft's parts, a ball and its fuze, and a cartridge's paper. */
  export type Colored = "shaft" | "head" | "vanes" | "ball" | "fuze" | "paper";

  /** The authored colours of a projectile whose author states none; a ball has its own in `BALLS`. */
  export const COLORS: Readonly<Record<Exclude<Colored, "ball">, string>> = PROJECTILE_COLORS;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;

  /** Reference measurements for each kind, in metres and kilograms. */
  export const REFERENCE = {
    ball: { diameter: 0.0176, mass: 0.0324 },
    arrow: { model: "westminster", pinch: 0.03, dragCoefficient: 1.5 },
    bolt: { model: "nmm11461", headWidth: 0.014, mass: 0.068, pinch: 0.03 },
    roundShot: { model: "sixPounder" },
    grenade: { fuzeRadius: 0.015 },
    cartridge: { diameter: 0.0165 },
    stone: {},
  } as const;

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** The balls that are cast or made to a size. */
  export type CastKind = Exclude<BallKind, "stone">;

  /** A musket's ball, a gun's shot or a grenade as a part. */
  export interface IBallPartParams<K extends CastKind> {
    /** Which ball. */
    readonly kind: K;

    /**
     * The read shot that gives what its author leaves out: the first of its kind in
     * {@link MODELS} when absent.
     */
    readonly model?: IKindModels[K];

    /** Diameter of the ball, metres. */
    readonly diameter?: PartMeasure;

    /** Radius of a fuze on its top, metres. A ball with this and `length` has one. */
    readonly fuzeRadius?: PartMeasure;

    /** Length of the ball and its fuze together, metres. */
    readonly length?: PartMeasure;

    /** What it is made of; its kind's own matter when absent. */
    readonly matter?: IObjectPart.Matter;

    /**
     * Its mass, kilograms. Absent, an unchanged projectile has its record's and any other one
     * weighs by its matter.
     */
    readonly kg?: number;
  }

  /** A stone to throw as a part. Its mass gives its size unless `diameter` is stated. */
  export interface IStonePartParams {
    /** A stone. */
    readonly kind: "stone";

    /** Its mass, kilograms; the middle of {@link BANDS} when absent. */
    readonly kg?: number;

    /** Specific gravity of its rock; granite's when absent. */
    readonly gravity?: number;

    /** Its own diameter, metres, by which it weighs where `kg` is absent. */
    readonly diameter?: PartMeasure;
  }

  /** An arrow or a crossbow bolt as a part. */
  export interface IShaftPartParams<K extends ShaftKind> {
    /** Which shaft. */
    readonly kind?: K;

    /**
     * The read object that gives what its author leaves out: the first of its kind in
     * {@link MODELS} when absent.
     */
    readonly model?: IKindModels[K];

    /** From the nock to the point, metres. */
    readonly length?: PartMeasure;

    /** Diameter of the shaft, metres. */
    readonly diameter?: PartMeasure;

    /** How far ahead of the nock the fingers pinch it, metres. */
    readonly pinch?: PartMeasure;

    /** Length of its head, metres. An arrow with this and `headWidth` has one. */
    readonly head?: PartMeasure;

    /** Width of its head from corner to corner, metres. */
    readonly headWidth?: PartMeasure;

    /** Mass of its head, kilograms; that of steel when absent. */
    readonly headKg?: PartMeasure;

    /** Its feathers; none when absent. */
    readonly fletching?: Readonly<IFletching>;

    /** What the shaft is made of; ash when absent. */
    readonly matter?: IObjectPart.Matter;

    /**
     * Its whole mass, kilograms. Absent, an unchanged projectile has its record's and any
     * other one weighs by its matter.
     */
    readonly kg?: number;
  }

  /** A paper cartridge as a part. */
  export interface ICartridgePartParams {
    /** A cartridge. */
    readonly kind: "cartridge";

    /** Its diameter, metres. */
    readonly diameter?: PartMeasure;

    /** Its length, metres. */
    readonly length?: PartMeasure;

    /**
     * Its mass, kilograms. Absent, an unchanged cartridge has its record's and any other one
     * weighs by its filling.
     */
    readonly kg?: number;
  }

  /** The projectile and what differs from its record; an arrow when absent. */
  export type IPartParams =
    | { [K in CastKind]: IBallPartParams<K> }[CastKind]
    | IStonePartParams
    | IShaftPartParams<"arrow">
    | (IShaftPartParams<"bolt"> & { readonly kind: "bolt" })
    | ICartridgePartParams;

  /**
   * Declare a projectile, a ball at rest on the origin and any other one up `+Y` from it, with
   * every place of {@link Affordance} that its kind has.
   *
   * @param params What differs from the read projectile.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareProjectilePart(params, REFERENCE);
  }
}
