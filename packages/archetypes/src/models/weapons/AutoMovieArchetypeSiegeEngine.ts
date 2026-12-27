import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { scaled } from "../../internal/authored-measures/scaled";
import { PART_FRAMES } from "../../internal/part-templates/PART_FRAMES";
import { declareArticulatedPart } from "../../internal/part-templates/declareArticulatedPart";
import { declareSolidPart } from "../../internal/part-templates/declareSolidPart";
import { partFrame } from "../../internal/part-templates/partFrame";
import { partPort } from "../../internal/part-templates/partPort";
import { AutoMovieArchetypePart as Part } from "../core/AutoMovieArchetypePart";

import { dressModel } from "../../internal/detail-forms/dressModel";
import { SIEGE_ENGINE_COLORS } from "../../internal/siege-geometry/SIEGE_ENGINE_COLORS";
import { SIEGE_ENGINE_DRESS } from "../../internal/siege-geometry/SIEGE_ENGINE_DRESS";
import { SIEGE_ENGINE_REFERENCE } from "../../internal/siege-geometry/SIEGE_ENGINE_REFERENCE";
import { createSiegeEngineArchetype } from "../../internal/siege-geometry/createSiegeEngineArchetype";
import { drawSiegeEngine } from "../../internal/siege-geometry/drawSiegeEngine";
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
  export interface IPartParams {
    /** Siege engine kind; defaults to `"trebuchet"`. */
    readonly kind?: Kind;

    /** Pull arrangement (`"box"` counterweight or `"crew"` traction); defaults by kind. */
    readonly pull?: "box" | "crew";

    /** Sling state (`"folded"` on arm or `"hung"` hinged); defaults to `"folded"`. */
    readonly sling?: "folded" | "hung";

    /** Throwing arm long-end length in metres; defaults to `5.5`. */
    readonly armLength?: PartMeasure;

    /** Frame width in metres; defaults to `2.0`. */
    readonly frameWidth?: PartMeasure;

    /** Axle height above base in metres; defaults to `3.6`. */
    readonly axleHeight?: PartMeasure;

    /** Measured throwing arm mass in kilograms; defaults to `450`. */
    readonly armKg?: PartMeasure;

    /** Measured counterweight box mass in kilograms; defaults to `3000`. */
    readonly counterweightKg?: PartMeasure;

    /** Optional assembly total mass budget in kilograms. */
    readonly totalKg?: number;
  }

  /** Declare a pure reusable siege engine assembly with `arm`, `counterweight`, `pin`, `winch` and optional `sling`. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    const kind: Kind = params.kind ?? "trebuchet";
    const pull: "box" | "crew" = params.pull ?? (kind === "trebuchet" ? "box" : "crew");
    const slingMode: "folded" | "hung" = params.sling ?? "folded";
    const armLength: PartMeasure = params.armLength ?? 5.5;
    const frameWidth: PartMeasure = params.frameWidth ?? 2.0;
    const axleHeight: PartMeasure = params.axleHeight ?? 3.6;

    const frame: IAutoMoviePartLeaf = declareSolidPart({
      shape: { type: "box", width: frameWidth, height: axleHeight, depth: scaled(1.4, frameWidth) },
      material: "wood",
      weight: { type: "allocated", share: 1 },
      ports: {
        base: partPort([0, scaled(-0.5, axleHeight), 0], "base"),
        axle: partPort([0, scaled(0.5, axleHeight), 0], "support", PART_FRAMES.Y_TO_POS_X),
        pinGuide: partPort([0, 0, scaled(0.7, frameWidth)], "support", PART_FRAMES.Y_TO_POS_Z),
        winchAxis: partPort([0, scaled(-0.2, axleHeight), scaled(-0.5, frameWidth)], "support", PART_FRAMES.Y_TO_POS_X),
      },
      sites: {
        frame: {
          frame: partFrame([0, scaled(-0.5, axleHeight), 0]),
          surface: { type: "rectangle", width: frameWidth, depth: scaled(1.4, frameWidth) },
        },
      },
    });

    const arm: IAutoMoviePartLeaf = declareSolidPart({
      shape: { type: "box", width: 0.24, height: 0.24, depth: armLength },
      material: "wood",
      weight: { type: "measured", kg: params.armKg ?? 450 },
      ports: {
        axle: partPort([0, 0, scaled(-0.3, armLength)], "base", PART_FRAMES.Y_TO_POS_X),
        shortEnd: partPort([0, 0, scaled(-0.5, armLength)], "support", PART_FRAMES.Y_TO_POS_X),
        longTip: partPort([0, 0, scaled(0.5, armLength)], "support", PART_FRAMES.Y_TO_POS_X),
      },
      sites: {
        pouch: {
          frame: partFrame([0, 0.12, scaled(0.5, armLength)]),
          surface: { type: "rectangle", width: 0.4, depth: 0.4 },
        },
      },
    });

    const pin: IAutoMoviePartLeaf = declareSolidPart({
      shape: { type: "tube", stations: [{ y: 0, outer: 0.025, inner: 0 }, { y: 0.4, outer: 0.025, inner: 0 }] },
      material: "iron",
      weight: { type: "measured", kg: 5 },
      ports: { guide: partPort([0, 0, 0], "base", PART_FRAMES.Y_TO_POS_Z) },
    });

    const winch: IAutoMoviePartLeaf = declareSolidPart({
      shape: { type: "tube", stations: [{ y: 0, outer: 0.18, inner: 0 }, { y: frameWidth, outer: 0.18, inner: 0 }] },
      material: "wood",
      weight: { type: "measured", kg: 40 },
      ports: { axis: partPort([0, scaled(0.5, frameWidth), 0], "base", PART_FRAMES.Y_TO_POS_X) },
    });

    const parts: Record<string, IAutoMoviePartLeaf> = { frame, arm, pin, winch };
    const joins: Record<string, IAutoMoviePartAxis> = {
      arm: Part.hinge(Part.ref("frame", "axle"), Part.ref("arm", "axle"), [-60, 120]),
      pin: Part.slide(Part.ref("frame", "pinGuide"), Part.ref("pin", "guide"), [0, 0.25]),
      winch: Part.hinge(Part.ref("frame", "winchAxis"), Part.ref("winch", "axis"), "endless"),
    };
    const controls: Record<string, { readonly joint: string }> = {
      arm: { joint: "arm" },
      pin: { joint: "pin" },
      winch: { joint: "winch" },
    };

    if (pull === "box") {
      parts["counterweight"] = declareSolidPart({
        shape: { type: "box", width: 1.1, height: 1.1, depth: 1.1 },
        material: "wood",
        weight: { type: "measured", kg: params.counterweightKg ?? 3000 },
        ports: { pivot: partPort([0, 0.55, 0], "base", PART_FRAMES.Y_TO_POS_X) },
      });
      joins["counterweight"] = Part.hinge(
        Part.ref("arm", "shortEnd"),
        Part.ref("counterweight", "pivot"),
        [-120, 60],
        { drive: "follower" },
      );
      controls["counterweight"] = { joint: "counterweight" };
    }

    if (slingMode === "hung") {
      parts["sling"] = declareSolidPart({
        shape: { type: "box", width: 0.4, height: 0.06, depth: 0.4 },
        material: "leather",
        weight: { type: "measured", kg: 6 },
        ports: { pivot: partPort([0, 0, -0.6], "base", PART_FRAMES.Y_TO_POS_X) },
        sites: { pouch: { frame: partFrame([0, 0.03, 0]), surface: { type: "rectangle", width: 0.4, depth: 0.4 } } },
      });
      joins["sling"] = Part.hinge(Part.ref("arm", "longTip"), Part.ref("sling", "pivot"), "endless");
      controls["sling"] = { joint: "sling" };
    }

    return declareArticulatedPart({
      base: "frame",
      parts,
      joins,
      ports: { base: Part.ref("frame", "base") },
      controls,
      sites: {
        frame: Part.ref("frame", "frame"),
        pouch: slingMode === "hung" ? Part.ref("sling", "pouch") : Part.ref("arm", "pouch"),
      },
      ...(params.totalKg !== undefined ? { totalKg: params.totalKg } : {}),
    });
  }
}
