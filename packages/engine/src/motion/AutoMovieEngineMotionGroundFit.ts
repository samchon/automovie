import type {
  IAutoMovieMotionGround,
  IAutoMovieMotionGroundFit,
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { spatialFrame } from "./internal/spatial/spatialFrame";

/**
 * Fit a world ground plane through support points and place a body on it.
 */
export namespace AutoMovieEngineMotionGroundFit {
  /**
   * Place `+Y` along a known surface normal while `+Z` keeps its plan heading.
   * A single contact can use this when the terrain provides its normal.
   *
   * @param heading World heading, degrees about `+Y` from `+Z` toward `+X`.
   * @param normal Finite upward world direction. Its length is immaterial.
   * @returns The world rotation of the surface frame.
   * @throws {RangeError} When the normal does not point up, or is too steep to
   *   set the frame.
   */
  export function orientation(
    heading: number,
    normal: IAutoMovieVector3,
  ): IAutoMovieQuaternion {
    const scale: number = Math.max(
      Math.abs(normal.x),
      Math.abs(normal.y),
      Math.abs(normal.z),
    );
    if (normal.y <= 0)
      throw new RangeError("A surface frame needs an upward normal");
    const x: number = normal.x / scale;
    const y: number = normal.y / scale;
    const z: number = normal.z / scale;
    const length: number = Math.hypot(x, y, z);
    const rotation: IAutoMovieQuaternion = spatialFrame.prepareOnPlane(
      (heading / 180) * Math.PI,
    )({ x: x / length, y: y / length, z: z / length });
    if (!Number.isFinite(rotation.w))
      throw new RangeError("The normal is too steep to set the surface frame");
    return rotation;
  }

  /**
   * The least-squares height plane `y = a + b x + c z` through world points.
   *
   * The plane passes through the points' centroid; its slopes solve the centred
   * 2 × 2 block of the 3 × 3 normal equations of the height residuals (the
   * centring eliminates `a` exactly and keeps the system well scaled far from
   * the origin). Three or more points in general position give the unique
   * plane, so four points on a common plane give it exactly. When the points'
   * plan positions are collinear, or nearly so, below a relative determinant of
   * `1e-12`, only the slope along their line is determined; the plane then
   * keeps that slope and is level across it, the fit two hooves of a trot
   * diagonal or a two-wheeler's tyre patches have. Points at a single plan
   * position give a level plane at their mean height.
   *
   * @param points World points, metres.
   * @returns The plane, or a refusal for no points.
   */
  export function plane(
    points: readonly IAutoMovieVector3[],
  ):
    | IAutoMovieMotionGroundFit.ISuccess<IAutoMovieMotionGroundFit.IPlane>
    | IAutoMovieMotionGroundFit.IFailure {
    if (points.length === 0)
      return { success: false, reason: "no support point carries the plane" };
    let cx: number = 0;
    let cy: number = 0;
    let cz: number = 0;
    for (const p of points) {
      cx += p.x;
      cy += p.y;
      cz += p.z;
    }
    cx /= points.length;
    cy /= points.length;
    cz /= points.length;
    let xx: number = 0;
    let xz: number = 0;
    let zz: number = 0;
    let xy: number = 0;
    let zy: number = 0;
    for (const p of points) {
      const dx: number = p.x - cx;
      const dy: number = p.y - cy;
      const dz: number = p.z - cz;
      xx += dx * dx;
      xz += dx * dz;
      zz += dz * dz;
      xy += dx * dy;
      zy += dz * dy;
    }
    const spread: number = xx + zz;
    const determinant: number = xx * zz - xz * xz;
    let sx: number = 0;
    let sz: number = 0;
    if (determinant > COLLINEAR * spread * spread) {
      sx = (xy * zz - zy * xz) / determinant;
      sz = (zy * xx - xy * xz) / determinant;
    } else if (spread > 0) {
      // The plan positions lie on a line: its direction is the scatter
      // matrix's principal axis, read from its larger row.
      const ex: number = xx >= zz ? xx : xz;
      const ez: number = xx >= zz ? xz : zz;
      const norm: number = Math.hypot(ex, ez);
      const ux: number = ex / norm;
      const uz: number = ez / norm;
      const along: number =
        (xy * ux + zy * uz) / (xx * ux * ux + 2 * xz * ux * uz + zz * uz * uz);
      sx = along * ux;
      sz = along * uz;
    }
    const length: number = Math.hypot(sx, 1, sz);
    return {
      success: true,
      value: {
        point: { x: cx, y: cy, z: cz },
        normal: { x: -sx / length, y: 1 / length, z: -sz / length },
        slope: { x: sx, z: sz },
      },
    };
  }

  /**
   * Prepare the placement of a body on its support points.
   *
   * Fit the plane at the scaled, level positions of the support points. Keep
   * the centroid's world plan position and the body's heading when tilting.
   * Each residual is ground height minus placed point height in world metres,
   * in contact order.
   *
   * Preparation copies the local contacts and prepares their centroid in
   * linear time. A read applies the live scale to the centroid in constant
   * time and takes linear time to sample the ground, fit and report residuals.
   *
   * @param props The support points and the default ground.
   * @returns The reader of the level placement and optional live ground. It
   *   returns the placement, plane and residuals, or refuses no support point.
   */
  export function prepareFit(
    props: Omit<IAutoMovieMotionGroundFit.IProps, "placement">,
  ): FitReader<IAutoMovieMotionGroundFit.IFit> {
    return prepare(props, withResiduals);
  }

  /**
   * Prepare a body placement from one ground height per support point.
   *
   * Uses the same plane and centroid as {@link prepareFit}. Preparation and
   * each read take linear time in the support count.
   *
   * @param props The support points and default ground, level at `y = 0` when absent.
   * @returns The reader of the level placement and optional live ground. It
   *   returns the fitted placement or refuses empty support.
   */
  export function preparePlacement(
    props: Omit<IAutoMovieMotionGroundFit.IProps, "placement">,
  ): FitReader<Pick<IAutoMovieMotionGroundFit.IFit, "placement">> {
    return prepare(
      props,
      (
        placement: IAutoMovieTransform,
      ): Pick<IAutoMovieMotionGroundFit.IFit, "placement"> => ({ placement }),
    );
  }

  /** Fit the level contacts and finish the requested result. */
  function prepare<Value>(
    props: Omit<IAutoMovieMotionGroundFit.IProps, "placement">,
    finish: (
      placement: IAutoMovieTransform,
      plane: IAutoMovieMotionGroundFit.IPlane,
      ground: IAutoMovieMotionGround,
      contacts: readonly IAutoMovieVector3[],
    ) => Value,
  ): FitReader<Value> {
    const defaultGround: IAutoMovieMotionGround = props.ground ?? LEVEL;
    const contacts: IAutoMovieVector3[] = props.contacts.map(
      (contact: IAutoMovieVector3): IAutoMovieVector3 => ({ ...contact }),
    );
    const count: number = contacts.length;
    if (count === 0)
      return (): IAutoMovieMotionGroundFit.IFailure => ({
        success: false,
        reason: "no support point carries the plane",
      });
    const headroom: number = 2 ** Math.ceil(Math.log2(count + 1));
    const centroidX: ICentroidAxis = prepareCentroidAxis(
      contacts,
      "x",
      headroom,
    );
    const centroidY: ICentroidAxis = prepareCentroidAxis(
      contacts,
      "y",
      headroom,
    );
    const centroidZ: ICentroidAxis = prepareCentroidAxis(
      contacts,
      "z",
      headroom,
    );
    const deferDivision: boolean =
      centroidX.divisor !== 1 ||
      centroidY.divisor !== 1 ||
      centroidZ.divisor !== 1;
    return (
      given: IAutoMovieMotionGroundFit.IProps["placement"],
      ground: IAutoMovieMotionGround = defaultGround,
    ):
      | IAutoMovieMotionGroundFit.ISuccess<Value>
      | IAutoMovieMotionGroundFit.IFailure => {
      const heading: number = spatialFrame.heading(given.rotation);
      const level: IAutoMovieTransform = {
        translation: given.translation,
        rotation: spatialFrame.yaw(heading),
        scale: given.scale,
      };
      const levelPoint: (local: IAutoMovieVector3) => IAutoMovieVector3 =
        spatialFrame.preparePoint(level);
      const under: IAutoMovieVector3[] = contacts.map(
        (contact: IAutoMovieVector3): IAutoMovieVector3 => {
          const p: IAutoMovieVector3 = levelPoint(contact);
          p.y = ground.height(p.x, p.z);
          return p;
        },
      );
      const fitted:
        | IAutoMovieMotionGroundFit.ISuccess<IAutoMovieMotionGroundFit.IPlane>
        | IAutoMovieMotionGroundFit.IFailure = plane(under);
      if (fitted.success === false) return fitted;
      const surface: IAutoMovieMotionGroundFit.IPlane = fitted.value;

      const rotation: IAutoMovieQuaternion = spatialFrame.prepareOnPlane(
        heading,
      )(surface.normal);
      const localCentroid: IAutoMovieVector3 = {
        x: centroidX.numerator * given.scale.x,
        y: centroidY.numerator * given.scale.y,
        z: centroidZ.numerator * given.scale.z,
      };
      if (deferDivision) {
        localCentroid.x /= centroidX.divisor;
        localCentroid.y /= centroidY.divisor;
        localCentroid.z /= centroidZ.divisor;
      }
      const carried: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        rotation,
        localCentroid,
      );
      const placement: IAutoMovieTransform = {
        translation: {
          x: surface.point.x - carried.x,
          y: surface.point.y - carried.y,
          z: surface.point.z - carried.z,
        },
        rotation,
        scale: { ...given.scale },
      };
      return {
        success: true,
        value: finish(placement, surface, ground, contacts),
      };
    };
  }

  /** Report the heights under the placed contacts in their original order. */
  function withResiduals(
    placement: IAutoMovieTransform,
    plane: IAutoMovieMotionGroundFit.IPlane,
    ground: IAutoMovieMotionGround,
    contacts: readonly IAutoMovieVector3[],
  ): IAutoMovieMotionGroundFit.IFit {
    const settled: (local: IAutoMovieVector3) => IAutoMovieVector3 =
      spatialFrame.preparePoint(placement, { x: 0, y: 0, z: 0 });
    return {
      placement,
      plane,
      residuals: contacts.map((contact: IAutoMovieVector3): number => {
        const placed: IAutoMovieVector3 = settled(contact);
        return ground.height(placed.x, placed.z) - placed.y;
      }),
    };
  }
}

