import type {
  IAutoMovieMotionGround,
  IAutoMovieMotionPreparationSuccess,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
  IAutoMovieWorldGroundSample,
} from "@automovie/interface";

import { AutoMovieEngineFilmTolerance } from "../constants/AutoMovieEngineFilmTolerance";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEnginePhysicalProp } from "../physics/AutoMovieEnginePhysicalProp";

import type { IAutoMovieEngineRefusal } from "./IAutoMovieEngineRefusal";
import { refuseKernel } from "./internal/refuseKernel";
import { spatialFrame } from "./internal/spatial/spatialFrame";

/**
 * Admit a sole against a terrain patch and prepare its slip.
 */
export namespace AutoMovieEngineMotionFoothold {
  /** A sole looking for a place. */
  export interface IProps {
    /** The wanted place, world metres; only `x` and `z` are read. */
    near: IAutoMovieVector3;

    /** Degrees about +Y from +Z toward +X the sole points. */
    heading: number;

    /** The sole's points in its frame, metres, +Y up, at least three. */
    sole: readonly IAutoMovieVector3[];

    /** The ground. */
    ground: IAutoMovieMotionGround;

    /** Requested relocation radius in metres. Only the requested point is evaluated. */
    radius: number;

    /** The steepest slope it stands on, degrees; 45 when absent. */
    slope?: number;

    /** Greatest vertical clearance in metres. Defaults to the film contact tolerance. */
    gap?: number;

    /** The sole's friction, dimensionless; the ground's when absent. */
    friction?: number;

    /** Occupied points, measured in plan against the sole's local Z extent. */
    taken?: readonly IAutoMovieVector3[];
  }

  /** A foothold. */
  export interface IFoothold {
    /** The sole's origin, world metres. */
    position: IAutoMovieVector3;

    /** The sole's attitude, +Y along the ground's normal. */
    rotation: IAutoMovieQuaternion;

    /** The ground's normal, unit. */
    normal: IAutoMovieVector3;

    /** The slope, degrees. */
    slope: number;

    /** Each sole point's gap to the ground, metres, negative inside. */
    gaps: number[];

    /** Plan metres moved from the wanted place. */
    moved: number;

    /** The friction the slope asks, dimensionless. */
    demand: number;

    /** Whether the demand passes the friction, so the foot slips. */
    slips: boolean;
  }

  /** A foot's slide down a slope it cannot hold. */
  export interface ISlide {
    /** The foothold that slips. */
    foothold: IFoothold;

    /** The sliding friction, dimensionless, not negative. */
    friction: number;

    /** Its velocity then, metres per second, along the ground. */
    velocity: IAutoMovieVector3;

    /** Seconds until it is lifted or caught, positive. */
    duration: number;
  }

  /** Why a foothold is refused. */
  export type RefusalKind =
    | "sole"
    | "radius"
    | "normal"
    | "slope"
    | "gap"
    | "taken"
    | "search";

  /**
   * Admit the requested point as the sole's origin.
   *
   * Requires an upward normal. The sole keeps its plan heading. Clearances
   * are vertical and penetration is bounded by the film's rigid tolerance.
   * Unknown friction keeps the contact planted. If the point fails and
   * `radius` is positive, `search` requests an explicit alternative point.
   *
   * TOWR d6c6787aba07, `towr/include/towr/terrain/height_map.h` (BSD-3),
   * supplies the height, normal and friction queries. Ozz-animation 744eb9d,
   * `samples/foot_ik/sample_foot_ik.cc` (MIT), supplies `RaycastLegs` and
   * `ApplyAnkleAimIK` for placing at a hit and aligning to its normal.
   *
   * @param props The sole, the wanted place and the ground.
   * @returns The foothold or the failed admission condition.
   */
  export function find(
    props: IProps,
  ):
    | IAutoMovieMotionPreparationSuccess<IFoothold>
    | IAutoMovieEngineRefusal<RefusalKind> {
    const { radius, sole }: IProps = props;
    if (sole.length < 3)
      return refuseKernel(
        "sole",
        "sole",
        sole.length,
        "give at least three sole points",
        { minimum: 3, unit: "" },
      );
    if (radius < 0)
      return refuseKernel(
        "radius",
        "radius",
        radius,
        "use a nonnegative radius",
        { minimum: 0, unit: "m" },
      );
    const result: ReturnType<typeof fitAtPoint> = fitAtPoint(props);
    if (result.success || radius === 0) return result;
    return refuseKernel(
      "search",
      "radius",
      radius,
      `the requested point failed ${result.type}; give another point explicitly`,
    );
  }

