import type {
  IAutoMovieMotionPreparationSuccess,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineMotionProfile } from "./AutoMovieEngineMotionProfile";
import { AutoMovieEngineMath } from "../math/AutoMovieEngineMath";
import { AutoMovieEngineEnvelope } from "./AutoMovieEngineEnvelope";
import type { IAutoMovieEngineRefusal } from "./IAutoMovieEngineRefusal";

/**
 * A sailing hull's speed, heel and manoeuvres, and a motorboat's planing
 * attitude and wake.
 *
 * Use it to choose a hull's speed and tilt, then drive it with a `hull`
 * vehicle. For waves under it use `AutoMovieEngineWaterSurface`, and for
 * buoyancy `AutoMovieEngineMotionHydrodynamics`.
 *
 * Skill and seed change nothing here.
 */
export namespace AutoMovieEngineMotionSail {
  /** One sail. */
  export interface ISailPlan {
    /** The area, square metres, positive. */
    area: number;

    /** The centre of effort above the waterline, metres, positive. */
    height: number;

    /** The least angle to the wind it draws at, degrees; 25 when absent. */
    luff?: number;
  }

  /** A sailing hull. */
  export interface IHull {
    /** The displaced mass, kilograms, positive. */
    mass: number;

    /** The waterline's length, metres, positive. */
    length: number;

    /** The waterline's beam, metres, positive. */
    beam: number;

    /** The wetted area, square metres, positive. */
    wetted: number;

    /** The metacentric height, metres, positive. */
    metacentre: number;

    /** The keel's area, square metres, positive. */
    keel: number;

    /** The keel's centre below the waterline, metres, positive. */
    depth: number;

    /** The heel it capsizes past, degrees, 0 to 180. */
    vanishing: number;
  }

  /** A hull under sail on one heading. */
  export interface ISail {
    /** The hull. */
    hull: IHull;

    /** The sails, at least one. */
    sails: readonly ISailPlan[];

    /** The true wind, world metres per second, along the way it blows. */
    wind: IAutoMovieVector3;

    /** Degrees about +Y from +Z toward +X. */
    heading: number;

    /** The water's density, kilograms per cubic metre; fresh when absent. */
    density?: number;
  }

  /** A steady state under sail. */
  export interface ISteady {
    /** Metres per second ahead. */
    speed: number;

    /** The slip to leeward, degrees, positive to port. */
    leeway: number;

    /** Degrees, positive with the left side up. */
    heel: number;

    /** The boom's angle from the centreline, degrees, positive to the left. */
    boom: number;

    /** The apparent wind, world metres per second. */
    apparent: IAutoMovieVector3;

    /** The sail force, newtons, world. */
    force: IAutoMovieVector3;

    /** The side the boom lies on; its change is a tack or a jibe. */
    tack: "port" | "starboard";
  }

  /** A manoeuvre through the wind. */
  export interface ITurn {
    /** Inputs to the steady sailing state before the turn. */
    before: ISail;

    /** The heading after it, degrees. */
    heading: number;

    /** The film second the helm goes over. */
    start: number;

    /** The turning speed, degrees per second, positive. */
    rate: number;

    /** Degrees a second squared the turn may start and end with, positive. */
    acceleration: number;
  }

  /** A manoeuvre by time. */
  export interface ITurnPlan {
    /** A bow through the wind is a tack, and a stern a jibe. */
    type: "tack" | "jibe";

    /** The film second the boom crosses. */
    crossing: number;

    /** The film second it ends. */
    end: number;

    /** The steady figures at a film second, with the heading turned through. */
    at: (t: number) => ITurnState;
  }

  /** A manoeuvre at one second. */
  export interface ITurnState extends ISteady {
    /** Degrees about +Y from +Z toward +X. */
    heading: number;
  }

  /** A hard-chine hull at speed. */
  export interface IPlane {
    /** The mass, kilograms, positive. */
    mass: number;

    /** The chine beam, metres, positive. */
    beam: number;

