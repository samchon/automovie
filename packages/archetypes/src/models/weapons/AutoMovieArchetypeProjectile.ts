import type {
  AutoMovieAcousticMaterial,
  AutoMovieModelMaterial,
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { kindsOf } from "../../internal/authored-measures/kindsOf";
import { PROJECTILE_BALLS } from "../../internal/projectile-geometry/PROJECTILE_BALLS";
import { PROJECTILE_BANDS } from "../../internal/projectile-geometry/PROJECTILE_BANDS";
import { PROJECTILE_SHAFTS } from "../../internal/projectile-geometry/PROJECTILE_SHAFTS";
import { createProjectileArchetype } from "../../internal/projectile-geometry/createProjectileArchetype";
import { PROJECTILE_ASH } from "../../internal/stage-prop-geometry/PROJECTILE_ASH";
import { PROJECTILE_FLIGHT } from "../../internal/stage-prop-geometry/PROJECTILE_FLIGHT";
import { PROJECTILE_MODELS } from "../../internal/stage-prop-geometry/PROJECTILE_MODELS";
import { PROJECTILE_STEEL_OVER_ASH } from "../../internal/stage-prop-geometry/PROJECTILE_STEEL_OVER_ASH";
import { PROJECTILE_UNITS } from "../../internal/stage-prop-geometry/PROJECTILE_UNITS";
import { AutoMovieArchetypeStageBallProp } from "./AutoMovieArchetypeStageBallProp";
import { AutoMovieArchetypeStageCartridgeProp } from "./AutoMovieArchetypeStageCartridgeProp";
import { AutoMovieArchetypeStageGrenadeProp } from "./AutoMovieArchetypeStageGrenadeProp";
import { AutoMovieArchetypeStageRoundProp } from "./AutoMovieArchetypeStageRoundProp";
import { AutoMovieArchetypeStageShaftToken } from "./AutoMovieArchetypeStageShaftToken";
import { AutoMovieArchetypeStageStoneProp } from "./AutoMovieArchetypeStageStoneProp";
import { PROJECTILE_COLORS } from "../../internal/projectile-geometry/PROJECTILE_COLORS";

/** Constructs the projectile archetype declaration from its authored parameters. */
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
    return createProjectileArchetype(params, seed);
  }

  /** The canonical factories for saved kinds, read after the catalogue loads. */
  export const PRODUCERS = {
    get ball(): (
      params: AutoMovieArchetypeStageBallProp.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeStageBallProp.Affordance,
      AutoMovieArchetypeStageBallProp.Dimension
    > {
      return AutoMovieArchetypeStageBallProp.create;
    },
    get arrow(): (
      params: AutoMovieArchetypeStageShaftToken.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeStageShaftToken.Affordance,
      AutoMovieArchetypeStageShaftToken.Dimension
    > {
      return AutoMovieArchetypeStageShaftToken.create;
    },
    get bolt(): (
      params: AutoMovieArchetypeStageShaftToken.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeStageShaftToken.Affordance,
      AutoMovieArchetypeStageShaftToken.Dimension
    > {
      return AutoMovieArchetypeStageShaftToken.create;
    },
    get roundShot(): (
      params: AutoMovieArchetypeStageRoundProp.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeStageRoundProp.Affordance,
      AutoMovieArchetypeStageRoundProp.Dimension
    > {
      return AutoMovieArchetypeStageRoundProp.create;
    },
    get grenade(): (
      params: AutoMovieArchetypeStageGrenadeProp.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeStageGrenadeProp.Affordance,
      AutoMovieArchetypeStageGrenadeProp.Dimension
    > {
      return AutoMovieArchetypeStageGrenadeProp.create;
    },
    get cartridge(): (
      params: AutoMovieArchetypeStageCartridgeProp.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeStageCartridgeProp.Affordance,
      AutoMovieArchetypeStageCartridgeProp.Dimension
    > {
      return AutoMovieArchetypeStageCartridgeProp.create;
    },
    get stone(): (
      params: AutoMovieArchetypeStageStoneProp.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeStageStoneProp.Affordance,
      AutoMovieArchetypeStageStoneProp.Dimension
    > {
      return AutoMovieArchetypeStageStoneProp.create;
    },
  } satisfies Readonly<Record<Kind, unknown>>;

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

  /**
   * European ash's density at 12 % moisture, kilograms per cubic metre (The
   * Wood Database, https://www.wood-database.com/european-ash/), the Met's
   * bolts being steel on oak and ash.
   */
  export const ASH: number = PROJECTILE_ASH;

  /**
   * A bolt's steel head's density (`AutoMovieArchetypeDensity.STEEL`) over its
   * ash shaft's, which places the bolt's balance toward its head.
   */
  export const STEEL_OVER_ASH: number = PROJECTILE_STEEL_OVER_ASH;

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
    arrow: "westminster" | "az472";

    /** The bolts NMM 11461 and Met 33754. */
    bolt: "nmm11461" | "met33754";

    /** The 6-pdr. and 12-pdr. field guns' shot. */
    roundShot: "sixPounder" | "twelvePounder";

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
   * - `shaft`: an arrow's or a bolt's shaft, taken from `-Z` anywhere along it.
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
    | "shaft"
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
  export interface IKindParams<K extends Kind> extends Partial<
    Record<Exclude<Dimension, FeatherDimension>, number>
  > {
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

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Support material for ground friction; omitted leaves ground friction unknown. */
    ground?: AutoMovieModelMaterial;
  }

  /** Published ranges by kind; the author states a dimension without one. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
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

  /** What has a colour of its own: a shaft's parts, a ball's fuze and a cartridge's paper. */
  export type Colored = "shaft" | "head" | "vanes" | "fuze" | "paper";

  /** The authored colours of a projectile whose author states none; a ball has its own in `BALLS`. */
  export const COLORS: Readonly<Record<Colored, string>> = PROJECTILE_COLORS;
}
