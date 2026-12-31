import { GYM_INPUTS } from "./internal/GYM_INPUTS";
import { asPartCase } from "./internal/asPartCase";
import { AutoMovieArchetypeUnevenBars } from "../../templates/gym/AutoMovieArchetypeUnevenBars";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";

/**
 * The FIG apparatus norms for uneven bars, metres: the low bar's top at 1.75
 * and the high bar's at 2.55 (each within 10 mm), the rails 2.4 m long, and the
 * inner diagonal between the rails 1.30 to 1.81.
 */
const DIAMETER: number = 0.04;

/** The links and the ends beyond the posts that a rail which can sag is made of. */
const railOf = (bar: "lowBar" | "highBar"): readonly string[] =>
  ["Left", "Right"].flatMap((hand) => [
    `frame/${bar}${hand}End`,
    ...[1, 2, 3, 4].map((k) => `${bar}${hand}${k}/${bar}${hand}${k}`),
  ]);

/** A bar's top stands this high above the floor. */
function top(bar: "lowBar" | "highBar", equals: number): IArchetypePromise {
  return {
    name: `the ${bar}'s top is ${equals} m above the floor`,
    read: {
      type: "distance",
      from: { at: {} },
      to: { parts: railOf(bar), align: { y: "max" } },
      along: "y",
    },
    equals,
    within: 1e-6,
  };
}

/** The bars at the given heights and diagonal, and what keeps them there. */
function bars(low: number, high: number, diagonal: number): IArchetypeCase {
  const { mass, ...sizes } = GYM_INPUTS.unevenBars;
  return {
    create: () =>
      asPartCase(
        `uneven-bars-${low}-${high}-${diagonal}`,
        AutoMovieArchetypeUnevenBars.part({
          ...sizes,
          massKg: mass,
          length: 2.4,
          lowHeight: low,
          highHeight: high,
          diagonal,
          diameter: DIAMETER,
          sag: 0.085,
        }),
      ),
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
          to: { parts: [...railOf("lowBar"), ...railOf("highBar")], align: { z: "center" } },
          along: "z",
        },
        equals: 0,
        within: 1e-6,
      },
      ...(["lowBar", "highBar"] as const).flatMap((bar) =>
        ([
          ["left", "Left"],
          ["right", "Right"],
        ] as const).flatMap(([end, hand]): IArchetypePromise[] => [
          {
            name: `the ${bar}'s ${end} post stands on its foot`,
            read: {
              type: "distance",
              from: { parts: [`frame/${end}Foot`], align: { y: "max" } },
              to: { parts: [`frame/${bar}${hand}Post`], align: { y: "min" } },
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
              to: { parts: [`frame/${bar}${hand}Post`], align: { y: "max" } },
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