    /** The bottom's rise from keel to chine, degrees, 0 to 60. */
    deadrise: number;

    /** Static keel immersion at the longitudinal centre of mass, metres. */
    draft: number;

    /** The centre of mass ahead of the transom, metres, positive. */
    centre: number;

    /** The speed, metres per second, positive. */
    speed: number;

    /** The water's density, kilograms per cubic metre; fresh when absent. */
    density?: number;
  }

  /** A planing attitude. */
  export interface IPlaning {
    /** Running bow-up keel angle relative to the waterline, degrees. */
    trim: number;

    /** Rise of the keel station below the centre of mass from rest, metres. */
    rise: number;

    /** The wetted keel length, metres. */
    wetted: number;

    /** The resistance, newtons. */
    resistance: number;
  }

  /** A hull's wake pattern behind it in deep water. */
  export interface IWake {
    /** The speed, metres per second, positive. */
    speed: number;

    /** The hull's waterline length, metres, positive. */
    length: number;

    /** The bow crest's amplitude before shoulder depression and low-speed fade, metres. */
    height: number;
  }

  /** Why a hull is refused. */
  export type RefusalKind = "size" | "luff" | "capsize" | "speed" | "porpoise";

  /**
   * Solves the speed, leeway and heel a hull settles at on one heading.
   *
   * See hrosailing c5ac7569070663f701f83b9c7d09eafa81a4f541, Apache-2.0,
   * `hrosailing/core/computing.py`, `convert_true_wind_to_apparent`.
   * Uses a flat plate sheeted halfway to the true wind, quadratic hull and keel
   * drag, and metacentric righting. These are visual equilibrium estimates.
   *
   * @param props The hull, sails, wind and heading.
   * @returns The steady state, or a refusal: `size` (axis `hull` or `sails[i]`)
   *   with a figure not positive: give one that is; `luff` (axis `heading`) too
   *   close to the wind: use one in `feasible`; `capsize` (axis `sails`) past
   *   `vanishing`: reef the sails or bear away.
   */
  export function steady(
    props: ISail,
  ):
    | IAutoMovieMotionPreparationSuccess<ISteady>
    | IAutoMovieEngineRefusal<RefusalKind> {
    const { hull, wind, sails, heading, density = 1000 } = props;
    for (const [axis, value] of Object.entries(hull))
      if (axis === "vanishing" ? value < 0 : value <= 0)
        return refused("size", "hull." + axis, value);
    if (hull.vanishing > 180)
      return refused("size", "hull.vanishing", hull.vanishing);
    if (density <= 0) return refused("size", "density", density);
    if (!sails.length) return refused("size", "sails", 0);
    const yaw = heading * RAD;
    const forward = Math.sin(yaw) * wind.x + Math.cos(yaw) * wind.z;
    const across = Math.cos(yaw) * wind.x - Math.sin(yaw) * wind.z;
    const angle =
      forward === 0 && across === 0
        ? 0
        : Math.atan2(Math.abs(across), -forward);
    let area = 0;
    let moment = 0;
    let minLuff = 180;
    for (const [i, sail] of sails.entries()) {
      const luff = sail.luff ?? 25;
      if (sail.area <= 0 || sail.height <= 0 || luff < 0 || luff > 180)
        return refused(
          "size",
          "sails[" + i + "]",
          sail.area <= 0 ? sail.area : sail.height <= 0 ? sail.height : luff,
        );
      minLuff = Math.min(minLuff, luff);
      if (angle >= luff * RAD) {
        area += sail.area;
        moment += sail.area * (sail.height + hull.depth);
      }
    }
    if (!area && (forward || across)) {
      const upwind = Math.atan2(-wind.x, -wind.z) / RAD;
      return {
        ...refused("luff", "heading", heading),
        feasible: {
          type: "range",
          minimum: upwind + minLuff,
          maximum: upwind + 360 - minLuff,
          unit: "degrees",
        },
      };
    }
    const normalAhead = Math.sin(angle / 2);
    const normalAcross = (across < 0 ? -1 : 1) * Math.cos(angle / 2);
    const drive = Math.sqrt(
      (1.225 * area * normalAhead) / (density * 0.008 * hull.wetted),
    );
    const slip =
      Math.sign(normalAcross) *
      Math.sqrt(
        (1.225 * area * Math.abs(normalAcross)) / (density * hull.keel),
      );
    const pressureSpeed =
      Math.max(0, forward * normalAhead + across * normalAcross) /
      (1 + drive * normalAhead + slip * normalAcross);
    const speed = drive * pressureSpeed;
    const drift = slip * pressureSpeed;
    const pressure = 0.5 * 1.225 * pressureSpeed ** 2;
    const heel =
      Math.atan2(
        -pressure * normalAcross * moment,
        hull.mass * 9.81 * hull.metacentre,
      ) / RAD;
    if (Math.abs(heel) > hull.vanishing)
      return refused("capsize", "sails", Math.abs(heel));
    const world = (ahead: number, left: number): IAutoMovieVector3 => ({
      x: ahead * Math.sin(yaw) + left * Math.cos(yaw),
      y: 0,
      z: ahead * Math.cos(yaw) - left * Math.sin(yaw),
    });
    const velocity = world(speed, drift);
    return {
      success: true,
      value: {
        speed,
        leeway: Math.atan2(drift, speed) / RAD,
        heel,
        boom: ((across < 0 ? -1 : 1) * angle) / (2 * RAD),
        apparent: { x: wind.x - velocity.x, y: wind.y, z: wind.z - velocity.z },
        force: world(
          pressure * area * normalAhead,
          pressure * area * normalAcross,
        ),
        tack: across < 0 ? "starboard" : "port",
      },
    };
  }

