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
 * Ground fitting for any body on support points: the least-squares ground plane
 * under them and the body placed on it. Hooves, tyre patches and hull points
 * share it.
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
   * Prepare the placing of a body on the ground over its support points: keep
   * its plan position and heading, turn its up onto the fitted ground plane's
   * normal and set its height so the support points' centroid lies on the
   * plane.
   *
   * The ground is read under each support point at the body's level placement,
   * the plane is fitted through those heights (`plane`), and the body's up is
   * set to the plane's normal with its forward in the plane at exactly its
   * level heading, so a car on a side slope still points where it was steered.
   * The support points' centroid keeps its level plan position and lands on the
   * plane, which fixes the translation in closed form. Tilting moves the other
   * points horizontally by a second-order amount, which, with any unevenness
   * the plane does not follow, the residuals report: a strut's travel or a
   * leg's extra reach, not hidden error. Support points that lie on a plane
   * parallel to the body's own `XZ` plane, set on a planar ground, have zero
   * residuals.
   *
   * @param props The support points and the ground.
   * @returns The reader of the level placement: the placement, plane and
   *   residuals, or a refusal for no support point.
   */
  export function prepareFit(
    props: Omit<IAutoMovieMotionGroundFit.IProps, "placement">,
  ): (
    placement: IAutoMovieMotionGroundFit.IProps["placement"],
  ) =>
    | IAutoMovieMotionGroundFit.ISuccess<IAutoMovieMotionGroundFit.IFit>
    | IAutoMovieMotionGroundFit.IFailure {
    const ground: IAutoMovieMotionGround = props.ground ?? LEVEL;
    const { contacts } = props;
    const count: number = contacts.length;
    return (
      given: IAutoMovieMotionGroundFit.IProps["placement"],
    ):
      | IAutoMovieMotionGroundFit.ISuccess<IAutoMovieMotionGroundFit.IFit>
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
          return { x: p.x, y: ground.height(p.x, p.z), z: p.z };
        },
      );
      const fitted:
        | IAutoMovieMotionGroundFit.ISuccess<IAutoMovieMotionGroundFit.IPlane>
        | IAutoMovieMotionGroundFit.IFailure = plane(under);
      if (fitted.success === false) return fitted;
      const surface: IAutoMovieMotionGroundFit.IPlane = fitted.value;

      // The scaled local centroid, carried by the tilted rotation onto the
      // plane's centroid point.
      let lx: number = 0;
      let ly: number = 0;
      let lz: number = 0;
      for (const contact of contacts) {
        lx += contact.x * given.scale.x;
        ly += contact.y * given.scale.y;
        lz += contact.z * given.scale.z;
      }
      const rotation: IAutoMovieQuaternion = spatialFrame.prepareOnPlane(
        heading,
      )(surface.normal);
      const carried: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        rotation,
        { x: lx / count, y: ly / count, z: lz / count },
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
      const settled: (local: IAutoMovieVector3) => IAutoMovieVector3 =
        spatialFrame.preparePoint(placement);
      return {
        success: true,
        value: {
          placement,
          plane: surface,
          residuals: contacts.map((contact: IAutoMovieVector3): number => {
            const placed: IAutoMovieVector3 = settled(contact);
            return ground.height(placed.x, placed.z) - placed.y;
          }),
        },
      };
    };
  }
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
