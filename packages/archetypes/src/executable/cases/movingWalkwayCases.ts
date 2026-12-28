import { AutoMovieArchetypeMovingWalkway } from "../../models/architecture/building/AutoMovieArchetypeMovingWalkway";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { asPartCase } from "./internal/asPartCase";

const LENGTH: number = 20;
const WIDTH: number = 1.2;
const HANDRAIL: number = 0.9;

/** A handrail's centre stands this far from the walkway's origin along one axis. */
function rail(
  side: "left" | "right",
  along: "x" | "y" | "z",
  equals: number,
): IArchetypePromise {
  return {
    name: `the ${side} handrail's middle is ${equals} m along ${along}`,
    read: {
      type: "distance",
      from: { at: {} },
      to: { site: `${side}Handrail` },
      along,
    },
    equals,
    within: 1e-9,
  };
}

/**
 * A walkway 20 m long and 1.2 m wide with its handrails at 0.9 m: the band runs
 * from the entry comb at the origin to the exit comb at its length, and a
 * handrail on each side stands the rail offset outside the band's edge, the
 * band's length long.
 */
export const movingWalkwayCases: Readonly<Record<string, IArchetypeCase>> = {
  "moving-walkway-20-m": {
    create: () =>
      asPartCase(
        "moving-walkway-20-m",
        AutoMovieArchetypeMovingWalkway.part({
          length: LENGTH,
          plate: 0.05,
          landing: 1,
          railDiameter: 0.08,
          railOffset: 0.1,
          mass: 4500,
          width: WIDTH,
          handrail: HANDRAIL,
        }),
      ),
    promises: [
      rail("left", "x", WIDTH / 2 + 0.1),
      rail("right", "x", -(WIDTH / 2 + 0.1)),
      rail("left", "y", HANDRAIL),
      rail("right", "y", HANDRAIL),
      rail("left", "z", LENGTH / 2),
      rail("right", "z", LENGTH / 2),
      ...(["left", "right"] as const).flatMap((side): IArchetypePromise[] => [
        {
          name: `the ${side} handrail is as long as the band`,
          read: { type: "size", site: `${side}Handrail`, of: "length" },
          equals: LENGTH,
          within: 1e-9,
        },
        {
          name: `the ${side} handrail begins at the entry comb`,
          read: {
            type: "distance",
            from: { at: {} },
            to: { parts: [`truss/${side}Rail`], align: { z: "min" } },
            along: "z",
          },
          equals: 0,
          within: 1e-6,
        },
        {
          name: `the ${side} handrail ends at the exit comb`,
          read: {
            type: "distance",
            from: { at: {} },
            to: { parts: [`truss/${side}Rail`], align: { z: "max" } },
            along: "z",
          },
          equals: LENGTH,
          within: 1e-6,
        },
      ]),
      {
        name: "the band is as long as it is asked",
        read: { type: "size", site: "band", of: "depth" },
        equals: LENGTH,
        within: 1e-9,
      },
      {
        name: "the band's middle is half its length from the entry comb",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "band" },
          along: "z",
        },
        equals: LENGTH / 2,
        within: 1e-9,
      },
    ],
  },
};