  /**
   * Plans a tack or a jibe from one heading to another.
   *
   * The heading runs on `AutoMovieEngineMotionProfile`, and the boom crosses as
   * the wind passes the bow or the stern.
   *
   * Blends the endpoint attitudes through an upright boom crossing. Peak
   * centripetal acceleration bounds the additional quasi-static heel.
   *
   * @param props The state before, the heading after and the turn.
   * @returns The manoeuvre, or a refusal: `luff` (axis `heading`) too close to
   *   the wind: use one in `feasible`; `capsize` (axis `rate`) past
   *   `vanishing`: turn slower.
   */
  export function turn(
    props: ITurn,
  ):
    | IAutoMovieMotionPreparationSuccess<ITurnPlan>
    | IAutoMovieEngineRefusal<RefusalKind> {
    const { before, heading, start, rate, acceleration } = props;
    if (rate <= 0) return refused("size", "rate", rate);
    if (acceleration <= 0) return refused("size", "acceleration", acceleration);
    const first = steady(before);
    if (!first.success) return first;
    const last = steady({ ...before, heading });
    if (!last.success) return last;
    const from = before.heading;
    const travel = wrap(heading - from);
    if (before.wind.x === 0 && before.wind.z === 0)
      return refused("luff", "heading", heading);
    const downwind = Math.atan2(before.wind.x, before.wind.z) / RAD;
    const stern = wrap(downwind - from);
    const bow = wrap(downwind + 180 - from);
    const through = (delta: number): boolean =>
      travel !== 0 && delta / travel > 0 && delta / travel < 1;
    if (!through(stern) && !through(bow))
      return refused("luff", "heading", heading);
    const jibe = through(stern);
    const fraction = (jibe ? stern : bow) / travel;
    const plan = AutoMovieEngineMotionProfile.prepare({
      type: "trapezoid",
      from: 0,
      to: 1,
      start,
      rate: rate / Math.abs(travel),
      acceleration: acceleration / Math.abs(travel),
    });
    const crossing = AutoMovieEngineMath.bracketedRoot(
      (t) => plan.at(t).value - fraction,
      start,
      plan.end,
      1e-9,
    );
    const peakRate = Math.min(rate, Math.sqrt(acceleration * Math.abs(travel)));
    const addedHeel =
      Math.atan(
        (Math.max(first.value.speed, last.value.speed) *
          peakRate *
          RAD *
          before.hull.depth) /
          (9.81 * before.hull.metacentre),
      ) / RAD;
    if (
      addedHeel +
        Math.max(Math.abs(first.value.heel), Math.abs(last.value.heel)) >
      before.hull.vanishing
    )
      return refused("capsize", "rate", rate);
    const speedChange = last.value.speed - first.value.speed;
    const { x: windX, y: windY, z: windZ } = before.wind;
    const forceChange = {
      x: last.value.force.x - first.value.force.x,
      z: last.value.force.z - first.value.force.z,
    };
    return {
      success: true,
      value: {
        type: jibe ? "jibe" : "tack",
        crossing,
        end: plan.end,
        at(t) {
          const progress = plan.at(t).value;
          const entering = t < crossing;
          const side = entering ? first.value : last.value;
          const weight = entering
            ? 1 - progress / fraction
            : (progress - fraction) / (1 - fraction);
          const heading = from + travel * progress;
          const speed = first.value.speed + speedChange * progress;
          const leeway = side.leeway * weight;
          const drift = speed * Math.tan(leeway * RAD);
          const sin = Math.sin(heading * RAD);
          const cos = Math.cos(heading * RAD);
          return {
            heading,
            speed,
            heel: side.heel * weight,
            boom: side.boom * weight,
            leeway,
            tack: side.tack,
            force: jibe
              ? {
                  x: first.value.force.x + forceChange.x * progress,
                  y: 0,
                  z: first.value.force.z + forceChange.z * progress,
                }
              : { x: side.force.x * weight, y: 0, z: side.force.z * weight },
            apparent: {
              x: windX - speed * sin - drift * cos,
              y: windY,
              z: windZ - speed * cos + drift * sin,
            },
          };
        },
      },
    };
  }