/** The reader of one ground fit at a level placement. */
type FitReader<Value> = (
  placement: IAutoMovieMotionGroundFit.IProps["placement"],
  ground?: IAutoMovieMotionGround,
) =>
  | IAutoMovieMotionGroundFit.ISuccess<Value>
  | IAutoMovieMotionGroundFit.IFailure;

/** A local centroid coordinate whose divisor is applied after live scale. */
interface ICentroidAxis {
  numerator: number;
  divisor: number;
}

/**
 * Prepare one scaled coordinate of the arithmetic centroid.
 *
 * Drake a09e1934, geometry/proximity/bvh.cc, ComputeCentroid, sums the
 * coordinates and divides by their count. Sum in power-of-two units when the
 * total exceeds the floating-point range, and restore the original units when
 * cancellation makes that possible. Keep a subnormal mean as a sum and count
 * so a large live scale can lift it into range before division.
 */
function prepareCentroidAxis(
  contacts: readonly IAutoMovieVector3[],
  axis: keyof IAutoMovieVector3,
  headroom: number,
): ICentroidAxis {
  const count: number = contacts.length;
  const reducedLimit: number = Number.MAX_VALUE / headroom;
  let sum: number = 0;
  let reduced: boolean = false;
  for (const contact of contacts) {
    const coordinate: number = contact[axis];
    if (reduced) {
      sum += coordinate / headroom;
      if (Math.abs(sum) <= reducedLimit) {
        sum *= headroom;
        reduced = false;
      }
    } else {
      const next: number = sum + coordinate;
      if (Math.abs(next) > Number.MAX_VALUE) {
        sum = sum / headroom + coordinate / headroom;
        reduced = true;
      } else sum = next;
    }
  }
  if (reduced === false && Math.abs(sum) < count * 2 ** -1022 && sum !== 0)
    return { numerator: sum, divisor: count };
  // A mean of finite coordinates stays within range, up to roundoff.
  const mean: number = reduced
    ? Math.max(
        -Number.MAX_VALUE,
        Math.min(Number.MAX_VALUE, sum / (count / headroom)),
      )
    : sum / count;
  return { numerator: mean, divisor: 1 };
}

/*
 * A level ground at y = 0.
 */
const LEVEL: IAutoMovieMotionGround = { height: (): number => 0 };

/*
 * The relative determinant of the plan scatter below which the support points
 * are read as collinear. The ratio `det / (Sxx + Szz)²` is about the squared
 * ratio of the narrow to the wide plan spread, so this reads a support set
 * narrower than a millionth of its length as a line: far above rounding and
 * far below any real stance or wheel track.
 */
const COLLINEAR: number = 1e-12;