  /**
   * Slides a foot that does not hold, until it is lifted.
   *
   * A holding foothold stays still. The reader holds either endpoint beyond
   * the window. The slide owner admits the tangential velocity and friction.
   *
   * Follows Coulomb sliding as `AutoMovieEnginePhysicalProp.slide` reads it, on
   * the plane of towr d6c6787, `height_map.h`, BSD-3.
   *
   * @param props The foothold and the slip.
   * @returns A reader of world metres by seconds since slip onset, or a refusal.
   */
  export function prepareSlide(
    props: ISlide,
  ):
    | IAutoMovieMotionPreparationSuccess<(t: number) => IAutoMovieVector3>
    | IAutoMovieEngineRefusal<
        AutoMovieEnginePhysicalProp.RefusalKind | "duration"
      > {
    const { foothold, duration, friction, velocity }: ISlide = props;
    if (duration <= 0)
      return refuseKernel(
        "duration",
        "duration",
        duration,
        "give a positive slip duration",
      );
    const position: IAutoMovieVector3 = { ...foothold.position };
    if (!foothold.slips)
      return {
        success: true,
        value: (): IAutoMovieVector3 => ({ ...position }),
      };
    const slide: ReturnType<typeof AutoMovieEnginePhysicalProp.slide> =
      AutoMovieEnginePhysicalProp.slide({
        from: { position, rotation: { ...foothold.rotation } },
        surface: {
          point: position,
          normal: { ...foothold.normal },
          friction,
          resistance: 0,
        },
        velocity: { ...velocity },
        start: 0,
        end: duration,
      });
    if (!slide.success) return slide;
    const at: AutoMovieEnginePhysicalProp.ISlidePlan["at"] = slide.value.at;
    const end: IAutoMovieVector3 = at(duration).transform.position;
    return {
      success: true,
      value: (t: number): IAutoMovieVector3 =>
        t <= 0
          ? { ...position }
          : t >= duration
            ? { ...end }
            : at(t).transform.position,
    };
  }
}

/** Place a sole at the terrain hit, then evaluate its support and clearance. */
function fitAtPoint(
  props: AutoMovieEngineMotionFoothold.IProps,
):
  | IAutoMovieMotionPreparationSuccess<AutoMovieEngineMotionFoothold.IFoothold>
  | IAutoMovieEngineRefusal<AutoMovieEngineMotionFoothold.RefusalKind> {
  const {
    ground,
    near: { x, z },
    sole,
  }: AutoMovieEngineMotionFoothold.IProps = props;
  const support: IAutoMovieWorldGroundSample | undefined = ground.sample?.(
    x,
    z,
  );
  const direction: IAutoMovieVector3 | null | undefined =
    support === undefined ? ground.normal?.(x, z) : support.normal;
  if (direction == null || direction.y <= 0)
    return refuseKernel(
      "normal",
      "near",
      direction?.y ?? 0,
      "give a terrain point with an upward support normal",
    );
  const normal: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(direction);
  const demand: number = Math.hypot(normal.x, normal.z) / normal.y;
  const slope: number = Math.atan(demand) * (180 / Math.PI);
  const steepest: number = props.slope ?? 45;
  if (slope > steepest)
    return refuseKernel("slope", "near", slope, "choose a shallower support", {
      maximum: steepest,
      unit: "deg",
    });
  const position: IAutoMovieVector3 = {
    x,
    y: support?.height ?? ground.height(x, z),
    z,
  };
  const rotation: IAutoMovieQuaternion = spatialFrame.prepareOnPlane(
    (props.heading / 180) * Math.PI,
  )(normal);
  const gaps: number[] = [];
  const clearance: number = props.gap ?? AutoMovieEngineFilmTolerance.SITE;
  const penetration: number = -AutoMovieEngineFilmTolerance.RIGID;
  let toe: number = -Infinity;
  let heel: number = Infinity;
  for (const vertex of sole) {
    const point: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      position,
      AutoMovieEngineQuaternion.rotateVector(rotation, vertex),
    );
    const groundHeight: number =
      point.x === x && point.z === z
        ? position.y
        : ground.height(point.x, point.z);
    const gap: number = point.y - groundHeight;
    if (gap < penetration || gap > clearance)
      return refuseKernel(
        "gap",
        "near",
        gap,
        "choose a point with clearance under the whole sole",
        { minimum: penetration, maximum: clearance, unit: "m" },
      );
    gaps.push(gap);
    toe = Math.max(toe, vertex.z);
    heel = Math.min(heel, vertex.z);
  }
  const length: number = toe - heel;
  for (const point of props.taken ?? []) {
    const separation: number = AutoMovieEngineVector3.horizontalDistance(
      position,
      point,
    );
    if (separation < length)
      return refuseKernel(
        "taken",
        "near",
        separation,
        "keep a sole length from occupied points",
        { minimum: length, unit: "m" },
      );
  }
  const friction: number =
    props.friction ?? ground.friction?.(x, z) ?? Infinity;
  return {
    success: true,
    value: {
      position,
      rotation,
      normal,
      slope,
      gaps,
      moved: 0,
      demand,
      slips: demand > friction,
    },
  };
}
