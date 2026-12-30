import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { dressModel } from "../../internal/detail-forms/dressModel";
import { SIEGE_ENGINE_COLORS } from "../../internal/siege-geometry/SIEGE_ENGINE_COLORS";
import { SIEGE_ENGINE_DRESS } from "../../internal/siege-geometry/SIEGE_ENGINE_DRESS";
import { SIEGE_ENGINE_REFERENCE } from "../../internal/siege-geometry/SIEGE_ENGINE_REFERENCE";
import { createSiegeEngineArchetype } from "../../internal/siege-geometry/createSiegeEngineArchetype";
import { drawSiegeEngine } from "../../internal/siege-geometry/drawSiegeEngine";
import { declareSiegeEnginePart } from "../../internal/siege-parts/declareSiegeEnginePart";
import { SIEGE_ENGINE_KINDS } from "../../internal/stage-mechanisms/SIEGE_ENGINE_KINDS";
import { SIEGE_ENGINE_UNITS } from "../../internal/stage-mechanisms/SIEGE_ENGINE_UNITS";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";

/** Trebuchets and mangonels that throw a stone. */
export namespace AutoMovieArchetypeSiegeEngine {
  /**
   * A siege engine that throws a stone: a counterweight trebuchet, its arm
   * swung up by a box hanging from its short end, or a mangonel, a traction
   * trebuchet whose short end the crew hauls down, its pull taken as the weight
   * that would pull as hard.
   *
   * The engine stands on its base at the origin, its arm across its posts'
   * crossshaft, the long end toward `+Z` and level at rest. `arm` is the
   * throwing arm's hinge, a positive travel raising the long end; it is cocked
   * by its reverse, the long end down. A trebuchet's `counterweight` hangs from
   * the short end on a hinge that turns against the arm, so it stays plumb.
   * `pouch` is the floor of the cradle. With its slings folded, the cradle lies
   * on the arm's tip and turns with it; hung, it lies `slingLength` beyond the
   * tip in line with the arm and turns about the tip on the `sling` hinge.
   * `pin` is the release rod, whose drawbar reaches the tip of the cocked arm,
   * sliding on a trestle. It holds the cocked arm until it is drawn.
   * `winch` is the windlass between the posts with its crank and grip, which winds
   * the arm by its ratio and lets it go with the pin. `frame` is the base the crew stands on.
   * The arm weighs `armMass` and a trebuchet's box `counterweight`; the rest of
   * `mass` is the frame's.
   *
   * @param params The kind, the frame's width, the windlass, the weights, the
   *   release and any other size.
   * @param seed No size is drawn from it.
   * @returns The model, or every finding about the parameters.
   */
  export function create(
    params: AutoMovieArchetypeSiegeEngine.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeSiegeEngine.Affordance,
    AutoMovieArchetypeSiegeEngine.Dimension
  > {
    const { detail, ...own } = params;
    const model = createSiegeEngineArchetype(own as IParams, seed);
    const boxed: boolean = model.parts.some(({ id }) => id === "counterweight");
    return dressModel(model, detail, SIEGE_ENGINE_DRESS, () =>
      drawSiegeEngine(boxed),
    );
  }

  /**
   * The kinds:
   *
   * - `trebuchet`: a counterweight trebuchet.
   * - `mangonel`: a mangonel, a traction trebuchet pulled by a crew.
   */
  export type Kind = "trebuchet" | "mangonel";

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = SIEGE_ENGINE_KINDS;

  /**
   * The affordance ids:
   *
   * - `arm`: the throwing arm's hinge on its axle, a positive travel raising the
   *   long end, its reverse cocking it down.
   * - `counterweight`: a trebuchet's hanging box on its pin at the short end,
   *   turning against the arm so it hangs plumb.
   * - `sling`: of a hung sling, its hinge at the arm's tip, a positive travel
   *   raising the pouch and a reverse letting it down, without a stop.
   * - `pouch`: where the stone sits, facing up; it rides the arm, or the sling
   *   where it hangs.
   * - `pin`: the release pin the crew pulls; home, it holds the cocked arm.
   * - `winch`: the windlass at the posts' foot, turning by its ratio as the arm
   *   is wound down, and at rest once the pin is drawn.
   * - `frame`: the base the crew stands on.
   */
  export type Affordance =
    | "arm"
    | "counterweight"
    | "sling"
    | "pouch"
    | "pin"
    | "winch"
    | "frame";

  /**
   * The dimensions, metres unless stated:
   *
   * - `armLength`: the arm's long end from the axle; `shortArm`: its short end.
   * - `armMass`, `counterweight`, `projectile`: the beam's, the hanging box's
   *   (or, for a mangonel, the weight that pulls as hard as its crew) and the
   *   stone's, kilograms. A throw reads the crew's pull and the stone, which are
   *   no parts of the engine.
   * - `axleHeight`: the axle above the ground; `frameWidth`: across both posts.
   * - `cocked`: how far the long end is drawn down from level, degrees; `reach`:
   *   how far it rises past level, derived: through its rest, straight up, and
   *   as far again; `release`: the arm's travel at which the stone leaves,
   *   degrees, set by how the hook is bent.
   * - `upright`: what `cocked` leaves of a right angle, degrees, and `tipDrop`:
   *   how far the cocked tip lies below the axle; both derived.
   * - `post`, `beam`: the sides of the square posts and of the base's timber.
   * - `boxSide`: the cubic box that pulls the arm.
   * - `buttDiameter`, `tipDiameter`: the arm from its short end to the axle and
   *   at the end of its long arm; `axleDiameter`: the axle and the box's pin.
   * - `pinDiameter`, `pinLength`, `pinTravel`: the release rod, its hold and its
   *   slide.
   * - `winchHeight`: the windlass's axis above the ground; `drumDiameter`: its
   *   drum; `winchRadius`: its crank; `crankGrip`: the crank's handle;
   *   `winchRatio`: its turns per turn of the arm.
   * - `pouchWidth`, `pouchDepth`, `pouchWall`: the square cradle outside, the
   *   height of its sides and the thickness of floor and sides.
   * - `cordDiameter`: the slings' cords.
   * - `slingLength`: of a hung sling, from the arm's tip to the pouch's middle;
   *   `hookLength`, `hookAngle`: the hook it hangs on and how far that bends
   *   forward from the arm, degrees.
   * - `mass`: the whole engine, kilograms.
   */
  export type Dimension =
    | "armLength"
    | "shortArm"
    | "armMass"
    | "counterweight"
    | "projectile"
    | "axleHeight"
    | "frameWidth"
    | "cocked"
    | "reach"
    | "release"
    | "upright"
    | "tipDrop"
    | "post"
    | "beam"
    | "boxSide"
    | "buttDiameter"
    | "tipDiameter"
    | "axleDiameter"
    | "pinDiameter"
    | "pinLength"
    | "pinTravel"
    | "winchHeight"
    | "drumDiameter"
    | "winchRadius"
    | "crankGrip"
    | "winchRatio"
    | "pouchWidth"
    | "pouchDepth"
    | "pouchWall"
    | "cordDiameter"
    | "slingLength"
    | "hookLength"
    | "hookAngle"
    | "mass";

  /**
   * How the pouch is joined to the arm: `folded` onto its tip, or `hung` beyond
   * it on cords that turn about the tip.
   */
  export type Sling = "folded" | "hung";

  /** What pulls the short arm down: a weight in a hanging box or a crew. */
  export type Pull = "box" | "crew";

  /** The sizes the author measures of every engine. */
  export type Measure =
    | "release"
    | "armMass"
    | "frameWidth"
    | "winchRadius"
    | "winchRatio"
    | "mass";

  /**
   * The parts that have a color of their own:
   *
   * - `wood`: the frame, the arm, the axle, the trestle and the windlass's drum.
   * - `iron`: the box and its pin, the release rod, the crank and the hook.
   * - `cord`: the slings and the cradle.
   */
  export type Colored = "wood" | "iron" | "cord";

  /** The authored colors of an engine whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = SIEGE_ENGINE_COLORS;

  /** Each dimension's unit. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = SIEGE_ENGINE_UNITS;

  /**
   * The parameters: the kind, the measures, and any other size in place of the
   * reference or of the law that follows the arm. One that a crew pulls also states
   * `counterweight` and a mangonel `cocked`, and a hung sling its `slingLength`.
   */
  export interface IParams
    extends
      Record<Measure, number>,
      Partial<Record<Exclude<Dimension, Measure>, number>>,
      AutoMovieArchetypeDetail.IOptions {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Which engine. */
    kind: Kind;

    /** What pulls the arm; a trebuchet's `box`, a mangonel's `crew` when absent. */
    pull?: Pull;

    /** How the pouch is joined to the arm; `folded` when absent. */
    sling?: Sling;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** The model's id, unique in a scene; `siegeEngine` when absent. */
    id?: string;
  }

  /** What a size is, by kind, where the author states none. */
  export const REFERENCE: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, number>>>>
  > = {
    trebuchet: {
      ...SIEGE_ENGINE_REFERENCE.trebuchet,
      release: 70,
      armMass: 450,
      frameWidth: 2,
      winchRadius: 0.4,
      winchRatio: 15,
      mass: 6000,
    },
    mangonel: {
      ...SIEGE_ENGINE_REFERENCE.mangonel,
      counterweight: 500,
      cocked: 0,
      release: 60,
      armMass: 60,
      frameWidth: 3.6576,
      winchRadius: 0.4,
      winchRatio: 15,
      mass: 450,
    },
  };

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Pure declarative part parameters for a trebuchet or mangonel stage engine. */
  export interface IPartParams
    extends Readonly<
      Partial<
        Record<
          Exclude<
            Dimension,
            | "mass"
            | "armMass"
            | "counterweight"
            | "pinDiameter"
            | "pinTravel"
            | "cocked"
            | "winchRatio"
            | "hookAngle"
            | "reach"
            | "release"
            | "upright"
            | "tipDrop"
            | "projectile"
          >,
          PartMeasure
        >
      >
    > {
    /** Siege engine kind; defaults to `"trebuchet"`. */
    readonly kind?: Kind;

    /** Pull arrangement (`"box"` counterweight or `"crew"` traction); defaults by kind. */
    readonly pull?: Pull;

    /**
     * A folded sling stays on the arm and ignores its length. A hung sling turns on a hinge
     * and defaults to 3 m. Without a state, supplying a length hangs the sling.
     */
    readonly sling?: Sling;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Measured throwing arm mass in kilograms. */
    readonly armMass?: number;

    /** Measured counterweight box mass in kilograms. */
    readonly counterweight?: number;

    /** Release pin diameter in metres. */
    readonly pinDiameter?: number;

    /** Release pin slide travel in metres. */
    readonly pinTravel?: number;

    /** Cocked angle below level in degrees. */
    readonly cocked?: number;

    /** Windlass turns per turn of the arm. */
    readonly winchRatio?: number;

    /** Release hook bend angle in degrees. */
    readonly hookAngle?: number;

    /** Whole engine mass in kilograms. */
    readonly kg?: number;

    /** Alias for {@link kg}, whole engine mass in kilograms. */
    readonly totalKg?: number;
  }

  /** Declare a pure reusable siege engine assembly with `arm`, `counterweight`, `pin`, `winch` and optional `sling`. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareSiegeEnginePart({
      ...params,
      ...(params.kg === undefined && params.totalKg !== undefined
        ? { kg: params.totalKg }
        : {}),
      ...(params.sling === "hung" && params.slingLength === undefined
        ? { slingLength: 3 }
        : {}),
    });
  }
}
