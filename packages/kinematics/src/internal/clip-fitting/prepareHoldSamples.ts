import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieKinematicsClipFitting } from "../../services/AutoMovieKinematicsClipFitting";
import { vectorAt } from "../frame-reading/vectorAt";
import type { IFrameRates } from "../least-work/IFrameRates";
import type { IClipFrame } from "./IClipFrame";
import type { IClipKeys } from "./IClipKeys";
import type { IClipLink } from "./IClipLink";
import type { IClipTouch } from "./IClipTouch";
import { constantClipTrack } from "./constantClipTrack";
import { prepareMovingHold } from "./prepareMovingHold";
import { orderClipLeaders } from "./orderClipLeaders";
import { prepareStandingHold } from "./prepareStandingHold";
import { prepareStandingRates } from "./prepareStandingRates";
import type { readCarrierTravel } from "./readCarrierTravel";
import { seeRigTouch } from "./seeRigTouch";

type Pose = IAutoMovieRigidTransform;
type Radius = (place: IAutoMovieVector3, known: number) => number;
type Emit = (pose: Pose, seconds: number, radius?: Radius) => void;

/**
 * Integrate a hold between adjacent samples. A translated rigid site
 * follows the root Hermite cubic exactly. A moving support supplies
 * derivative bounds, and a jointed rig those of its cubics. Report a
 * sampled estimate where nothing bounds the site.
 *
 * @reference [Simpson's rule](https://dlmf.nist.gov/3.5.ii) for integration through degree three.
 */
