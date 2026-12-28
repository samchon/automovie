import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeUnevenBars } from "../../models/gym/AutoMovieArchetypeUnevenBars";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { bandMiddle } from "../authored-measures/bandMiddle";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { roundRod } from "../part-templates/roundRod";
import { saggingSpan } from "../part-templates/saggingSpan";
import { strutBetween } from "../part-templates/strutBetween";
import { dressOf } from "../sport-parts/dressOf";
import { SUSPENDED_COLORS } from "../suspended-apparatus/SUSPENDED_COLORS";
import { SUSPENDED_DRESSES } from "../suspended-apparatus/SUSPENDED_DRESSES";
import { UNEVEN_BARS_BANDS } from "../suspended-apparatus/UNEVEN_BARS_BANDS";
import { UNEVEN_BARS_REFERENCE } from "../suspended-apparatus/UNEVEN_BARS_REFERENCE";

type Measure = IStandingBodies.Measure;

/**
 * A low rail behind a high one, both along `X`, the origin on the floor midway between them.
 *
 * The inner diagonal says how far they stand apart. A foot plate at either end carries a post
 * of each rail, which ends in the axis of its rail, and a taut cable holds the head of each
 * post to an anchor in the floor.
 */
export function declareUnevenBarsPart(
  input: AutoMovieArchetypeUnevenBars.IPartParams = {},
): IAutoMoviePartAssembly {
  const rule = (
    dimension: "length" | "diameter" | "lowHeight" | "highHeight" | "diagonal" | "sag",
  ): number => bandMiddle(UNEVEN_BARS_BANDS[dimension]!);
  const {
    length = rule("length"),
    diameter = rule("diameter"),
    lowHeight = rule("lowHeight"),
    highHeight = rule("highHeight"),
    diagonal = rule("diagonal"),
    sag = rule("sag"),
    between,
    post,
    foot,
    footWidth,
    overhang,
    guySpan,
    guyDepth,
    guyDiameter,
    massKg = 110,
    material = "composite",
  } = { ...UNEVEN_BARS_REFERENCE, ...input };
  const colors = { ...SUSPENDED_COLORS.unevenBars, ...input.colors };
  const radius: Measure = M.times(0.5, diameter);
  // The diagonal spans the clear space, and both heights measure the upper edges.
  const slant: Measure = M.plus(diagonal, diameter);
  const step: Measure = M.less(highHeight, lowHeight);
  const apart: Measure = M.root(M.less(M.times(slant, slant), M.times(step, step)));
  const steel = { material: "steel", weight: { type: "allocated" } } as const;
  const dress = (piece: string) => dressOf(SUSPENDED_DRESSES.unevenBars, piece);
  const bars = (
    [["lowBar", lowHeight, -1], ["highBar", highHeight, 1]] as const
  ).map(([name, top, ahead]) => {
    const axis: Measure = M.less(top, radius);
    const z: Measure = M.times(0.5 * ahead, apart);
    const span = saggingSpan({
      name,
      on: "frame",
      middle: [0, axis, z],
      along: "x",
      length: between,
      overhang: M.times(0.5, M.less(length, between)),
      sag: sag === false ? undefined : sag,
      rod: (reach) => ({
        material,
        color: colors.bars,
        weight: { type: "allocated" },
        shape: roundRod(reach, radius),
      }),
      sites: {
        [name]: {
          at: [0, axis, z],
          surface: { type: "span", length, radius },
          holds: { turnX: { type: "open" } },
        },
      },
    });
    return { name, axis, z, ahead, span };
  });
  const solids: Record<string, IStandingBodies.Solid> = {};
  for (const [end, old, side] of [["Left", "left", 1], ["Right", "right", -1]] as const) {
    const x: Measure = M.times(0.5 * side, between);
    solids[`${old}Foot`] = {
      ...steel,
      color: colors.feet,
      shape: {
        type: "box",
        width: footWidth,
        height: foot,
        depth: M.plus(apart, M.times(2, overhang)),
      },
      at: [x, M.times(0.5, foot), 0],
      drawing: dress(`foot-${old}`),
    };
    for (const { name, axis, z, ahead } of bars) {
      solids[`${name}${end}Post`] = {
        ...steel,
        color: colors.posts,
        shape: roundRod(M.less(axis, foot), M.times(0.5, post)),
        at: [x, foot, z],
        drawing: dress(`${name}-post-${old}`),
      };
      const guy: Measure = M.times(0.5, guyDiameter);
      solids[`${name}${end}Guy`] = {
        ...steel,
        color: colors.guys,
        ...strutBetween(
          [M.times(0.5 * side, guySpan), guy, M.times(0.5 * ahead, guyDepth)],
          [x, axis, z],
          guy,
        ),
      };
    }
  }
  return declareStandingBodies({
    base: "frame",
    bodies: {
      frame: {
        solids: Object.assign(solids, ...bars.map(({ span }) => span.body.solids)),
        sites: Object.assign({}, ...bars.map(({ span }) => span.body.sites)),
      },
      ...Object.assign({}, ...bars.map(({ span }) => span.bodies)),
    },
    joints: Object.assign({}, ...bars.map(({ span }) => span.joints)),
    totalKg: massKg,
    rig: { couplings: bars.flatMap(({ span }) => span.couplings) },
  });
}
