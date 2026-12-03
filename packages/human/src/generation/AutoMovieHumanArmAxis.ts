import {
  AutoMovieEngineEnvelope,
  AutoMovieEngineNaturalSpline,
  AutoMovieEngineViewParameter,
} from "@automovie/engine";
import type {
  AutoMovieScalarJet2,
  AutoMovieVector3Jet2,
  AutoMovieVector3Tuple,
  IAutoMovieHumanArmAxis,
  IAutoMovieHumanArmBones,
  IAutoMovieNaturalCubicSpline,
  IAutoMovieViewAxis,
} from "@automovie/interface";

import { AutoMovieHumanArmJet } from "./AutoMovieHumanArmJet";

/**
 * The arm's axis: the bone polyline from the shoulder centre through the elbow
 * centre to the wrist centre and on past the wrist, its corner rounded at the
 * elbow.
 *
 * The heading turns from the humerus onto the forearm over a length of twice
 * `softness` elbow radii (generalization.md: scale the elbow's turn with the
 * elbow's radius), by a smoothstep share renormalised; the walk is the integral
 * of that heading, so the axis has no break in position or tangent. Where the
 * turn is centred is solved so the walk's two straight runs, on the humerus and
 * on the forearm, meet exactly at the elbow centre: the turn's walk runs inside
 * the corner, and the joint centres stay the bones'. Positions inside the turn
 * are the cubic Hermite of samples every {@link STEP} mm with the heading as
 * their derivative, so the axis is C1 and its second derivative follows the
 * heading's turn.
 *
 * The parameter is the walk's arclength from the shoulder centre; it runs on
 * above the shoulder centre (negative) and past the wrist along the forearm.
 */
export namespace AutoMovieHumanArmAxis {
  /**
   * Keep the original section planes at their archived stations. Natural
   * splines continue their origins and directions between measurements; the
   * analytic jet differentiates the orthonormalized chart actually used.
   */
  export function observed(
    planes: readonly IAutoMovieHumanArmAxis.IFixedChart[],
  ): IAutoMovieViewAxis.IAxis {
    const stations: number[] = planes.map(
      (plane: IAutoMovieHumanArmAxis.IFixedChart): number => plane.stationMm,
    );

    /*
     * Reflect the native chart once into capture-world millimetres.
     */
    function world([x, y, z]: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
      return [x, y, -z];
    }

    /*
     * Preserve the observed station parameter when continuing one chart vector.
     */
    function vector(
      read: (p: IAutoMovieHumanArmAxis.IFixedChart) => AutoMovieVector3Tuple,
    ): (s: number) => AutoMovieVector3Jet2 {
      const components: AutoMovieVector3Tuple[] = planes.map(read);
      const splines: IAutoMovieNaturalCubicSpline[] = [0, 1, 2].map(
        (k: number): IAutoMovieNaturalCubicSpline =>
          AutoMovieEngineNaturalSpline.create(
            stations,
            components.map((p: AutoMovieVector3Tuple): number => p[k]!),
          ),
      );
      return (s: number): AutoMovieVector3Jet2 => [
        AutoMovieEngineNaturalSpline.read(splines[0]!, s),
        AutoMovieEngineNaturalSpline.read(splines[1]!, s),
        AutoMovieEngineNaturalSpline.read(splines[2]!, s),
      ];
    }
    const origin: (s: number) => AutoMovieVector3Jet2 = vector(
      (p: IAutoMovieHumanArmAxis.IFixedChart): AutoMovieVector3Tuple =>
        world(p.originMm),
    );
    const across: (s: number) => AutoMovieVector3Jet2 = vector(
      (p: IAutoMovieHumanArmAxis.IFixedChart): AutoMovieVector3Tuple =>
        world(p.u),
    );
    const up: (s: number) => AutoMovieVector3Jet2 = vector(
      (p: IAutoMovieHumanArmAxis.IFixedChart): AutoMovieVector3Tuple => {
        const [x, y, z]: AutoMovieVector3Tuple = world(p.v);
        return [-x, -y, -z];
      },
    );

    /*
     * Orthonormalize the continued frame and retain its analytic derivatives.
     */
    function frame(s: number): IObservedFrameResult {
      const u: AutoMovieVector3Jet2 = AutoMovieHumanArmJet.unit(across(s));
      const normal: AutoMovieVector3Jet2 = AutoMovieHumanArmJet.unit(
        AutoMovieHumanArmJet.cross(up(s), u),
      );
      return { origin: origin(s), u, v: AutoMovieHumanArmJet.cross(u, normal) };
    }
    return {
      at: (s: number): ReturnType<IAutoMovieViewAxis.IAxis["at"]> => {
        const f: ReturnType<typeof frame> = frame(s);
        return {
          origin: AutoMovieHumanArmJet.value(f.origin),
          u: AutoMovieHumanArmJet.value(f.u),
          v: AutoMovieHumanArmJet.value(f.v),
        };
      },
      jet: (
        s: number,
        parameter?: Parameters<NonNullable<IAutoMovieViewAxis.IAxis["jet"]>>[1],
      ): ReturnType<NonNullable<IAutoMovieViewAxis.IAxis["jet"]>> => {
        const f: ReturnType<typeof frame> = frame(s);
        const inverse: [number, number] | null =
          parameter === undefined
            ? [1, 0]
            : AutoMovieEngineViewParameter.inverseJet(parameter, s);
        if (inverse === null) return null;
        const [sx, sxx]: [number, number] = inverse;

        /*
         * Apply the caller's parameter jet without changing the physical frame.
         */
        function derivatives(
          vector: AutoMovieVector3Jet2,
        ): AutoMovieVector3Jet2 {
          return vector.map(
            ([
              value,
              first,
              second,
            ]: AutoMovieScalarJet2): AutoMovieScalarJet2 => [
              value,
              first * sx,
              second * sx * sx + first * sxx,
            ],
          ) as AutoMovieVector3Jet2;
        }
        const origin: AutoMovieVector3Jet2 = derivatives(f.origin);
        const u: AutoMovieVector3Jet2 = derivatives(f.u);
        const v: AutoMovieVector3Jet2 = derivatives(f.v);
        return {
          value: {
            origin: AutoMovieHumanArmJet.value(origin),
            u: AutoMovieHumanArmJet.value(u),
            v: AutoMovieHumanArmJet.value(v),
          },
          first: {
            origin: AutoMovieHumanArmJet.first(origin),
            u: AutoMovieHumanArmJet.first(u),
            v: AutoMovieHumanArmJet.first(v),
          },
          second: {
            origin: AutoMovieHumanArmJet.second(origin),
            u: AutoMovieHumanArmJet.second(u),
            v: AutoMovieHumanArmJet.second(v),
          },
        };
      },
    };
  }