export function prepareHoldSamples(
  { rig, clip, tolerance, map }: AutoMovieKinematicsClipFitting.IProps,
  links: readonly IClipLink[],
  touches: readonly IClipTouch[],
  frames: readonly IClipFrame[],
  { poses, rates }: IClipKeys,
  scale: number,
  uncertain?: (contact: number) => void,
  carrier?: ReturnType<typeof readCarrierTravel>,
  leaders = orderClipLeaders(rig),
): (contact: number, index: number, a: Pose, b: Pose, emit: Emit, axes?: number) => void {
  let moving: ReturnType<typeof prepareMovingHold> | undefined;
  // Endpoint agreement cannot exclude a whole turn between the keys.
  // Only take the rigid shortcut when the source supplies no such motion.
  const rigid = carrier && touches.some(({ entry }) => entry.stands) && !map.slides.length && !links.some(({ used, rotation, scale: size }) =>
    used && [rotation, size].some((track) =>
      track && track.interpolation !== "step" && !constantClipTrack(track)));
  let standing: ReturnType<typeof prepareStandingHold> | undefined;
  let boundSite: ReturnType<typeof prepareStandingRates> | undefined;
  return (contact, index, a, b, emit, axes = 3) => {
    const touch = touches[contact]!;
    const { stands } = touch.entry;
    const start = frames[index]!.time;
    const duration = frames[index + 1]!.time - start;
    const jump = frames[index]!.jumps;
    const end = frames[index + 1]!.time;
    const left = poses[index]!;
    const right = poses[index + 1]!;
    const l = rates[index]!;
    const r = rates[index + 1]!;
    if (stands && rigid && !jump && left.root.every((v, i) => i < 3 || v === right.root[i]) &&
        l.turning.every((v) => v === 0) && r.turning.every((v) => v === 0) &&
        left.values.every((v, i) => (rig.coordinates[i]!.link < 0 && !rig.couplings.length) ||
          (v === right.values[i] && l.values[i] === 0 && r.values[i] === 0))) {
      const back = AutoMovieGeometryQuaternion.inverse(stands.rotation);
      const velocity = (v: Float64Array) => AutoMovieGeometryVector3.scale(AutoMovieGeometryQuaternion.rotateVector(back, vectorAt(v, 0)), duration);
      translated(a, b, velocity(carrier.read(start, 1)), velocity(carrier.read(end, -1)),
        duration, emit, axes, tolerance.distance, () => uncertain?.(contact));
      return;
    }
    if (!stands) moving ??= prepareMovingHold(clip, links, scale);
    const support = stands ? undefined : moving!(touch, start);
    const second = (u: number) => u === 1 ? end : start + u * duration;
    if (support && jump) b = support.at(end, true);
    if (stands && !jump) boundSite ??= prepareStandingRates(rig, frames, { poses, rates }, leaders);
    const site: IFrameRates | null = stands && !jump ? boundSite!(touch, index) : null;
    const hasBound: boolean = support !== undefined || site !== null;
    if (!hasBound) uncertain?.(contact);
    if (!support && jump) {
      // No continuous pose interpolation is valid through an articulated cut.
      emit(a, duration);
      return;
    }
    const swept = stands ? { ...touch, link: 0 } : undefined;
    const read = (u: number): Pose => {
      if (swept) {
        standing ??= prepareStandingHold(rig, touches, { poses, rates }, leaders);
        return seeRigTouch(swept, frames[index]!, standing(touch.link, index, duration, u), scale);
      }
      return support!.at(second(u), false);
    };
    const bent = (p: Pose, middle: Pose, q: Pose) =>
      AutoMovieGeometryVector3.distance(AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.add(p.position, q.position), 0.5), middle.position) > tolerance.distance / 2 ||
      AutoMovieGeometryMath.degrees(AutoMovieGeometryQuaternion.angle(AutoMovieGeometryQuaternion.prepareSlerp(p.rotation, q.rotation)(0.5), middle.rotation)) > tolerance.angle / 2;
    // At fraction u the chord error is u(1-u) times the width times
    // the difference between the average velocities on the two sides.
    // One quarter of the tolerance leaves room for both Simpson's mean
    // and the omitted radial maximum, since distance is convex on a chord.
    // A standing site has its rates instead: a chord over the part `w` of the gap misses by at most
    // `w / 2` times the first or `w^2 / 8` times the second one.
    // The mean turn is reported separately from the fitted positions. No
    // two physical attitudes can differ by more than half a revolution.
    // Site travel still includes every rotation of its lever arm.
    const turnLimit = site && tolerance.angle < 180
      ? 2 * AutoMovieGeometryMath.sin(AutoMovieGeometryMath.radians(tolerance.angle) / 8)
      : null;
    const bounded = (lo: number, hi: number, width: number): boolean => {
      if (site) {
        const chord = (rates: Float64Array): number =>
          Math.min(((hi - lo) / 2) * rates[1]!, rates[2] === 0 ? 0 : ((hi - lo) * (hi - lo) / 8) * rates[2]!);
        return chord(site.place) <= tolerance.distance / 4 &&
          (turnLimit === null || chord(site.turn) <= turnLimit);
      }
      if (!support) return false;
      const { piece, factor } = support;
      if (!piece || piece.end < end) return false;
      const bounds = piece.read(second(lo), second(hi));
      if (!bounds) return false;
      const spread = (axis: number) => bounds[axis]![1] - bounds[axis]![0];
      return width * factor * AutoMovieGeometryMath.hypot(spread(1), spread(2), spread(3)) <= tolerance.distance;
    };
    // Limit the work of a single ill-conditioned interval. Exhaustion is
    // reported, never interpreted as evidence that a path is flat.
    let remaining = 1024;
    const integrate = (lo: number, hi: number, p: Pose, mid: Pose, q: Pose): void => {
      const width = (hi - lo) * duration;
      const centre = (lo + hi) / 2;
      // For a standing site share the two half-panel midpoints with the
      // peak search. Its rate bound is the same on both halves.
      const proved = site ? bounded(lo, centre, width / 2) : bounded(lo, hi, width);
      const curved = (!proved && hasBound) || bent(p, mid, q);
      if (curved || !hasBound || site) {
        if (remaining > 0 && second(centre) > second(lo) && second(centre) < second(hi)) {
          const first = read((lo + centre) / 2);
          const last = read((centre + hi) / 2);
          if (curved || bent(p, first, mid) || bent(mid, last, q)) {
            --remaining;
            integrate(lo, centre, p, first, mid);
            integrate(centre, hi, mid, last, q);
            return;
          }
          // Keep the original Simpson weights when the whole chord is
          // certified. The quarter points still witness any larger peak.
          if (site && !bounded(lo, hi, width)) {
            emit(first, width / 3);
            emit(last, width / 3);
            emit(p, width / 12);
            emit(mid, width / 6);
            emit(q, width / 12);
            return;
          }
          emit(first, 0);
          emit(last, 0);
        } else uncertain?.(contact);
      }
      emit(p, width / 6);
      emit(mid, width * (2 / 3));
      emit(q, width / 6);
    };
    integrate(0, 1, a, read(0.5), b);
  };
}

