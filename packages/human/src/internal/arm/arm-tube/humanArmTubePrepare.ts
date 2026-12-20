import {
  AutoMovieGeometryLoftRelief,
  AutoMovieGeometryNaturalSpline,
  AutoMovieGeometryPlanarHull,
  AutoMovieGeometryPolarSector,
  AutoMovieGeometrySolidVector,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanArmAxis,
  IAutoMovieHumanArmTube,
  IAutoMovieLoftRelief,
  IAutoMovieNaturalCubicSpline,
} from "@automovie/interface";

import type { AutoMovieHumanArmTube } from "../../../generation/anatomy/AutoMovieHumanArmTube";
import { normalizeHumanDirection as unit } from "../../kinematics/direction/normalizeHumanDirection";

/**
 * Prepare a normalized tube and its unit hulls for successive girth laws.
 *
 * @param axis The walk.
 * @param shape Normalised section at a walk length.
 * @param reliefs Windows over `(s, theta)`, heights in shares of the scale.
 * @param from First walk length the scale is solved at; held before it.
 * @param to Last walk length the scale is solved at; held past it.
 * @returns The tube for a target girth law in millimetres by walk length.
 */
export function humanArmTubePrepare(
  axis: IAutoMovieHumanArmAxis.IAxis,
  shape: IAutoMovieHumanArmTube.BuildShape,
  reliefs: readonly IAutoMovieLoftRelief[],
  from: number,
  to: number,
): (target: IAutoMovieHumanArmTube.BuildTarget) => ITube {
  // The normalised radius at a walk length and angle: the sectors' polar
  // section plus the reliefs' heights, with its first two angle derivatives
  // so a guide can publish its jet.
  function prepareUnitRadius(
    s: number,
  ): (theta: number) => [number, number, number] {
    const own: IAutoMovieHumanArmTube.IShape = shape(s);
    return (theta: number): [number, number, number] => {
      const r: [number, number, number] = AutoMovieGeometryPolarSector.radius(
        own.guides,
        own.fullness,
        theta,
      );
      for (const relief of reliefs) {
        const j: number[] = AutoMovieGeometryLoftRelief.jet(relief, s, theta);
        r[0] += j[0]!;
        r[1] += j[2]!;
        r[2] += j[5]!;
      }
      return r;
    };
  }

  // The hull perimeter of the normalised section times a scale: a taut tape
  // lies on the hull, and the hull is linear in the scale.
  const perimeter = AutoMovieGeometryPlanarHull.preparePerimeter(0, 1);
  function hullOf(s: number, k: number): number {
    const radius = prepareUnitRadius(s);
    return perimeter(
      HULL_PHASES.map(({ angle, cosine, sine }): [number, number] => {
        const r: number = k * radius(angle)[0];
        return [r * cosine, r * sine];
      }),
    );
  }

  // The scale on a grid of walk lengths, each solved exactly against its
  // section's hull, read between by the natural spline.
  const count: number = Math.max(2, Math.ceil((to - from) / GRID));
  const xs: number[] = Array.from(
    { length: count + 1 },
    (_: unknown, i: number): number => from + ((to - from) * i) / count,
  );
  const unitHulls: number[] = xs.map((s: number): number => hullOf(s, 1));

  // The section's axes: forward across the heading, and the heading crossed
  // with forward, which is lateral on the left side.
  function frame(
    s: number,
  ): [AutoMovieVector3Tuple, AutoMovieVector3Tuple] {
    const h: AutoMovieVector3Tuple = axis.heading(s);
    const k: number = h[0];
    const f: AutoMovieVector3Tuple = unit([1 - k * h[0], -k * h[1], -k * h[2]]);

    return [f, AutoMovieGeometrySolidVector.cross(h, f)];
  }

  return (
    target: IAutoMovieHumanArmTube.BuildTarget,
  ): ITube => {
    const ks: number[] = xs.map(
      (s: number, index: number): number => target(s) / unitHulls[index]!,
    );
    const spline: IAutoMovieNaturalCubicSpline =
      AutoMovieGeometryNaturalSpline.create(xs, ks);
    function scale(s: number): number {
      return AutoMovieGeometryNaturalSpline.evaluate(
        spline,
        Math.min(to, Math.max(from, s)),
      );
    }
    function prepareRadius(
      s: number,
    ): (theta: number) => [number, number, number] {
      const k: number = scale(s);
      const radius = prepareUnitRadius(s);
      return (theta: number): [number, number, number] => {
        const r: [number, number, number] = radius(theta);
        return [k * r[0], k * r[1], k * r[2]];
      };
    }
    function atStation(s: number) {
      const c: AutoMovieVector3Tuple = axis.at(s);
      const [f, g] = frame(s);
      const radius = prepareRadius(s);
      return (
        theta: number,
        cosine: number,
        sine: number,
      ): AutoMovieVector3Tuple => {
        const r: number = radius(theta)[0];
        const x: number = r * cosine;
        const z: number = r * sine;
        return [
          c[0] + x * f[0] + z * g[0],
          c[1] + x * f[1] + z * g[1],
          c[2] + x * f[2] + z * g[2],
        ];
      };
    }
    function prepareStation(
      s: number,
    ): (theta: number) => AutoMovieVector3Tuple {
      const point = atStation(s);
      return (theta: number): AutoMovieVector3Tuple =>
        point(theta, Math.cos(theta), Math.sin(theta));
    }
    function preparePhase(theta: number): (s: number) => AutoMovieVector3Tuple {
      const cosine: number = Math.cos(theta);
      const sine: number = Math.sin(theta);
      return (s: number): AutoMovieVector3Tuple =>
        atStation(s)(theta, cosine, sine);
    }
    return {
      axis,
      frame,
      prepareRadius,
      surface: (s: number, theta: number): AutoMovieVector3Tuple =>
        atStation(s)(theta, Math.cos(theta), Math.sin(theta)),
      prepareStation,
      preparePhase,
      scale,
      girth: (s: number): number => hullOf(s, scale(s)),
    };
  };
}

type ITube = AutoMovieHumanArmTube.ITube;

/**
 * Spacing of the scale's grid along the walk, mm.
 */
const GRID: number = 2;

/**
 * Angles of a section's hull.
 */
const GIRTH_PHASES: number = 256;

const HULL_PHASES = Array.from({ length: GIRTH_PHASES }, (_, i: number) => {
  const angle: number = (2 * Math.PI * i) / GIRTH_PHASES;
  return { angle, cosine: Math.cos(angle), sine: Math.sin(angle) };
});
