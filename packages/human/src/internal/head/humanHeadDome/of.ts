import { AutoMovieEngineViewAxis } from "@automovie/engine";
import type { IAutoMovieHumanHeadDome, IAutoMovieViewPart } from "@automovie/interface";

import { STEM } from "./STEM";
import { LAYERS } from "./LAYERS";
import { ORDER } from "./ORDER";
import { SAMPLES } from "./SAMPLES";
import { sagitta } from "./sagitta";

export function of(dome: IAutoMovieHumanHeadDome.IDome): IAutoMovieViewPart {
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
  const sink: number = 2 * sagitta(dome);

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
          { length: STEM },
          (_: unknown, k: number): number => (sink * k) / STEM,
        )
      : [];
  const stations: number[] = [
    ...stem,
    ...Array.from(
      { length: LAYERS + 1 },
      (_: unknown, k: number): number => sink + (rise * k) / LAYERS,
    ),
  ];

  /*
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
                  (1 - ((s - sink) / rise) ** profile) ** (1 / profile),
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
    order: ORDER,
    samples: SAMPLES,
  };
}