/** Integrate all three coordinates. Only constrained axes need additional residual witnesses. */
function translated(
  a: Pose, b: Pose, left: IAutoMovieVector3, right: IAutoMovieVector3, duration: number, emit: Emit,
  axes: number, distance: number, uncertain: () => void,
): void {
  const rows = new Float64Array(12);
  const extrema = new Set<number>();
  for (const [i, axis] of (["x", "y", "z"] as const).entries()) {
    AutoMovieGeometryCubicPieceOperations.writeCubicPiece(rows, 4 * i, 1, a.position[axis], left[axis], b.position[axis], right[axis]);
    if ((axis === "x" && !(axes & 1)) || (axis === "z" && !(axes & 2))) continue;
    const { leastAt, greatestAt } = AutoMovieGeometryCubicPieceOperations.cubicRange(rows, 4 * i, 0, 1);
    for (const t of [leastAt, greatestAt]) if (t > 0 && t < 1) extrema.add(t);
  }
  const site = (t: number): Pose => ({
    position: AutoMovieGeometryVector3.create(AutoMovieGeometryCubicPieceOperations.cubicValue(rows, 0, t), AutoMovieGeometryCubicPieceOperations.cubicValue(rows, 4, t), AutoMovieGeometryCubicPieceOperations.cubicValue(rows, 8, t)),
    rotation: a.rotation,
  });
  // In one dimension the coordinate extrema suffice. Otherwise the
  // center is only known after fitting all sites in the group.
  const fixed = (axis: "x" | "z") => a.position[axis] === b.position[axis] && !left[axis] && !right[axis];
  const radius: Radius | undefined = axes !== 3 || fixed("x") || fixed("z") ? undefined : (place, known) =>
    radialMaximum(a.position, b.position, left, right, place, known, distance, uncertain);
  emit(a, duration / 6, radius);
  emit(site(0.5), duration * (2 / 3));
  emit(b, duration / 6);
  for (const t of extrema) if (t !== 0.5) emit(site(t), 0);
}

/**
 * Relative to the fitted center the norm is convex. A cubic stays in
 * the hull of its four Bernstein controls, so no interior point can
 * exceed their greatest radius. Split only a hull still able to improve
 * the measured maximum by the requested distance. Midpoints are actual
 * witnesses, including peaks between extrema of different coordinates.
 */
function radialMaximum(
  a: IAutoMovieVector3, b: IAutoMovieVector3, left: IAutoMovieVector3, right: IAutoMovieVector3,
  place: IAutoMovieVector3, known: number, distance: number, uncertain: () => void,
): number {
  const x = a.x - place.x;
  const z = a.z - place.z;
  const y = b.x - place.x;
  const w = b.z - place.z;
  // Control construction and half sums can cancel. Carry an absolute
  // error in both coordinates through each subdivision level.
  const scale = Math.max(Math.abs(x), Math.abs(z), Math.abs(y), Math.abs(w),
    Math.abs(left.x), Math.abs(left.z), Math.abs(right.x), Math.abs(right.z));
  const unit = 16 * (Number.EPSILON * scale + Number.MIN_VALUE);
  let remaining = 1024;
  const visit = (ax: number, az: number, bx: number, bz: number, cx: number, cz: number,
    dx: number, dz: number, error: number): void => {
    // Both endpoints are already witnesses.
    const upper = Math.max(AutoMovieGeometryMath.hypot(bx, bz), AutoMovieGeometryMath.hypot(cx, cz));
    if (upper + error <= known + distance && error <= distance) return;
    // Control points past the largest number have no bound to split.
    const canSplit: boolean = remaining > 0 && error <= distance && upper < Infinity;
    if (!canSplit) {
      uncertain();
      return;
    }
    --remaining;
    const ex = (ax + bx) / 2;
    const ez = (az + bz) / 2;
    const fx = (bx + cx) / 2;
    const fz = (bz + cz) / 2;
    const gx = (cx + dx) / 2;
    const gz = (cz + dz) / 2;
    const hx = (ex + fx) / 2;
    const hz = (ez + fz) / 2;
    const ix = (fx + gx) / 2;
    const iz = (fz + gz) / 2;
    const mx = (hx + ix) / 2;
    const mz = (hz + iz) / 2;
    known = Math.max(known, AutoMovieGeometryMath.hypot(mx, mz));
    visit(ax, az, ex, ez, hx, hz, mx, mz, error + unit);
    visit(mx, mz, ix, iz, gx, gz, dx, dz, error + unit);
  };
  visit(x, z, x + left.x / 3, z + left.z / 3, y - right.x / 3, w - right.z / 3, y, w, unit);
  return known;
}
