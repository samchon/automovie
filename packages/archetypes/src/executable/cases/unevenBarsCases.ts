import { GYM_INPUTS } from "./internal/GYM_INPUTS";
import { AutoMovieArchetypeUnevenBars } from "../../models/gym/AutoMovieArchetypeUnevenBars";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";

/**
 * The FIG apparatus norms for uneven bars, metres: the low bar's top at 1.75
 * and the high bar's at 2.55 (each within 10 mm), the rails 2.4 m long, and the
 * inner diagonal between the rails 1.30 to 1.81.
 */
const DIAMETER: number = 0.04;

/** A bar's top stands this high above the floor. */
function top(bar: "lowBar" | "highBar", equals: number): IArchetypePromise {
  return {
    name: `the ${bar}'s top is ${equals} m above the floor`,
    read: {
      type: "distance",
      from: { at: {} },
      to: { parts: [bar], align: { y: "max" } },
      along: "y",
    },
    equals,
    within: 1e-6,
  };
}

/** The bars at the given heights and diagonal, and what keeps them there. */
function bars(low: number, high: number, diagonal: number): IArchetypeCase {
  return {
    create: () =>
      AutoMovieArchetypeUnevenBars.create({ location: { file: "src/executable/cases/unevenBarsCases.ts", line: 32, column: 7 },
        ...GYM_INPUTS.unevenBars, length: 2.4,
        lowHeight: low,
        highHeight: high,
        diagonal,
        diameter: DIAMETER,
      }),
    promises: [
      top("lowBar", low),
      top("highBar", high),
      {
        name: "the gap between the rails along their joining line is the diagonal",
        read: { type: "distance", from: { site: "lowBar" }, to: { site: "highBar" } },
        equals: diagonal + DIAMETER,
        within: 1e-6,
      },
      {
        name: "the low bar is behind the high bar",
        read: {
          type: "distance",
          from: { site: "lowBar" },
          to: { site: "highBar" },
          along: "z",
        },
        least: 0,
      },
      {
        name: "the origin is on the floor midway between the two rails",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["lowBar", "highBar"], align: { z: "center" } },
          along: "z",
        },
        equals: 0,
        within: 1e-6,
      },
      ...(["lowBar", "highBar"] as const).flatMap((bar) =>
        (["left", "right"] as const).flatMap((end): IArchetypePromise[] => [
          {
            name: `the ${bar}'s ${end} post stands on its foot`,
            read: {
              type: "distance",
              from: { parts: [`foot-${end}`], align: { y: "max" } },
              to: { parts: [`${bar}-post-${end}`], align: { y: "min" } },
              along: "y",
            },
            equals: 0,
            within: 1e-6,
          },
          {
            name: `the ${bar}'s ${end} post reaches the bar's axis`,
            read: {
              type: "distance",
              from: { site: bar },
              to: { parts: [`${bar}-post-${end}`], align: { y: "max" } },
              along: "y",
            },
            least: 0,
          },
        ]),
      ),
      {
        name: "the apparatus stands on the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: null, align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-6,
      },
    ],
  };
}

/** The uneven bars at the FIG norms' middle and at both ends of them. */
export const unevenBarsCases: Readonly<Record<string, IArchetypeCase>> = {
  "uneven-bars-fig-middle": bars(1.75, 2.55, 1.55),
  "uneven-bars-fig-lowest": bars(1.74, 2.54, 1.3),
  "uneven-bars-fig-highest": bars(1.76, 2.56, 1.81),
};