  /**
   * Solves the trim, rise and resistance of a hard-chine hull at speed.
   *
   * See OpenPlaning 8c2550ec34d1ff9d2322ff05a65406a53fc940f3, MIT,
   * `openplaning/openplaning.py`, `PlaningBoat.get_steady_trim` and
   * `check_porpoising`. Its porpoising chart covers 0 to 20 degrees of
   * deadrise. Pressure acts under the centre of mass. Resistance includes
   * pressure drag and smooth-plate friction. Rise is the static draft minus
   * the running immersion at the same keel station.
   *
   * @see {@link https://www.ittc.info/media/11780/75-02-02-01.pdf | ITTC resistance test, section 3.3.3}
   *
   * @param props The hull and its speed.
   * @returns The attitude, or a refusal: `size` (axis `mass`, `beam`,
   *   `deadrise`, `centre`, `density` or `draft`) out of range: fix it; `speed` (axis `speed`)
   *   outside planing's range: use one in `feasible`; `porpoise` (axis
   *   `centre`) for an unstable trim: move the mass ahead.
   */
  export function plane(
    props: IPlane,
  ):
    | IAutoMovieMotionPreparationSuccess<IPlaning>
    | IAutoMovieEngineRefusal<RefusalKind> {
    const {
      mass,
      beam,
      centre,
      speed,
      deadrise,
      density = 1000,
      draft,
    } = props;
    for (const [axis, value] of Object.entries({ mass, beam, centre, density }))
      if (value <= 0) return refused("size", axis, value);
    if (deadrise < 0 || deadrise > 60)
      return refused("size", "deadrise", deadrise);
    if (!Number.isFinite(draft) || draft < 0)
      return refused("size", "draft", draft);
    const scale = Math.sqrt(9.81 * beam);
    const froude = speed / scale;
    if (froude <= 0.6 || froude >= 13)
      return {
        ...refused("speed", "speed", speed),
        feasible: {
          type: "range",
          minimum: 0.6 * scale,
          maximum: 13 * scale,
          unit: "m/s",
        },
      };
    const arm = (ratio: number): number =>
      ratio *
      beam *
      (0.75 - ratio ** 2 / (5.21 * froude ** 2 + 2.39 * ratio ** 2));
    if (centre >= arm(4)) return refused("size", "centre", centre);
    const ratio = AutoMovieEngineMath.bracketedRoot(
      (r) => arm(r) - centre,
      0,
      4,
      1e-10,
    );
    const lift = (mass * 9.81) / (0.5 * density * speed ** 2 * beam ** 2);
    const correction = 0.0065 * deadrise;
    const flat =
      correction === 0
        ? lift
        : AutoMovieEngineMath.bracketedRoot(
            (c) => c - correction * c ** 0.6 - lift,
            lift,
            2 * lift + (2 * correction) ** 2.5,
            1e-12,
          );
    const trim =
      (flat /
        (0.012 * Math.sqrt(ratio) + (0.0055 * ratio ** 2.5) / froude ** 2)) **
      (1 / 1.1);
    const x = Math.sqrt(lift / 2);
    if (deadrise <= 20 && x >= 0.13 && x <= 0.3) {
      const a = ((-376.37 * x + 329.74) * x - 38.485) * x + 1.3415;
      const b = ((-356.05 * x + 314.36) * x - 41.674) * x + 3.5786;
      const c = ((-254.51 * x + 239.65) * x - 23.936) * x + 3.0195;
      const u = deadrise / 10;
      if (
        trim >
        (a * (u - 1) * (u - 2)) / 2 - b * u * (u - 2) + (c * u * (u - 1)) / 2
      )
        return refused("porpoise", "centre", centre);
    }
    if (trim >= 90) return refused("speed", "speed", speed);
    const pitch = trim * RAD;
    const wetted =
      beam * (ratio + Math.tan(deadrise * RAD) / (4 * Math.tan(pitch)));
    const friction =
      0.075 / (Math.log10((speed * ratio * beam) / 1e-6) - 2) ** 2;
    return {
      success: true,
      value: {
        trim,
        wetted,
        rise: draft + (centre - wetted) * Math.sin(pitch),
        resistance:
          mass * 9.81 * Math.tan(pitch) +
          (0.5 * density * speed ** 2 * ratio * beam ** 2 * friction) /
            (Math.cos(deadrise * RAD) * Math.cos(pitch)),
      },
    };
  }

