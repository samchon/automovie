import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreRomTolerance,
  AutoMovieCoreSwingTwistRange,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieQuaternion,
  IAutoMovieSwingTwistChartPosition,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareReadHumanArmJointRotation } from "../arm-trajectory/kinematics/prepareReadHumanArmJointRotation";
import type { IHumanArmChart } from "./IHumanArmChart";
import type { IHumanArmPlanningSetup } from "./IHumanArmPlanningSetup";

/**
 * Prepare an arm's shoulder planning chart, once per arm setup.
 *
 * @param setup The arm.
 * @returns The chart.
 */
export function prepareHumanArmChart(
  setup: IHumanArmPlanningSetup,
): IHumanArmChart {
  if (setup.planningChart !== undefined) return setup.planningChart();
  const joint = setup.joint;
  const read = AutoMovieCoreSwingTwistRange.prepareRead(joint);
  const engine = AutoMovieCoreSwingTwistRange.prepareChart(
    setup.constraint.upper,
    joint,
  );
  const radius = AutoMovieCoreSwingTwistRange.prepareRadius(joint);
  const placed = AutoMovieCoreSwingTwistRange.preparePlaced(joint);
  const clinical = prepareReadHumanArmJointRotation(setup, setup.bones.upper);
  // The rest direction, the centre (forward) and the hanging arm, in the
  // joint's frame.
  const rest: IAutoMovieVector3 = read(
    AutoMovieCoreQuaternion.identity(),
  ).direction;
  const forward: ReturnType<typeof read> = read(clinical([90, 0, 0]));
  const most: number = 180 - AutoMovieCoreRomTolerance;
  const radians: number = Math.PI / 180;
  let rate: number | undefined;
  function bound(
    values: Float64Array,
    maximum: number,
    native: boolean,
  ): number {
    const ray: number = 2 * Math.PI / values.length;
    let steepest: number = 0;
    for (let i: number = 0; i < values.length; ++i) {
      const a: number = values[i]!;
      const b: number = values[(i + 1) % values.length]!;
      // With swing s, ray limit R, maximum G and disc radius k, the outer
      // chart solves Gk = s + (G-R)t², t = 2s/R-1. Implicit differentiation
      // gives ds/dR as a weighted mean of t² and s/R, both <= Gk/R.
      // The native chart and the extension beyond k=1 have ds/dR=k.
      const sensitivity: number = native ? 1 : maximum / Math.min(a, b);
      steepest = Math.max(steepest, Math.abs(a - b) * sensitivity / ray);
    }
    // Both polar scales are at most G and k |d azimuth| <= |dq|.
    return (maximum + steepest) * radians;
  }
  // A restricted shoulder can put the forward pose on its boundary. A polar
  // chart there has outward rays of zero length. Use the joint's native disc
  // in that case, including its original radii for the trajectory rate bound.
  if (forward.swing + AutoMovieCoreRomTolerance >= radius(forward.azimuth))
    return {
      table: joint.region.table,
      greatest: joint.region.greatest,
      get swingRate(): number {
        rate ??= bound(joint.region.table, joint.region.greatest, true);
        return rate;
      },
      encode: engine,
      place(at: IAutoMovieSwingTwistChartPosition): IAutoMovieQuaternion {
        const k: number = Math.hypot(at.x, at.y);
        if (k <= 1) return placed(at);
        const angle: number = Math.atan2(at.y, at.x) * 180 / Math.PI;
        const scale: number = most / (k * radius(angle));
        return placed(scale >= 1 ? at : { x: at.x * scale, y: at.y * scale, twist: at.twist });
      },
    };
  const centre: IAutoMovieVector3 = forward.direction;
  const hanging: IAutoMovieVector3 = read(clinical([0, 0, 0])).direction;
  // The azimuth's zero points from the centre toward the hanging arm.
  const e1: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
    AutoMovieCoreVector3.subtract(
      hanging,
      AutoMovieCoreVector3.scale(
        centre,
        AutoMovieCoreVector3.dot(hanging, centre),
      ),
    ),
  );
  const e2: IAutoMovieVector3 = AutoMovieCoreVector3.cross(centre, e1);

  function tangent(azimuth: number): IAutoMovieVector3 {
    const a: number = azimuth * radians;
    const x: number = Math.cos(a);
    const y: number = Math.sin(a);
    return {
      x: x * e1.x + y * e2.x,
      y: x * e1.y + y * e2.y,
      z: x * e1.z + y * e2.z,
    };
  }
  function direction(ray: IAutoMovieVector3, swing: number): IAutoMovieVector3 {
    const s: number = swing * radians;
    const x: number = Math.cos(s);
    const y: number = Math.sin(s);
    return AutoMovieCoreVector3.normalize({
      x: x * centre.x + y * ray.x,
      y: x * centre.y + y * ray.y,
      z: x * centre.z + y * ray.z,
    });
  }
  // The engine chart's place of a direction: the least swing from rest that
  // points the bone there, read for its azimuth and swing.
  function engineOf(
    d: IAutoMovieVector3,
    twist: number,
  ): IAutoMovieSwingTwistChartPosition {
    const cos: number = Math.max(
      -1,
      Math.min(1, AutoMovieCoreVector3.dot(rest, d)),
    );
    const angle: number = Math.acos(cos) / radians;
    const axis: IAutoMovieVector3 = AutoMovieCoreVector3.cross(rest, d);
    const swing: IAutoMovieQuaternion =
      AutoMovieCoreVector3.length(axis) === 0
        ? AutoMovieCoreQuaternion.identity()
        : AutoMovieCoreQuaternion.prepareAxisAngle(axis)(angle);
    const reading = read(swing);
    const k: number = reading.swing / radius(reading.azimuth);
    const turn: number = reading.azimuth * radians;
    return { x: k * Math.cos(turn), y: k * Math.sin(turn), twist };
  }
  // The ray already gives the unit direction that prepareReadSwingTwist
  // would recover from the shortest swing. Its twist does not affect reach.
  function inside(d: IAutoMovieVector3): boolean {
    const azimuth: number = Math.atan2(
      AutoMovieCoreVector3.dot(d, joint.swing.e2),
      AutoMovieCoreVector3.dot(d, joint.swing.e1),
    ) * (180 / Math.PI);
    const cosine: number = AutoMovieCoreVector3.dot(d, joint.swing.u);
    const swing: number = Math.acos(Math.max(-1, Math.min(1, cosine))) *
      (180 / Math.PI);
    return swing <= radius(azimuth);
  }
  function placeable(d: IAutoMovieVector3): boolean {
    return (
      Math.acos(Math.max(-1, Math.min(1, AutoMovieCoreVector3.dot(rest, d)))) / radians <
      most
    );
  }
  // The first swing along a ray from the centre where a test fails, bisected.
  function first(
    ray: IAutoMovieVector3,
    holds: (d: IAutoMovieVector3) => boolean,
  ): number {
    let low: number = 0;
    let high: number = most;
    for (let s: number = MARCH; s <= most; s += MARCH)
      if (!holds(direction(ray, s))) {
        low = s - MARCH;
        high = s;
        break;
      } else low = s;
    if (low >= most - MARCH && holds(direction(ray, most))) return most;
    for (let i: number = 0; i < HALVINGS; ++i) {
      const mid: number = (low + high) / 2;
      if (holds(direction(ray, mid))) low = mid;
      else high = mid;
    }
    return low;
  }
  const table: Float64Array = new Float64Array(RAYS);
  const far: Float64Array = new Float64Array(RAYS);
  for (let i: number = 0; i < RAYS; ++i) {
    const ray: IAutoMovieVector3 = tangent((360 * i) / RAYS);
    table[i] = first(ray, inside);
    far[i] = first(ray, placeable);
  }
  function along(values: Float64Array, azimuth: number): number {
    const at: number = ((((azimuth % 360) + 360) % 360) * RAYS) / 360;
    const before: number = Math.floor(at) % RAYS;
    const after: number = (before + 1) % RAYS;
    const share: number = at - Math.floor(at);
    return values[before]! + (values[after]! - values[before]!) * share;
  }

  // An azimuthal equidistant chart has one angular scale at its centre.
  // Scaling every point by its ray's range instead transmits even a distant
  // boundary corner to a straight reach across the centre. Use the longest
  // ray G for the common scale. On the outer half of each ray of length R,
  // add the unique quadratic correction with zero initial value and slope
  // that maps R to the unit circle. Its derivative is nonnegative since G >= R.
  const greatest: number = Math.max(...table);
  function distance(swing: number, limit: number): number {
    if (swing >= limit) return swing / limit;
    const t: number = Math.max(0, 2 * swing / limit - 1);
    return (swing + (greatest - limit) * t * t) / greatest;
  }
  function angle(k: number, limit: number): number {
    if (k >= 1) return k * limit;
    const delta: number = k * greatest - limit / 2;
    if (delta <= 0) return k * greatest;
    // Rationalize the positive root so the inverse stays regular at R = G.
    return limit / 2 + 2 * delta /
      (1 + Math.sqrt(1 + 16 * (greatest - limit) * delta / (limit * limit)));
  }
  return {
    table,
    greatest,
    get swingRate(): number {
      rate ??= bound(table, greatest, false);
      return rate;
    },
    encode(q: IAutoMovieQuaternion): IAutoMovieSwingTwistChartPosition {
      const d: IAutoMovieVector3 = read(q).direction;
      const swing: number =
        Math.acos(Math.max(-1, Math.min(1, AutoMovieCoreVector3.dot(centre, d)))) /
        radians;
      const azimuth: number =
        swing === 0
          ? 0
          : Math.atan2(AutoMovieCoreVector3.dot(d, e2), AutoMovieCoreVector3.dot(d, e1)) /
            radians;
      const k: number = distance(swing, along(table, azimuth));
      return {
        x: k * Math.cos(azimuth * radians),
        y: k * Math.sin(azimuth * radians),
        twist: engine(q).twist,
      };
    },
    place(at: IAutoMovieSwingTwistChartPosition): IAutoMovieQuaternion {
      const k: number = Math.hypot(at.x, at.y);
      const azimuth: number = k > 0 ? Math.atan2(at.y, at.x) / radians : 0;
      const swing: number = Math.min(angle(k, along(table, azimuth)), along(far, azimuth));
      return placed(engineOf(direction(tangent(azimuth), swing), at.twist));
    },
  };
}

/** The chart's rays, one every 5 degrees of azimuth. */
const RAYS: number = 72;

/** Degrees between the boundary's first samples along a ray. */
const MARCH: number = 2;

/** Halvings of the bracket around a ray's boundary. */
const HALVINGS: number = 24;
