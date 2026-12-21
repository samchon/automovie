import { AutoMovieGeometryMath, AutoMovieGeometryViewAxis } from "@automovie/geometry";
import type {
  IAutoMovieHumanHeadDome,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { HUMAN_HEAD_DOME_LAYERS } from "./HUMAN_HEAD_DOME_LAYERS";
import { HUMAN_HEAD_DOME_ORDER } from "./HUMAN_HEAD_DOME_ORDER";
import { HUMAN_HEAD_DOME_SAMPLES } from "./HUMAN_HEAD_DOME_SAMPLES";
import { HUMAN_HEAD_DOME_STEM } from "./HUMAN_HEAD_DOME_STEM";
import { humanHeadDomeSagitta } from "./humanHeadDomeSagitta";

/**
 * The dome as a view part.
 *
 * @param dome Its views.
 * @param grooveDepth For a facial groove, the depth of the apex below
 *   the contact plane. The extents then describe that plane.
 * @returns The part, its top a pole at the apex.
 */
export function humanHeadDomeOf(
  dome: IAutoMovieHumanHeadDome.IDome,
  grooveDepth?: number,
): IAutoMovieViewPart {
  const w: [number, number, number] = dome.outward;
  const u: [number, number, number] = dome.along;
  const v: [number, number, number] = [
    u[1] * w[2] - u[2] * w[1],
    u[2] * w[0] - u[0] * w[2],
    u[0] * w[1] - u[1] * w[0],
  ];

  // A sunk stem under the base, as wide as the base, twice as deep as the
  // estimated host sagitta. This allowance does not certify containment
  // when the host radius varies; the actual join must report that case.
  // An oblique cut also spans the tilt of the supporting plane. Reserve
  // one footprint radius behind the nominal base for the open tool stem.
  const cutter: boolean = dome.name.startsWith("orbit.") ||
    dome.name.startsWith("ear.concha.");
  const sink: number = Math.max(
    2 * humanHeadDomeSagitta(dome),
    cutter ? Math.max(...dome.extents) : 0,
  );

  // The source belongs to its author; a shallow crossing is the join
  // owner's responsibility and cannot change this declared profile.
  const profile: number = dome.profile;
  const origin: [number, number, number] = [
    dome.origin[0] - sink * w[0],
    dome.origin[1] - sink * w[1],
    dome.origin[2] - sink * w[2],
  ];
  const rise: number = Math.max(1e-3, dome.height);
  const h: number = sink + rise;
  const stem: number[] =
    sink > 0
      ? Array.from(
          { length: HUMAN_HEAD_DOME_STEM },
          (_: unknown, k: number): number => (sink * k) / HUMAN_HEAD_DOME_STEM,
        )
      : [];
  const stations: number[] = [
    ...stem,
    ...Array.from(
      { length: HUMAN_HEAD_DOME_LAYERS + 1 },
      (_: unknown, k: number): number => sink + (rise * k) / HUMAN_HEAD_DOME_LAYERS,
    ),
  ];

  // Draw both transverse sections on the same meridian. With u the
  // square root of relative distance from the pole, (u + u^3)/2 has
  // unit reach at contact, a regular pole and twice the radial slope
  // of a parabola at the rim. The lip-facing edge rolls into the skin
  // instead of ending in the near-vertical wall of an ellipse.
  const fractions: number[] = stations.map((s, i) => {
    if (i === stations.length - 1) return 0;
    if (grooveDepth !== undefined) {
      const t: number = (h - Math.max(sink, s)) / grooveDepth;
      return (1 + t) * Math.sqrt(t) / 2;
    }
    return s <= sink ? 1 :
      AutoMovieGeometryMath.pow(1 - AutoMovieGeometryMath.pow((s - sink) / rise, profile), 1 / profile);
  });
  function outline(e0: number, sign: number): IAutoMovieViewPart.IOutline {
    return {
      knots: stations.map(
        (s: number, k: number): IAutoMovieViewPart.IKnot => ({
          site: `${dome.name}.${k}`,
          station: s,
          value: k === stations.length - 1 ? 0 : sign * e0 * fractions[k]!,
        }),
      ),
    };
  }
  return {
    name: dome.name,
    axis: AutoMovieGeometryViewAxis.straight(origin, u, v),
    stations,
    front: {
      positive: outline(dome.extents[0], 1),
      negative: outline(dome.extents[2], -1),
    },
    side: {
      positive: outline(dome.extents[1], 1),
      negative: outline(dome.extents[3], -1),
    },
    fullness: {
      kind: "shoulder",
      shoulder: {
        knots: [
          { site: `${dome.name}.base`, station: 0, value: dome.shoulder },
          { site: `${dome.name}.apex`, station: h, value: dome.shoulder },
        ],
      },
    },
    pole: "top",
    order: HUMAN_HEAD_DOME_ORDER,
    samples: HUMAN_HEAD_DOME_SAMPLES,
  };
}