  /**
   * Prepares the elevation of a straight-running hull's wake.
   *
   * A visual approximation combines transverse and divergent crests, a bow
   * crest and a shoulder trough. Its wake arms follow the 19.47-degree Kelvin
   * wedge with finite-width envelopes. Beam is `length / 3.8`.
   *
   * @param props The hull and its constant speed.
   * @returns A reader of a point in hull coordinates, metres from midships
   *   with +Z ahead. It returns elevation above still water in metres.
   */
  export function prepareWake(
    props: IWake,
  ): (point: IAutoMovieVector3) => number {
    const { speed, length, height }: IWake = props;
    if (speed <= 0.4 || length <= 0 || height <= 0) return (): number => 0;
    const smooth: (ratio: number) => number =
      AutoMovieEngineEnvelope.prepareSmooth();
    const amplitude: number = (height / 1.45) * smooth((speed - 0.4) / 1.8);
    const halfLength: number = length / 2;
    const beam: number = length / 3.8;
    const halfBeam: number = beam / 2;
    const inverseBeam: number = 1 / beam;
    const inverseTail: number =
      1 / (1.35 * beam * (6 + Math.min(1.4, speed / 7) * 9));
    const beamQuarter: number = beam * 0.25;
    const armBase: number = beam * 0.14;
    const wedgeWidth: number = beam * 1.6 + 2;
    const centreInner: number = beam * 0.8;
    const centreOuter: number = beam * 2.2;
    const centreFloor: number = beam * 1.2;
    const bow: number = halfLength + beam * 0.2;
    const shoulder: number = beam * 0.7;
    const bowWidth: number = 1 / (beam * 0.85);
    const shoulderWidth: number = 1 / (beam * 1.5);
    const waveNumber: number = 9.81 / Math.max(4, speed ** 2);
    const divergentAlong: number = waveNumber / Math.cos(0.96);
    const divergentAcross: number = divergentAlong * Math.tan(0.96);
    return (point: IAutoMovieVector3): number => {
      const lateral: number = Math.abs(point.x);
      const run: number = halfLength - point.z;
      const crestRadius: number = Math.hypot(lateral, point.z - bow) * bowWidth;
      const troughRadius: number =
        Math.hypot(lateral, point.z - shoulder) * shoulderWidth;
      const bowWave: number =
        1.45 * Math.exp(-Math.min(20, crestRadius ** 2)) -
        0.55 * Math.exp(-Math.min(20, troughRadius ** 2));
      const behind: number = smooth((run * inverseBeam + 0.3) / 0.8);
      const tail: number = AutoMovieEngineMath.clampUnitInterval(
        1 + point.z * inverseTail,
      );
      const wedgeLine: number = run * KELVIN_SLOPE;
      const wedge: number =
        1 - smooth((lateral - wedgeLine - halfBeam) / wedgeWidth);
      if (behind === 0 || tail === 0 || wedge === 0) return amplitude * bowWave;
      const radius: number = Math.max(1, run * inverseBeam);
      const centre: number =
        1 -
        smooth(
          (lateral - centreInner) /
            (Math.max(wedgeLine + centreOuter, centreFloor) - centreInner),
        );
      const transverse: number =
        (0.5 *
          centre *
          Math.cos(
            waveNumber *
              (run - (1.35 * lateral ** 2) / Math.max(run, halfBeam)),
          )) /
        Math.sqrt(radius);
      const armOffset: number =
        (lateral - wedgeLine - beamQuarter) /
        Math.max(0.4, armBase + run * 0.022);
      const envelope: number =
        0.15 + 0.85 * Math.exp(-Math.min(24, (armOffset * 0.5) ** 2));
      const divergent: number =
        (1.05 *
          envelope *
          Math.cos(divergentAlong * run + divergentAcross * lateral)) /
        Math.cbrt(radius);
      return (
        amplitude * (bowWave + (transverse + divergent) * wedge * tail * behind)
      );
    };
  }
}