  /**
   * The walk for a side's bones.
   *
   * @param bones The bones, left frame.
   * @param soft Half the turn's length, mm.
   */
  export function walk(
    bones: IAutoMovieHumanArmBones.IBones,
    soft: number,
  ): IAutoMovieHumanArmAxis.IAxis {
    const u: AutoMovieVector3Tuple = bones.upper;
    const l: AutoMovieVector3Tuple = bones.lower;
    const smooth = AutoMovieEngineEnvelope.prepareSmooth();

    // The heading turns from the humerus' direction onto the forearm's by a
    // smoothstep share over 2 soft, centred at `middle`.
    function blend(s: number, middle: number): AutoMovieVector3Tuple {
      const w: number = smooth((s - middle + soft) / (2 * soft));
      return unit([
        u[0] + w * (l[0] - u[0]),
        u[1] + w * (l[1] - u[1]),
        u[2] + w * (l[2] - u[2]),
      ]);
    }

    // The turn's samples for a middle, from its start on the humerus to its
    // end on the forearm, integrating the heading by Simpson's rule over each
    // step: the walk's position is the integral of its heading.
    const count: number = Math.max(8, Math.ceil((2 * soft) / STEP));
    function sampled(middle: number): AutoMovieVector3Tuple[] {
      const start: number = middle - soft;
      const out: AutoMovieVector3Tuple[] = [
        plus(bones.shoulder, scale(u, start)),
      ];
      const h: number = (2 * soft) / count;

      for (let i: number = 1; i <= count; i++) {
        const a: AutoMovieVector3Tuple = blend(start + (i - 1) * h, middle);
        const m: AutoMovieVector3Tuple = blend(start + (i - 0.5) * h, middle);
        const b: AutoMovieVector3Tuple = blend(start + i * h, middle);
        const d: AutoMovieVector3Tuple = scale(
          plus(plus(a, scale(m, 4)), b),
          h / 6,
        );
        out.push(plus(out[i - 1]!, d));
      }

      return out;
    }

    // Place the middle so the forearm's run meets the humerus' line at the
    // elbow centre: the corner's distance along the humerus moves one for one
    // with the middle, so a few passes close the miss.
    let middle: number = bones.humerus;
    let points: AutoMovieVector3Tuple[] = sampled(middle);
    for (let pass: number = 0; pass < PASSES; pass++) {
      const corner: number = cornerAlong(bones.shoulder, u, points[count]!, l);
      middle += bones.humerus - corner;
      points = sampled(middle);
    }

    const end: AutoMovieVector3Tuple = points[count]!;
    const start: number = middle - soft;
    const finish: number = middle + soft;
    const h: number = (2 * soft) / count;
    const tangents: readonly AutoMovieVector3Tuple[] = points.map(
      (_point, index): AutoMovieVector3Tuple =>
        scale(blend(start + index * h, middle), h),
    );

    // The forearm's run past the turn: from the turn's end along the forearm,
    // measured from the elbow centre, which the corner has been placed on.
    const beyond: number = dot(sub(end, bones.elbow), l);
    function heading(s: number): AutoMovieVector3Tuple {
      return s <= start ? u : s >= finish ? l : blend(s, middle);
    }
    function at(s: number): AutoMovieVector3Tuple {
      if (s <= start) return plus(bones.shoulder, scale(u, s));
      if (s >= finish) return plus(end, scale(l, s - finish));

      // Inside the turn the axis is the cubic Hermite of its samples with the
      // heading as their derivative, so it is C1 with the straight runs.
      const x: number = (s - start) / h;
      const i: number = Math.min(count - 1, Math.floor(x));
      const t: number = x - i;
      const a: AutoMovieVector3Tuple = points[i]!;
      const b: AutoMovieVector3Tuple = points[i + 1]!;
      const ta: AutoMovieVector3Tuple = tangents[i]!;
      const tb: AutoMovieVector3Tuple = tangents[i + 1]!;
      const h00: number = 2 * t ** 3 - 3 * t ** 2 + 1;
      const h10: number = t ** 3 - 2 * t ** 2 + t;
      const h01: number = -2 * t ** 3 + 3 * t ** 2;
      const h11: number = t ** 3 - t ** 2;

      return [0, 1, 2].map(
        (k: number): number =>
          h00 * a[k]! + h10 * ta[k]! + h01 * b[k]! + h11 * tb[k]!,
      ) as AutoMovieVector3Tuple;
    }

    return {
      at,
      heading,
      elbow: middle,
      fore: (d: number): number =>
        d >= beyond
          ? finish + (d - beyond)
          : middle + ((finish - middle) * Math.max(0, d)) / beyond,
      upper: (d: number): number =>
        d <= start
          ? d
          : start +
            ((middle - start) * (Math.min(bones.humerus, d) - start)) /
              (bones.humerus - start),
      soft,
    };
  }

