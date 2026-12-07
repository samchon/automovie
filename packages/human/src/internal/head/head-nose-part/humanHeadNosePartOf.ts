import {
  AutoMovieEngineNaturalSpline,
  AutoMovieEngineViewSection,
} from "@automovie/engine";
import type {
  IAutoMovieHumanHeadLayout,
  IAutoMovieHumanHeadPrior,
  IAutoMovieNaturalCubicSpline,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { readHumanQuinticShare } from "../../shape-curves/readHumanQuinticShare";
import { HUMAN_HEAD_PRIOR_PRIOR } from "../head-prior/HUMAN_HEAD_PRIOR_PRIOR";
import { humanHeadSourceAxisOf } from "../head-source-axis/humanHeadSourceAxisOf";
import { HUMAN_HEAD_NOSE_PART_LAYERS } from "./HUMAN_HEAD_NOSE_PART_LAYERS";
import { HUMAN_HEAD_NOSE_PART_ORDER } from "./HUMAN_HEAD_NOSE_PART_ORDER";
import { HUMAN_HEAD_NOSE_PART_SAMPLES } from "./HUMAN_HEAD_NOSE_PART_SAMPLES";

/**
 * The nose's body as a view part.
 *
 * @param plan The landmark skeleton.
 * @param depth How far the axis stands behind the face's profile, mm,
 *   positive.
 * @returns The part, chain name `nose`.
 */
export function humanHeadNosePartOf(
  plan: IAutoMovieHumanHeadLayout,
  depth: number,
): IAutoMovieViewPart {
  const face: IAutoMovieHumanHeadPrior.IFace =
    HUMAN_HEAD_PRIOR_PRIOR.face;
  const knots: readonly number[] = face.profileKnots;
  const dorsum: IAutoMovieNaturalCubicSpline = AutoMovieEngineNaturalSpline.create(
    knots,
    face.dorsum,
  );
  const span: number = plan.nasion - plan.tip;
  function height(v: number): number {
    return plan.tip + v * span;
  }
  const n: [number, number] = plan.landmarks.nasion;
  const sn: [number, number] = plan.landmarks.subnasale;
  /**
   * The own nasal chord, extended only for the buried end under the
   * columella.
   */
  function base(y: number): number {
    return sn[0] + ((n[0] - sn[0]) * (y - sn[1])) / (n[1] - sn[1]);
  }
  // Poles: the profile row's lowest knot under the tip, the nasion over it.
  const low: number = knots[0]!;
  const high: number = 1;
  const bottom: number = height(low);
  const top: number = height(high);
  function theta(y: number): number {
    return y === bottom
      ? 0
      : y === top
        ? Math.PI
        : Math.acos(1 - 2 * ((y - bottom) / (top - bottom)));
  }
  const tipAngle: number = theta(plan.tip);
  const angles: number[] = [
    0,
    tipAngle / 2,
    tipAngle,
    (tipAngle + Math.PI) / 2,
    Math.PI,
  ];
  const forward: (y: number) => number = profile(
    plan,
    base,
    depth,
    bottom,
    top,
    theta,
    angles,
    face,
  );
  const sites: Map<number, string> = new Map(
    Array.from(
      { length: HUMAN_HEAD_NOSE_PART_LAYERS + 1 },
      (_: unknown, i: number): [number, string] => [
        height(low + ((high - low) * i) / HUMAN_HEAD_NOSE_PART_LAYERS),
        `nose.${i}`,
      ],
    ),
  );
  sites.set(bottom, "nose.columella");
  sites.set(top, "nose.nasion");
  sites.set(plan.tip, "nose.pronasale");
  sites.set(
    bottom + (top - bottom) * Math.sin(angles[1]! / 2) ** 2,
    "nose.lower-fairing",
  );
  sites.set(
    bottom + (top - bottom) * Math.sin(angles[3]! / 2) ** 2,
    "nose.upper-fairing",
  );
  const stations: number[] = [...sites.keys()].sort(
    (a: number, b: number): number => a - b,
  );
  function outline(
    value: (y: number) => number,
  ): IAutoMovieViewPart.IOutline {
    return {
      knots: stations.map(
        (station: number): IAutoMovieViewPart.IKnot => ({
          site: sites.get(station)!,
          station,
          value: station === bottom || station === top ? 0 : value(station),
        }),
      ),
    };
  }
  function coordinate(component: 0 | 1 | 2): IAutoMovieViewPart.IOutline {
    return {
      knots: stations.map(
        (station: number): IAutoMovieViewPart.IKnot => ({
          site: sites.get(station)!,
          station,
          value:
            component === 0
              ? base(station) - depth
              : component === 1
                ? station
                : 0,
        }),
      ),
      ...(component === 0
        ? { parameter: { type: "angle" as const, bottom, top } }
        : {}),
    };
  }
  function half(y: number): number {
    return (
      AutoMovieEngineNaturalSpline.evaluate(dorsum, (y - plan.tip) / span) *
      plan.noseWidth
    );
  }
  return {
    name: "nose",
    axis: humanHeadSourceAxisOf(
      { x: coordinate(0), y: coordinate(1), z: coordinate(2) },
      [1, 0, 0],
      [0, 0, 1],
    ),
    stations,
    front: {
      positive: outline((y: number): number => forward(y) - base(y) + depth),
      negative: outline((): number => -depth),
    },
    side: {
      positive: outline(half),
      negative: outline((y: number): number => -half(y)),
    },
    fullness: {
      kind: "shoulder",
      shoulder: {
        knots: [
          {
            site: "nose.columella",
            station: stations[0]!,
            value: AutoMovieEngineViewSection.ELLIPSE,
          },
          {
            site: "nose.nasion",
            station: stations[stations.length - 1]!,
            value: AutoMovieEngineViewSection.ELLIPSE,
          },
        ],
      },
    },
    pole: "both",
    order: HUMAN_HEAD_NOSE_PART_ORDER,
    samples: HUMAN_HEAD_NOSE_PART_SAMPLES,
  };
}

/**
 * The body's anterior profile, world X at a height, calibration mm.
 *
 * Above pronasale it is the straight chord nasion-pronasale; below it the
 * straight chord pronasale-subnasale. Both chords are a declared convention
 * (DEBT, `docs/work/prior-sourcing.md`), not published lines: Powell and
 * Humphreys (1984) was not read, and the columella tangent of Legan and
 * Burstone's nasolabial angle (1980, Table 1, Cm-Sn-Ls) passes the columella
 * point Cm and subnasale, not pronasale. Their endpoints are the published
 * inter-landmark distances (`IAutoMovieHumanNose` and the bridge prior
 * above), so the source carries those lengths exactly. A straight chord is
 * the least-assuming curve between two landmarks when no input describes a
 * hump or a concavity; it replaces the former natural cubic through (5 *
 * pronasale + root) / 6 fairing ordinates, a convention that bowed the dorsum
 * far ahead of this line.
 *
 * Tip: within the tip lobule's own radius (`face.tipBall[2]` half nose
 * widths, the cap `nose.lobule` places on pronasale) each chord's drop is
 * scaled by `t (2 - t)`, t the chord distance from the tip over that radius.
 * The profile then has value pronasale and zero slope at the tip, so
 * pronasale stays the most protrusive point, and the rounding stays inside
 * the region the lobule owns; it is C1 at the tip, where the lobule covers
 * it.
 *
 * Poles: each end is buried `depth` behind the face (the axis offset) by a
 * quintic smoothstep `t^3 (10 - 15 t + 6 t^2)` over the two-pole-angle span
 * from the existing fairing angle to the pole, so the burial is C2 there and
 * the pole stays regular in that angle. Each side is monotone, so no height
 * between the poles stands ahead of pronasale.
 */
function profile(
  plan: IAutoMovieHumanHeadLayout,
  base: (y: number) => number,
  depth: number,
  bottom: number,
  top: number,
  theta: (y: number) => number,
  angles: readonly number[],
  face: IAutoMovieHumanHeadPrior.IFace,
): (y: number) => number {
  const prn: [number, number] = plan.landmarks.pronasale;
  const n: [number, number] = plan.landmarks.nasion;
  const sn: [number, number] = plan.landmarks.subnasale;
  const lobule: number = (face.tipBall[2]! * plan.noseWidth) / 2;
  const bridge: number = Math.hypot(n[0] - prn[0], n[1] - prn[1]);
  const columella: number = Math.hypot(prn[0] - sn[0], prn[1] - sn[1]);
  const upper: number = Math.min(1, lobule / bridge);
  const lower: number = Math.min(1, lobule / columella);
  const upperRoot: number = base(top) - depth;
  const lowerRoot: number = base(bottom) - depth;

  /**
   * Chord ordinate through pronasale and an end landmark, at a height on that
   * side.
   */
  function chord(end: [number, number], y: number): number {
    return prn[0] + ((end[0] - prn[0]) * (y - prn[1])) / (end[1] - prn[1]);
  }
  function round(share: number, radius: number): number {
    const t: number = Math.min(1, share / radius);
    return t * (2 - t);
  }
  const lowerEnd: number = chord(sn, bottom);
  return (y: number): number => {
    const angle: number = theta(y);
    if (y >= prn[1]) {
      const line: number = chord(n, y);
      const share: number = (y - prn[1]) / (n[1] - prn[1]);
      // The dorsal line reaches the nasion's skin point at the top pole,
      // which the burial carries back to the buried root behind it.
      const bury: number =
        (chord(n, top) - upperRoot) *
        readHumanQuinticShare((angle - angles[3]!) / (Math.PI - angles[3]!));
      return prn[0] - (prn[0] - line) * round(share, upper) - bury;
    }
    const line: number = chord(sn, y);
    const share: number = (prn[1] - y) / (prn[1] - sn[1]);
    const bury: number =
      (lowerEnd - lowerRoot) * readHumanQuinticShare((angles[1]! - angle) / angles[1]!);
    return prn[0] - (prn[0] - line) * round(share, lower) - bury;
  };
}