/*
 * Hull elevation adapted from web-ocean-3d 9a165f2f980700b00ad2863accb033c28c398ed4,
 * src/physics/Wake.ts, Wake.createAccumulateMaterial. The authored crest height
 * replaces the renderer's speed-squared amplitude. The phase is hull-relative.
 *
 * MIT License
 * Copyright (c) 2026 Pranshul Chandhok and the Web Ocean 3D contributors
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */
const KELVIN_SLOPE: number = 1 / Math.sqrt(8);

const RAD: number = Math.PI / 180;

function wrap(angle: number): number {
  return ((((angle + 180) % 360) + 360) % 360) - 180;
}

function refused(
  type: AutoMovieEngineMotionSail.RefusalKind,
  axis: string,
  value: number,
): IAutoMovieEngineRefusal<AutoMovieEngineMotionSail.RefusalKind> {
  const fixes = {
    size: "Supply dimensions in the stated range.",
    luff: "Choose a drawing heading across the wind.",
    capsize: "Reef the sail or reduce the turn rate.",
    speed: "Choose a speed in the planing range.",
    porpoise: "Move the centre of mass forward.",
  };
  return {
    success: false,
    type,
    axis,
    value,
    feasible: null,
    fix: fixes[type],
  };
}
/* OpenPlaning, 8c2550ec34d1ff9d2322ff05a65406a53fc940f3
MIT License

Copyright (c) 2021–2025, Esteban L. Castro-Feliciano

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice (including the next paragraph) shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
*/