  interface IObservedFrameResult {
    origin: AutoMovieVector3Jet2;
    u: AutoMovieVector3Jet2;
    v: AutoMovieVector3Jet2;
  }
}

/*
 * Spacing of the turn's samples, mm.
 */
const STEP: number = 0.25;

/*
 * Passes placing the turn's middle; each leaves a fraction of the last miss.
 */
const PASSES: number = 4;

/*
 * Where, along the humerus' line from the shoulder centre, it passes closest to
 * the forearm's line through a point.
 */
function cornerAlong(
  origin: AutoMovieVector3Tuple,
  u: AutoMovieVector3Tuple,
  point: AutoMovieVector3Tuple,
  l: AutoMovieVector3Tuple,
): number {
  const w: AutoMovieVector3Tuple = sub(origin, point);
  const p: number = dot(u, l);
  const q: number = dot(u, w);
  const r: number = dot(l, w);
  return (p * r - q) / (1 - p * p);
}

function sub(
  a: AutoMovieVector3Tuple,
  b: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function plus(
  a: AutoMovieVector3Tuple,
  b: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

function scale(a: AutoMovieVector3Tuple, s: number): AutoMovieVector3Tuple {
  return [a[0] * s, a[1] * s, a[2] * s];
}

function dot(a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function unit(a: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
  const l: number = Math.hypot(a[0], a[1], a[2]);
  return [a[0] / l, a[1] / l, a[2] / l];
}
