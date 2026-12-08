import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineRomTolerance,
  AutoMovieEngineSwingTwistRange,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieQuaternion,
  IAutoMovieSwingTwistChartPosition,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareReadHumanArmJointRotation } from "../arm-trajectory/kinematics/prepareReadHumanArmJointRotation";

/**
 * The shoulder's planning chart: where the arm planner moves the upper arm.
 *
 * The engine's swing-twist chart (`AutoMovieEngineSwingTwistRange.prepareChart`)
 * is centred on the joint's rest direction, which for the upper arm is the
 * rig's T. A hanging arm and an arm reaching forward and down then lie far from
 * that centre on different azimuths, and the planner's straight lines and its
 * acceleration cost cut the chord between them toward the T: the hands swing
 * out to the sides on the way down (#4909).
 *
 * This chart is centred on the shoulder's forward direction instead: the upper
 * arm at 90 degrees of flexion. A point's azimuth is its great circle from that
 * centre and its radius the angle from it along that circle, divided by the
 * range's boundary along the same circle, so the range is the unit disc as the
 * engine's chart makes it (convex, and one to one over the region). Every reach
 * in the sagittal plane, the hanging arm raised forward or overhead, lies on one
 * radius, so its straight line is its great circle; a lateral raise arcs
 * through the scapular plane. The centre's antipode, the arm straight back at
 * 90 degrees of extension, lies outside every shoulder's range. The twist is
 * the engine chart's.
 */
export interface IHumanArmChart {
  /**
   * The chart's place of a rotation from rest: its disc coordinates, the unit
   * disc the range, and its twist, clinical degrees.
   */
  encode(q: IAutoMovieQuaternion): IAutoMovieSwingTwistChartPosition;

  /**
   * The rotation from rest at a place, drawn back along its azimuth to the
   * farthest swing the joint's resolution admits where the place lies beyond.
   */
  place(place: IAutoMovieSwingTwistChartPosition): IAutoMovieQuaternion;

  /** The range's boundary on each of the chart's rays, degrees from the centre. */
  table: Float64Array;

  /** The largest boundary, degrees. */
  greatest: number;
}

/** The chart's rays, one every 5 degrees of azimuth. */
const RAYS: number = 72;

/** Degrees between the boundary's first samples along a ray. */
const MARCH: number = 2;

/** Halvings of the bracket around a ray's boundary. */
const HALVINGS: number = 24;

const charts: WeakMap<object, IHumanArmChart> = new WeakMap();

/**
 * Prepare an arm's shoulder planning chart, once per joint frame.
 *
 * @param setup The arm.
 * @returns The chart.
 */
export function prepareHumanArmChart(
  setup: IAutoMovieMotionHumanArmGeometry.ISetup,
): IHumanArmChart {
  const cached: IHumanArmChart | undefined = charts.get(setup.joint);
  if (cached !== undefined) return cached;
  const chart: IHumanArmChart = build(setup);
  charts.set(setup.joint, chart);
  return chart;
}

