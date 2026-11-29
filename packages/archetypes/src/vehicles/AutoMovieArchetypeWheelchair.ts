import type {
  AutoMovieHumanSide,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeCourse } from "../core/AutoMovieArchetypeCourse";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeRide } from "../core/AutoMovieArchetypeRide";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { WheelchairRecipe } from "./internal/WheelchairRecipe";
import { createWheelchair as createWheelchairImplementation } from "./internal/createWheelchair";
import { handrimContacts as handrimContactsImplementation } from "./internal/handrimContacts";
import { rideWheelchair } from "./internal/rideWheelchair";
import { wheelchairHandrimFrame as wheelchairHandrimFrameImplementation } from "./internal/wheelchairHandrimFrame";

/** Public operations for Auto Movie Archetype Wheelchair. */
export namespace AutoMovieArchetypeWheelchair {
  /**
   * A manual wheelchair: a self-propelled chair on large rear wheels with
   * handrims, or an attendant-propelled transport chair on small ones, each
   * with its seat, back, armrests, footplates and push handles.
   *
   * The chair stands on its wheels with the middle of its rear axle over the
   * origin's line and its seat's front toward `+Z`: the origin is on the floor
   * under the middle of the seat's rear edge. Its outline reads as a wheelchair
   * by the parts a diffusion model needs: the two big rear wheels standing at
   * the overall width, the small front casters, the seat and its reclined back,
   * the armrests and the push handles rising behind. Each rear wheel spins on a
   * `knob` about its axle, and a self-propelled chair's handrim, the `wheel` a
   * hand turns, rides it, so a hand on the rim goes round with the wheel;
   * `AutoMovieArchetypeWheelchair.ride` turns the wheels by the distance.
   *
   * Stage a seated push and release with
   * `AutoMovieArchetypeWheelchair.handrimFrame` and `HumanHandrimStroke` on a
   * course authored through `AutoMovieArchetypeWheelchair.ride`. A pushing
   * attendant holds the handles with `HumanRide`'s hands or a carry.
   *
   * @param params The kind, its read model and any dimension the author fixes
   *   inside its model's ranges.
   * @param seed The seed that picks the model and draws the footrest's reach
   *   and any overall length its row gives as a range; absent, the first model
   *   and each range's middle.
   * @returns The wheelchair.
   * @throws {AutoMovieArchetypeRefusal} For a fixed dimension outside its
   *   model's range, or a model the kind does not offer.
   */
  export function create(
    params?: AutoMovieArchetypeWheelchair.IParams,
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeWheelchair.Affordance,
    AutoMovieArchetypeWheelchair.Dimension
  > {
    return createWheelchairImplementation(params, seed);
  }

  /**
   * The kinds:
   *
   * - `selfPropelled`: a self-propelled chair on 24-inch rear wheels with
   *   handrims.
   * - `transport`: a transport chair on 14-inch rear wheels, pushed by an
   *   attendant.
   */
  export type Kind = "selfPropelled" | "transport";

  /** Every kind. */
  export const KINDS: readonly Kind[] = WheelchairRecipe.KINDS;

  /**
   * A footplate's fore-and-aft depth as drawn, metres: a construction estimate
   * no act reads, the plate's `pedal` affordance stating no depth.
   */
  export const PLATE: number = WheelchairRecipe.PLATE;

  /**
   * The seat plane's tilt from level, degrees: 6 on every model of the maker's
   * sheet (Karma Medical 2025 manual wheelchair specification, p. 66).
   */
  export const SEAT_PLANE: number = WheelchairRecipe.SEAT_PLANE;

  /**
   * A handrim's diameter, metres: the 540 mm bead-seat size of a 24-inch
   * wheelchair wheel, the code handrims are sold under (New Mobility's handrim
   * guide, https://newmobility.com/gear-guide-handrims), seen in search results
   * only; provisional.
   */
  export const RIM: number = WheelchairRecipe.RIM;

  /**
   * The affordance ids:
   *
   * - `seat`: the seat's front edge, facing forward.
   * - `leftHandle`, `rightHandle`: the push handles behind the back.
   * - `leftArm`, `rightArm`: the armrests, pressed on to rise or held.
   * - `leftFootplate`, `rightFootplate`: the footplates.
   * - `leftSpin`, `rightSpin`: each rear wheel's roll about its axle, a positive
   *   travel rolling it forward.
   * - `leftRim`, `rightRim`: a self-propelled chair's handrims, riding their
   *   wheels; a transport chair has none.
   */
  export type Affordance =
    | "seat"
    | "leftHandle"
    | "rightHandle"
    | "leftArm"
    | "rightArm"
    | "leftFootplate"
    | "rightFootplate"
    | "leftSpin"
    | "rightSpin"
    | "leftRim"
    | "rightRim";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `seatWidth`, `seatDepth`: the seat's nominal width and depth.
   * - `seatHeight`: the seat surface's height at its front edge.
   * - `backHeight`: the backrest's height; `backAngle` its recline from upright,
   *   degrees.
   * - `armHeight`: the armrests above the seat.
   * - `footDrop`: the footplates below the seat.
   * - `wheelDiameter`, `casterDiameter`: the rear wheels and the front casters.
   * - `length`, `width`, `height`: the overall sizes, the width across the rear
   *   wheels and the height at the push handles.
   * - `mass`: the total mass, kilograms.
   */
  export type Dimension =
    | "seatWidth"
    | "seatDepth"
    | "seatHeight"
    | "backHeight"
    | "backAngle"
    | "armHeight"
    | "footDrop"
    | "wheelDiameter"
    | "casterDiameter"
    | "length"
    | "width"
    | "height"
    | "mass";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = WheelchairRecipe.UNITS;

  /**
   * The parameters: the kind, its read model, and any free dimension fixed to a
   * value inside its model's range.
   */
  export type IParams = ISelfPropelledParams | ITransportParams;

  /** A self-propelled chair, the default kind, with one of its read models. */
  export interface ISelfPropelledParams extends ISharedParams {
    /** Which kind; self-propelled when absent. */
    kind?: "selfPropelled";

    /** Which read model of the kind (`MODELS`); drawn from the seed when absent. */
    model?: IKindModels["selfPropelled"];
  }

  /** A transport chair with one of its read models. */
  export interface ITransportParams extends ISharedParams {
    /** Which kind. */
    kind: "transport";

    /** Which read model of the kind (`MODELS`); drawn from the seed when absent. */
    model?: IKindModels["transport"];
  }

  /**
   * The read model names each kind offers: every series, seat width in
   * millimetres and caster in inches that `WHEELCHAIR_SHEET.ROWS` lists for
   * it.
   */
  export interface IKindModels {
    /** The self-propelled series, seat widths and casters the sheet lists. */
    selfPropelled:
      | "ergo3-410-7"
      | "ergo3-460-7"
      | "ergo3-510-7"
      | "ergo2-410-7"
      | "ergo2-460-7"
      | "ergo2-510-7"
      | "sErgo125-400-7"
      | "sErgo125-450-7"
      | "sErgo125-500-7"
      | "sErgo115-400-7"
      | "sErgo115-450-7"
      | "sErgo115-500-7";

    /** The transport series, seat widths and casters the sheet lists. */
    transport:
      | "ergo3-410-6"
      | "ergo3-460-6"
      | "ergo3-510-6"
      | "ergo3-410-7"
      | "ergo3-460-7"
      | "ergo3-510-7"
      | "ergo2-410-6"
      | "ergo2-460-6"
      | "ergo2-510-6"
      | "ergo2-410-7"
      | "ergo2-460-7"
      | "ergo2-510-7"
      | "sErgo125-400-7"
      | "sErgo125-450-7"
      | "sErgo125-500-7"
      | "sErgo115-400-7"
      | "sErgo115-450-7"
      | "sErgo115-500-7";
  }

  /**
   * A read model's name: its series, seat width in millimetres and, on 14-inch
   * wheels, its caster in inches, such as `ergo3-460-7`.
   */
  export type Model = IKindModels[Kind];

  /**
   * Each kind's read models whole, from `WHEELCHAIR_SHEET.ROWS`: every figure a
   * row gives for one seat width, converted to metres. The table is generated
   * from the sheet, so its keys are the names `IKindModels` lists.
   */
  export const MODELS: Readonly<
    Record<
      Kind,
      Readonly<Record<string, Readonly<Partial<Record<Dimension, number>>>>>
    >
  > = WheelchairRecipe.MODELS;

  /**
   * The ranges one model's row states inside it: the footrest's reach, and the
   * overall length where a row gives one.
   *
   * @param kind The kind.
   * @param model The model's name.
   * @returns The bands.
   */
  export function ranges(
    kind: Kind,
    model: Model,
  ): Readonly<Partial<Record<Dimension, IAutoMovieArchetypeBand>>> {
    return WheelchairRecipe.ranges(kind, model);
  }

  /**
   * A wheelchair moved along a course with its rear wheels rolling with the
   * distance.
   *
   * @param chair The wheelchair.
   * @param course The course its root follows, or its plan.
   * @returns The ride with the course's instants.
   * @throws {AutoMovieArchetypeRefusal} As `AutoMovieArchetypeRide.along` does
   *   for a malformed course.
   */
  export function ride(
    chair: AutoMovieArchetype<Affordance, Dimension>,
    course: AutoMovieArchetypeCourse.ICourse | AutoMovieArchetypeCourse.IPlan,
  ): AutoMovieArchetypeRide.IRide<Affordance, Dimension> {
    return rideWheelchair(chair, course);
  }

  /**
   * Adapt the wheelchair ride's contact reader for one scripted handrim stroke.
   * At the catch, select the material point at the authored angle from chair
   * up, positive toward the front. At each sample, carry the same point on the
   * rotating wheel. Other affordances pass through.
   *
   * Pass the returned reader as the contact callback of
   * `AutoMovieMotionHumanObject.prop`, translating film seconds into ride
   * seconds if the course starts later.
   *
   * @param ride The wheelchair ride whose placement and rotation are sampled.
   * @param catchAt Seconds on the ride clock when the hand meets the rim.
   * @param degrees Angle at the catch, measured in chair coordinates.
   * @returns A reader yielding a rim point with radial +Y and tangential +X.
   * @throws {RangeError} When catch time or angle is outside the ride domain.
   */
  export function handrimFrame(
    ride: ReturnType<typeof AutoMovieArchetypeWheelchair.ride>,
    catchAt: number,
    degrees: number,
  ): ReturnType<typeof wheelchairHandrimFrameImplementation> {
    return wheelchairHandrimFrameImplementation(ride, catchAt, degrees);
  }

  /**
   * One material point selected for a closed interval on the ride clock. Two
   * intervals on the same rim cannot share an endpoint.
   */
  export interface IHandrimHold {
    /** The second on the ride clock when the hand first meets the rim. */
    catchAt: number;
    /** The last contact second on the same clock; the hand may hold after rest. */
    releaseAt: number;
    /** The catch angle in degrees from chair up, positive toward its front. */
    degrees: number;
    /** The acting hand; omission selects both rims. */
    side?: AutoMovieHumanSide;
  }

  /**
   * Build a prop contact callback for successive strokes on one ride.
   *
   * @param ride The chair ride, using its placement clock.
   * @param holds Authored contact intervals, including their catch angles.
   * @returns A point reader that follows the selected rim point or usual frame.
   * @throws {AutoMovieArchetypeRefusal} For invalid holds or
   *   unavailable/overlapping rims.
   */
  export function handrimContacts(
    ride: ReturnType<typeof AutoMovieArchetypeWheelchair.ride>,
    holds: readonly IHandrimHold[],
  ): (
    id: AutoMovieArchetypeWheelchair.Affordance,
    seconds: number,
  ) => IAutoMovieTransform {
    return handrimContactsImplementation(ride, holds);
  }

  /**
   * The parameters both kinds of chair share: the id and an override for any
   * of the chair's dimensions, in that dimension's unit. An override out of its
   * band is refused, and each dimension left out comes from the chosen model
   * or is drawn from the seed.
   */
  interface ISharedParams extends Partial<Record<Dimension, number>> {
    /** The model's id, unique in a scene; `wheelchair` when absent. */
    id?: string;
  }
}
