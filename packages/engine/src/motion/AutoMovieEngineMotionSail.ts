import type {
  IAutoMovieMotionPreparationSuccess,
  IAutoMovieVector3,
} from "@automovie/interface";

import { pendingKernel } from "../internal/pendingKernel";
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

    /** The slip to leeward, degrees. */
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
    /** The steady state before it, as `steady` gives it. */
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

    /** The centre of mass ahead of the transom, metres, positive. */
    centre: number;

    /** The speed, metres per second, positive. */
    speed: number;

    /** The water's density, kilograms per cubic metre; fresh when absent. */
    density?: number;
  }

  /** A planing attitude. */
  export interface IPlaning {
    /** The bow's rise from its attitude at rest, degrees. */
    trim: number;

    /** The centre of mass's rise from rest, metres. */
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
   * A polar and righting-arm curve remain necessary to establish the balance.
   *
   * @param props The hull, sails, wind and heading.
   * @returns The steady state, or a refusal: `size` (axis `hull` or `sails[i]`)
   *   with a figure not positive: give one that is; `luff` (axis `heading`) too
   *   close to the wind: use one in `feasible`; `capsize` (axis `sails`) past
   *   `vanishing`: reef the sails or bear away.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function steady(
    props: ISail,
  ):
    | IAutoMovieMotionPreparationSuccess<ISteady>
    | IAutoMovieEngineRefusal<RefusalKind> {
    return pendingKernel("AutoMovieEngineMotionSail.steady", [props]);
  }

  /**
   * Plans a tack or a jibe from one heading to another.
   *
   * The heading runs on `AutoMovieEngineMotionProfile`, and the boom crosses as
   * the wind passes the bow or the stern.
   *
   * Crossing a heading can be timed by the profile. A heel bound during the
   * manoeuvre still needs a roll model or authored transient response.
   *
   * @param props The state before, the heading after and the turn.
   * @returns The manoeuvre, or a refusal: `luff` (axis `heading`) too close to
   *   the wind: use one in `feasible`; `capsize` (axis `rate`) past
   *   `vanishing`: turn slower.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function turn(
    props: ITurn,
  ):
    | IAutoMovieMotionPreparationSuccess<ITurnPlan>
    | IAutoMovieEngineRefusal<RefusalKind> {
    return pendingKernel("AutoMovieEngineMotionSail.turn", [props]);
  }

  /**
   * Solves the trim, rise and resistance of a hard-chine hull at speed.
   *
   * See OpenPlaning 8c2550ec34d1ff9d2322ff05a65406a53fc940f3, MIT,
   * `openplaning/openplaning.py`, `PlaningBoat.get_steady_trim` and
   * `check_porpoising`. Its porpoising chart covers 0 to 20 degrees of
   * deadrise. Rise from rest also needs a static waterline datum.
   *
   * @param props The hull and its speed.
   * @returns The attitude, or a refusal: `size` (axis `mass`, `beam`,
   *   `deadrise` or `centre`) out of range: fix it; `speed` (axis `speed`)
   *   outside planing's range: use one in `feasible`; `porpoise` (axis
   *   `centre`) for an unstable trim: move the mass ahead.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function plane(
    props: IPlane,
  ):
    | IAutoMovieMotionPreparationSuccess<IPlaning>
    | IAutoMovieEngineRefusal<RefusalKind> {
    return pendingKernel("AutoMovieEngineMotionSail.plane", [props]);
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