function build(setup: IAutoMovieMotionHumanArmGeometry.ISetup): IHumanArmChart {
  const joint = setup.joint;
  const read = AutoMovieEngineSwingTwistRange.prepareRead(joint);
  const engine = AutoMovieEngineSwingTwistRange.prepareChart(
    setup.constraint.upper,
    joint,
  );
  const radius = AutoMovieEngineSwingTwistRange.prepareRadius(joint);
  const placed = AutoMovieEngineSwingTwistRange.preparePlaced(joint);
  const clinical = prepareReadHumanArmJointRotation(setup, setup.bones.upper);
  // The rest direction, the centre (forward) and the hanging arm, in the
  // joint's frame.
  const rest: IAutoMovieVector3 = read(AutoMovieEngineQuaternion.identity()).direction;
  const centre: IAutoMovieVector3 = read(clinical([90, 0, 0])).direction;
  const hanging: IAutoMovieVector3 = read(clinical([0, 0, 0])).direction;
  // The azimuth's zero points from the centre toward the hanging arm.
  const e1: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(
      hanging,
      AutoMovieEngineVector3.scale(centre, AutoMovieEngineVector3.dot(hanging, centre)),
    ),
  );
  const e2: IAutoMovieVector3 = AutoMovieEngineVector3.cross(centre, e1);
  const radians: number = Math.PI / 180;
  const most: number = 180 - AutoMovieEngineRomTolerance;

  function direction(azimuth: number, swing: number): IAutoMovieVector3 {
    const a: number = azimuth * radians;
    const s: number = swing * radians;
    return AutoMovieEngineVector3.normalize({
      x: Math.cos(s) * centre.x + Math.sin(s) * (Math.cos(a) * e1.x + Math.sin(a) * e2.x),
      y: Math.cos(s) * centre.y + Math.sin(s) * (Math.cos(a) * e1.y + Math.sin(a) * e2.y),
      z: Math.cos(s) * centre.z + Math.sin(s) * (Math.cos(a) * e1.z + Math.sin(a) * e2.z),
    });
  }
  // The engine chart's place of a direction: the least swing from rest that
  // points the bone there, read for its azimuth and swing.
  function engineOf(d: IAutoMovieVector3, twist: number): IAutoMovieSwingTwistChartPosition {
    const cos: number = Math.max(-1, Math.min(1, AutoMovieEngineVector3.dot(rest, d)));
    const angle: number = Math.acos(cos) / radians;
    const axis: IAutoMovieVector3 = AutoMovieEngineVector3.cross(rest, d);
    const swing: IAutoMovieQuaternion =
      AutoMovieEngineVector3.length(axis) === 0
        ? AutoMovieEngineQuaternion.identity()
        : AutoMovieEngineQuaternion.prepareAxisAngle(axis)(angle);
    const reading = read(swing);
    const k: number = reading.swing / radius(reading.azimuth);
    const turn: number = reading.azimuth * radians;
    return { x: k * Math.cos(turn), y: k * Math.sin(turn), twist };
  }
  // Inside the range: the engine chart's place within its unit disc, and a
  // swing from rest short of its antipode.
  function inside(d: IAutoMovieVector3): boolean {
    const { x, y } = engineOf(d, 0);
    return Math.hypot(x, y) <= 1;
  }
  function placeable(d: IAutoMovieVector3): boolean {
    return (
      Math.acos(Math.max(-1, Math.min(1, AutoMovieEngineVector3.dot(rest, d)))) / radians <
      most
    );
  }
  // The first swing along a ray from the centre where a test fails, bisected.
  function first(azimuth: number, holds: (d: IAutoMovieVector3) => boolean): number {
    let low: number = 0;
    let high: number = most;
    for (let s: number = MARCH; s <= most; s += MARCH)
      if (!holds(direction(azimuth, s))) {
        low = s - MARCH;
        high = s;
        break;
      } else low = s;
    if (low >= most - MARCH && holds(direction(azimuth, most))) return most;
    for (let i: number = 0; i < HALVINGS; ++i) {
      const mid: number = (low + high) / 2;
      if (holds(direction(azimuth, mid))) low = mid;
      else high = mid;
    }
    return low;
  }
  const table: Float64Array = new Float64Array(RAYS);
  const far: Float64Array = new Float64Array(RAYS);
  for (let i: number = 0; i < RAYS; ++i) {
    const azimuth: number = (360 * i) / RAYS;
    table[i] = first(azimuth, inside);
    far[i] = first(azimuth, placeable);
  }
  function along(values: Float64Array, azimuth: number): number {
    const at: number = ((((azimuth % 360) + 360) % 360) * RAYS) / 360;
    const before: number = Math.floor(at) % RAYS;
    const after: number = (before + 1) % RAYS;
    const share: number = at - Math.floor(at);
    return values[before]! + (values[after]! - values[before]!) * share;
  }

  return {
    table,
    greatest: Math.max(...table),
    encode(q: IAutoMovieQuaternion): IAutoMovieSwingTwistChartPosition {
      const d: IAutoMovieVector3 = read(q).direction;
      const swing: number =
        Math.acos(Math.max(-1, Math.min(1, AutoMovieEngineVector3.dot(centre, d)))) /
        radians;
      const azimuth: number =
        swing === 0
          ? 0
          : Math.atan2(AutoMovieEngineVector3.dot(d, e2), AutoMovieEngineVector3.dot(d, e1)) /
            radians;
      const k: number = swing / along(table, azimuth);
      return {
        x: k * Math.cos(azimuth * radians),
        y: k * Math.sin(azimuth * radians),
        twist: engine(q).twist,
      };
    },
    place(at: IAutoMovieSwingTwistChartPosition): IAutoMovieQuaternion {
      const k: number = Math.hypot(at.x, at.y);
      const azimuth: number = k > 0 ? Math.atan2(at.y, at.x) / radians : 0;
      const swing: number = Math.min(k * along(table, azimuth), along(far, azimuth));
      return placed(engineOf(direction(azimuth, swing), at.twist));
    },
  };
}
