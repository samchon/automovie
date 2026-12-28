import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { declarePramPart } from "../../../internal/part-templates/land/declarePramPart";
import { PRAM_BANDS } from "../../../internal/vehicle-structures/PRAM_BANDS";
import { PRAM_BUILD } from "../../../internal/vehicle-structures/PRAM_BUILD";
import { PRAM_COLORS } from "../../../internal/vehicle-structures/PRAM_COLORS";
import { PRAM_UNITS } from "../../../internal/vehicle-structures/PRAM_UNITS";
import { PRAM_WHEEL } from "../../../internal/vehicle-structures/PRAM_WHEEL";
import { createPramArchetype } from "../../../internal/vehicle-structures/createPramArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a pram that is pushed by a bar at its back. */
export namespace AutoMovieArchetypePram {
  /**
   * A pram (a baby carriage): a bassinet on a four-wheeled chassis, pushed by a
   * bar at its back.
   *
   * @param params Source location, required bassinet/bar dimensions and any
   *   fixed banded dimension.
   * @param seed Draws within each free dimension's band.
   * @returns The pram model declaration.
   */
  export function create(
    params: AutoMovieArchetypePram.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypePram.Affordance,
    AutoMovieArchetypePram.Dimension
  > {
    return createPramArchetype(params, seed);
  }

  /**
   * The wheels' radii, metres: the Bugaboo Fox 5's 8.5 in front and 12 in rear
   * wheels.
   */
  export const WHEEL: Readonly<IWheel> = PRAM_WHEEL;

  /**
   * Places and controls:
   *
   * - `grip`: across the back push bar.
   * - `bassinet`: the bed on the interior floor.
   * - `axleStep`: the top of the rear axle left of its middle, which a foot
   *   holds down to tip the pram back.
   * - `frontLeftSpin`, `frontRightSpin`, `backLeftSpin`, `backRightSpin`: the
   *   wheels, `+Y` toward the pram's left, a positive travel rolling forward.
   * - `frontLeftSwivel`, `frontRightSwivel`, unless the front wheels are fixed:
   *   each front wheel's turn about its upright pin, without a stop. At
   *   rest the wheel trails a pram going forward.
   * - `hood`, with `hood` figures only: the hood's lip, a positive travel folding
   *   it forward to the end of the bed. `hoodFold` is the gore between, which
   *   follows it at half the turn.
   * - `brake`, with `brake` figures only: the pedal's hinge on the rear axle,
   *   whose travel presses the pedal down. Past the `hold` of {@link IBuild} both
   *   rear wheels stay where they stand.
   * - `brakePedal`, with `brake` figures only: the pedal's top, for the toe.
   */
  export type Affordance =
    | "grip"
    | "bassinet"
    | "axleStep"
    | "frontLeftSpin"
    | "frontRightSpin"
    | "backLeftSpin"
    | "backRightSpin"
    | "frontLeftSwivel"
    | "frontRightSwivel"
    | "hood"
    | "hoodFold"
    | "brake"
    | "brakePedal";

  /**
   * The Bugaboo Fox 5's own dimensions, metres and `mass` in kilograms:
   *
   * - `length`: from the push bar's back to the front wheels' front.
   * - `width`: over the wheels' outer faces.
   * - `handleHeight`: the push bar's middle above the ground.
   * - `frontWheelDiameter`, `rearWheelDiameter`: the wheels with their tyres.
   */
  export type DrawnDimension =
    | "length"
    | "width"
    | "handleHeight"
    | "frontWheelDiameter"
    | "rearWheelDiameter"
    | "mass";

  /**
   * Where those dimensions come from: the `published` product, or the author's
   * own `specimen`, which states every one of them.
   */
  export type Size = "published" | "specimen";

  /**
   * Drawn dimensions plus authored bassinet, wheel and push-bar measurements,
   * which `IParams` describes one by one.
   */
  export type Dimension =
    | DrawnDimension
    | "clearance"
    | "depth"
    | "floor"
    | "reach"
    | "grip"
    | "wheelWidth"
    | "wall"
    | "tyreDepth"
    | "wheelRim"
    | "spokeDiameter"
    | "castorTrail";

  /** Each dimension's unit, which its band or limit shares. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    PRAM_UNITS;

  /**
   * The parts that have a color of their own:
   *
   * - `cloth`: the bassinet.
   * - `hood`: the hood, if there is one.
   * - `frame`: the axles, the legs and the push bar's rods.
   * - `handle`: the push bar and the brake's pedal.
   * - `wheels`: the rims and spokes.
   * - `tyres`: the four tyres.
   */
  export type Colored =
    | "cloth"
    | "hood"
    | "frame"
    | "handle"
    | "wheels"
    | "tyres";

  /** The authored colors of a pram whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> =
    PRAM_COLORS;

  /** Source location, required authored dimensions and optional overrides. */
  export interface IParams
    extends
      Partial<Record<DrawnDimension, number>>,
      AutoMovieArchetypeDetail.IOptions {
    /** Where the production declares this model. */
    location?: IAutoMovieCompilerLocation;

    /** Bassinet underside clearance above rear wheel tops, metres. */
    clearance: number;

    /** Bassinet exterior height, metres. */
    depth: number;

    /** Bassinet interior floor height above its underside, metres. */
    floor: number;

    /** Push-bar reach behind the bassinet's rear wall, metres. */
    reach: number;

    /** Push-bar and rod diameter, metres. */
    grip: number;

    /** A wheel's thickness with its tyre, metres; an estimated 0.03 when absent. */
    wheelWidth?: number;

    /** The bassinet's wall, metres; an estimated 0.02 when absent. */
    wall?: number;

    /** A tyre from its tread to its rim, metres; an estimated 0.02 when absent. */
    tyreDepth?: number;

    /** A wheel's rim under its tyre, metres; an estimated 0.012 when absent. */
    wheelRim?: number;

    /** A spoke's diameter, metres; an estimated 0.008 when absent. */
    spokeDiameter?: number;

    /**
     * How many spokes each wheel has.
     *
     * @type uint32
     * @minimum 3
     * @default 8
     */
    spokes?: number;

    /**
     * How far a front wheel trails behind the pin it turns about, metres; an
     * estimated 0.03 when absent.
     */
    castorTrail?: number;

    /**
     * Whether the front wheels turn about upright pins to follow the pram, or
     * stand on one axle as an old carriage's do.
     *
     * @default "swivel"
     */
    frontWheels?: "swivel" | "fixed";

    /** The folding hood over the front end of the bed; none when absent. */
    hood?: IHood;

    /** Whose sizes the pram has; the `published` product's when absent. */
    size?: Size;

    /** The parking brake's pedal on the rear axle; none when absent. */
    brake?: IBrake;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** How it is built, over {@link BUILD}. */
    build?: Partial<IBuild>;

    /** The model's id, unique in a scene; `pram` when absent. */
    id?: string;
  }

  /** How a pram is built where its dimensions say no more, metres unless stated. */
  export interface IBuild {
    /** Where the brake begins to hold the rear wheels, of its pedal's travel. */
    hold: number;

    /** Thickness of the brake's pedal. */
    pedal: number;

    /** Room between a wheel and what stands beside or over it. */
    beside: number;

    /** Wall of a wheel's hub round its axle. */
    hub: number;

    /** How far a turning front wheel's pin stands over its arm, in radii of the tubes. */
    head: number;
  }

  /**
   * The build of a pram whose author states none. The sizes are estimates that
   * an author can state over.
   */
  export const BUILD: Readonly<IBuild> = PRAM_BUILD;

  /** The hood's figures. */
  export interface IHood {
    /**
     * The hood's reach from the line it turns about, across the tops of the side
     * walls, to the front end of the bed, metres.
     *
     * @exclusiveMinimum 0
     */
    radius: number;

    /**
     * How far the open hood comes round from level at that end, up and back over
     * the bed, degrees.
     *
     * @exclusiveMinimum 0
     * @maximum 180
     */
    cover: number;

    /**
     * Thickness of its cloth, metres.
     *
     * @exclusiveMinimum 0
     * @default 0.004
     */
    cloth?: number;
  }

  /** The brake pedal's figures. */
  export interface IBrake {
    /**
     * How far the pedal turns down when set, degrees.
     *
     * @exclusiveMinimum 0
     */
    travel: number;

    /**
     * How far the pedal reaches back from the axle, metres.
     *
     * @exclusiveMinimum 0
     */
    pedalLength: number;

    /**
     * The pedal's width along the axle, metres.
     *
     * @exclusiveMinimum 0
     */
    pedalWidth: number;
  }

  /** The Bugaboo Fox 5 bands. */
  export const BANDS: Readonly<Record<DrawnDimension, IAutoMovieModelBand | IAutoMovieModelValue>> =
    PRAM_BANDS;

  /** The front and rear wheel radii, the shape of `WHEEL`. */
  export interface IWheel {
    /** Each front wheel's radius, metres. */
    front: number;

    /** Each rear wheel's radius, metres. */
    rear: number;
  }

  /** Reference bassinet and push-bar measurements in metres. */
  export const REFERENCE = {
    clearance: 0.15,
    depth: 0.25,
    floor: 0.03,
    reach: 0.3,
    grip: 0.03,
  } as const;

  /**
   * What a pram is made with, by the names of {@link Dimension}. The sizes that are absent are the
   * published ones of {@link BANDS}, whose mass is the middle of its range, and the estimates of
   * {@link REFERENCE} and of {@link IParams}.
   */
  export interface IPartParams
    extends Readonly<
      Partial<Record<Dimension, IAutoMovieModelDeclaration.IBind<number, string>>>
    > {
    /**
     * How many spokes each wheel has.
     *
     * @type uint32
     * @minimum 3
     * @default 8
     */
    readonly spokes?: number;

    /** Whether the front wheels turn about upright pins; they do when absent. */
    readonly frontWheels?: "swivel" | "fixed";

    /** The folding hood over the front end of the bed; none when absent. */
    readonly hood?: Readonly<IHood>;

    /** The parking brake's pedal on the rear axle; none when absent. */
    readonly brake?: Readonly<IBrake>;

    /** How it is built, over {@link BUILD}. */
    readonly build?: Readonly<Partial<IBuild>>;

    /** High-detail forms in the frames of their solids, by `<member>-<solid>`. */
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /**
   * The pram of {@link create} as a part, with the sites and controls of {@link Affordance}.
   *
   * Its port `base` lies on the ground under the middle of the bed. Each wheel `<wheel>` rolls by
   * the band `<wheel>Road`, and the port `<wheel>Mark` lies on its tread, at rest straight ahead of
   * the axle. `hoodEdge` lies in the middle of the free edge of a hood.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declarePramPart(params);
  }
}
