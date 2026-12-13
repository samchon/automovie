import { AutoMovieEngineMath, AutoMovieEngineViewAxis } from "@automovie/engine";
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
 * @returns The part, its top a pole at the apex.
 * @evidence contracts/common.md#principled-implementation Preserves the caller's profile exponent and frame, emits a sunk constant footprint followed by declared cap ordinates, and leaves interpolation/joins to their engine owners.
 * @evidence contracts/common.md#clear-and-simple-design Builds one station list, four signed outlines and a shared fullness source.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts Does not steepen shallow caps for a kernel grazing bound. The retained 1e-3 mm minimum rise is a declared construction floor, not a measured dimension.
 * @evidence contracts/common.md#meaningful-documentation Explains embedding, profile preservation, frame directions and source versus final-join scope.
 * @evidence contracts/performance.md#efficient-algorithms Cap construction and returned storage follow STEM+LAYERS+1. An IHost additionally queries its already-admitted scalar owners at their knot-search costs and prepares one fixed-size native curvature reading; numeric/default radii need constant work.
 * @evidence contracts/performance.md#reuse-equivalent-work Four outlines share the identical station list and profile; sagitta and axis placement are computed once.
 * @evidence contracts/performance.md#bound-retention-and-release-resources The returned part owns its bounded knot arrays and small closures; call-local intermediates and no global references survive separately.
 */
export function humanHeadDomeOf(dome: IAutoMovieHumanHeadDome.IDome): IAutoMovieViewPart {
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
  const sink: number = 2 * humanHeadDomeSagitta(dome);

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

  /**
   * Signed profile ordinates on the one shared station list.
   */
  function outline(e0: number, sign: number): IAutoMovieViewPart.IOutline {
    return {
      knots: stations.map(
        (s: number, k: number): IAutoMovieViewPart.IKnot => ({
          site: `${dome.name}.${k}`,
          station: s,
          value:
            k === stations.length - 1
              ? 0
              : s <= sink
                ? sign * e0
                : sign *
                  e0 *
                  AutoMovieEngineMath.pow(1 - AutoMovieEngineMath.pow((s - sink) / rise, profile), 1 / profile),
        }),
      ),
    };
  }
  return {
    name: dome.name,
    axis: AutoMovieEngineViewAxis.straight(origin, u, v),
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
