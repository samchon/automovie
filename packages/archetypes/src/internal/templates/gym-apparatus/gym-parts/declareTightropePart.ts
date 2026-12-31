import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeTightrope } from "../../../../templates/gym/AutoMovieArchetypeTightrope";
import { MEASURE } from "../authored-measures/MEASURE";
import { BALANCE_COLORS } from "../balance-apparatus/BALANCE_COLORS";
import { BALANCE_DRESSES } from "../balance-apparatus/BALANCE_DRESSES";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { roundRod } from "../part-templates/roundRod";
import { saggingSpan } from "../part-templates/saggingSpan";
import { dressOf } from "../sport-parts/dressOf";

type Measure = IStandingBodies.Measure;

/**
 * A level wire along `X` over the origin, between two posts that stand just outside its span.
 *
 * It runs on into each post as far as the axis. One with a `sag` runs straight from each post
 * to its middle, wherever its walker stands.
 */
export function declareTightropePart({
  height = 1.2,
  span = 8,
  diameter = 0.022,
  postRadius = 0.06,
  overhang = 0.1,
  sag,
  massKg = 87,
  material = "steel",
  ...input
}: AutoMovieArchetypeTightrope.IPartParams = {}): IAutoMoviePartAssembly {
  const colors = { ...BALANCE_COLORS.tightrope, ...input.colors };
  const radius: Measure = MEASURE.times(0.5, diameter);
  const axis: Measure = MEASURE.plus(MEASURE.times(0.5, span), postRadius);
  const steel = { material, weight: { type: "allocated" } } as const;
  const post = (name: "left" | "right", side: 1 | -1): IStandingBodies.Solid => ({
    ...steel,
    color: colors.posts,
    shape: roundRod(MEASURE.plus(height, overhang), postRadius),
    at: [MEASURE.times(side, axis), 0, 0],
    drawing: dressOf(BALANCE_DRESSES.tightrope, `post-${name}`),
  });
  const wire = saggingSpan({
    name: "wire",
    on: "posts",
    middle: [0, height, 0],
    along: "x",
    length: MEASURE.times(2, axis),
    sag,
    wire: true,
    rod: (reach) => ({ ...steel, color: colors.wire, shape: roundRod(reach, radius) }),
    drawing: dressOf(BALANCE_DRESSES.tightrope, "wire"),
    sites: {
      bar: {
        at: [0, height, 0],
        surface: { type: "span", length: span, radius },
        holds: { turnX: { type: "open" } },
      },
    },
  });
  const assembly = declareStandingBodies({
    base: "posts",
    bodies: {
      posts: {
        ...wire.body,
        solids: {
          leftPost: post("left", 1),
          rightPost: post("right", -1),
          ...wire.body.solids,
        },
      },
      ...wire.bodies,
    },
    joints: wire.joints,
    totalKg: massKg,
  });
  const bends = wire.bends;
  return bends.length ? { ...assembly, bends } : assembly;
}
