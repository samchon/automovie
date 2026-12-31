import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeParallelBars } from "../../../../templates/gym/AutoMovieArchetypeParallelBars";
import { MEASURE } from "../authored-measures/MEASURE";
import { publishedSize } from "../authored-measures/publishedSize";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { SITE_FRAMES } from "../part-templates/SITE_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { roundRod } from "../part-templates/roundRod";
import { saggingSpan } from "../part-templates/saggingSpan";
import { dressOf } from "../sport-parts/dressOf";
import { PARALLEL_BARS_BANDS } from "../suspended-apparatus/PARALLEL_BARS_BANDS";
import { PARALLEL_BARS_FORMS } from "../suspended-apparatus/PARALLEL_BARS_FORMS";
import { SUSPENDED_COLORS } from "../suspended-apparatus/SUSPENDED_COLORS";
import { SUSPENDED_DRESSES } from "../suspended-apparatus/SUSPENDED_DRESSES";
import { declareMirrorSymmetry } from "../animal-parts/declareMirrorSymmetry";

type Measure = IStandingBodies.Measure;

/** What stands where neither an author nor a norm states it, metres and kilograms. */
const STOCK: Readonly<
  Record<
    AutoMovieArchetypeParallelBars.Kind,
    Readonly<Partial<Record<AutoMovieArchetypeParallelBars.Dimension, number>>> &
      Readonly<Record<"spacing" | "upright" | "mass", number>>
  >
> = {
  dipStation: {
    spacing: 0.55, upright: 0.025, mass: 30, height: 1.3, diameter: 0.04, length: 0.6, posts: 0.4,
  },
  parallelBars: { spacing: 0.5, upright: 0.025, mass: 150 },
};

/** Either side of the way between the bars. */
const SIDES = [
  { name: "left", bar: "barLeft", side: 1 },
  { name: "right", bar: "barRight", side: -1 },
] as const;

const ENDS = [
  { name: "Front", old: "front", ahead: 1 },
  { name: "Back", old: "back", ahead: -1 },
] as const;

/**
 * Two level rails along `Z`, each on two uprights that stand on a girder of its own.
 *
 * Crossbars join the two girders at both ends, or a foot reaches outward from under each
 * upright, which leaves the way in open. A rail with a `sag` gives between its uprights.
 */
export function declareParallelBarsPart(
  input: AutoMovieArchetypeParallelBars.IPartParams = {},
): IAutoMoviePartAssembly {
  const kind: AutoMovieArchetypeParallelBars.Kind = input.kind ?? "dipStation";
  const form = PARALLEL_BARS_FORMS[kind];
  const size = (dimension: AutoMovieArchetypeParallelBars.Dimension): Measure | undefined => {
    const figure = PARALLEL_BARS_BANDS[kind][dimension];
    return figure !== undefined ? publishedSize(figure) : STOCK[kind][dimension];
  };
  const {
    length = size("length")!,
    spacing = STOCK[kind].spacing,
    diameter = size("diameter")!,
    rise = size("rise"),
    posts = size("posts")!,
    upright = STOCK[kind].upright,
    massKg = STOCK[kind].mass,
    // Estimates: a girder of 2.4 radii of its uprights and a foot of six.
    girder = MEASURE.times(2.4, upright),
    foot = form.feet ? MEASURE.times(6, upright) : undefined,
    sag = size("sag"),
    rail = form.acoustic,
    material = rail === "wood" ? "wood" : "steel",
  } = input;
  const colors = { ...SUSPENDED_COLORS.parallelBars, ...input.colors };
  const half: Measure = MEASURE.times(0.5, rise ?? diameter);
  // A norm measures the upper edge of the rails.
  const height: Measure =
    input.height ??
      (input.top !== undefined
        ? MEASURE.less(input.top, half)
        : (size("height") ?? MEASURE.less(size("top")!, half)));
  const frame = (
    piece: string,
    shape: IStandingBodies.ISolid["shape"],
    at: IStandingBodies.Point,
  ): IStandingBodies.IWeighed => ({
    material: "steel",
    color: colors.frame,
    weight: { type: "allocated" },
    shape,
    at,
    drawing: dressOf(SUSPENDED_DRESSES.parallelBars, piece),
  });
  const low: Measure = MEASURE.times(0.5, girder);
  const rails = SIDES.map(({ name, bar, side }) => {
    const x: Measure = MEASURE.times(MEASURE.times(0.5, side), spacing);
    return saggingSpan({
      name: bar,
      on: "frame",
      middle: [x, height, 0],
      along: "z",
      length: posts,
      overhang: MEASURE.times(0.5, MEASURE.less(length, posts)),
      sag,
      rod: (reach) => ({
        material,
        color: colors.bars,
        weight: { type: "allocated" },
        shape:
          rise === undefined
            ? roundRod(reach, half)
            : {
                type: "oval",
                across: MEASURE.times(0.5, diameter),
                along: half,
                from: { part: null },
                to: { part: null, offset: { y: reach } },
              },
      }),
      // An oval rail stays plain.
      drawing: rise === undefined
        ? dressOf(SUSPENDED_DRESSES.parallelBars, `bar-${name}`)
        : undefined,
      sites: {
        [`${name}Grip`]: {
          at: [x, height, 0],
          turn: SITE_FRAMES.OUT_POS_Y_ALONG_POS_Z,
          surface: { type: "span", length, radius: MEASURE.times(0.5, diameter) },
          holds: { turnX: { type: "open" } },
        },
      },
    });
  });
  const solids: Record<string, IStandingBodies.Solid> = {};
  for (const { name, side } of SIDES) {
    const x: Measure = MEASURE.times(MEASURE.times(0.5, side), spacing);
    solids[`${name}Girder`] = frame(
      `girder-${name}`,
      { type: "box", width: girder, height: girder, depth: MEASURE.plus(posts, MEASURE.times(2, girder)) },
      [x, low, 0],
    );
    for (const { name: end, old, ahead } of ENDS) {
      const z: Measure = MEASURE.times(MEASURE.times(0.5, ahead), posts);
      solids[`${name}${end}Upright`] = frame(
        `upright-${name}-${old}`,
        roundRod(MEASURE.less(MEASURE.less(height, half), girder), upright),
        [x, girder, z],
      );
      if (foot !== undefined)
        solids[`${name}${end}Foot`] = frame(
          `foot-${name}-${old}`,
          { type: "box", width: foot, height: girder, depth: girder },
          [MEASURE.times(MEASURE.times(0.5, side), MEASURE.plus(spacing, girder, foot)), low, z],
        );
    }
  }
  if (foot === undefined)
    for (const { old, ahead } of ENDS)
      solids[`${old}Crossbar`] = frame(
        `crossbar-${old}`,
        { type: "box", width: MEASURE.less(spacing, girder), height: girder, depth: girder },
        [0, low, MEASURE.times(MEASURE.times(0.5, ahead), MEASURE.plus(posts, girder))],
      );
  const assembly = declareStandingBodies({
    base: "frame",
    bodies: {
      frame: {
        solids: Object.assign(solids, ...rails.map(({ body }) => body.solids)),
        sites: Object.assign({}, ...rails.map(({ body }) => body.sites)),
      },
      ...Object.assign({}, ...rails.map(({ bodies }) => bodies)),
    },
    joints: Object.assign({}, ...rails.map(({ joints }) => joints)),
    totalKg: massKg,
    rig: {
      symmetries: [
        declareMirrorSymmetry([
          ["leftGrip", "rightGrip"],
          ...(sag !== undefined ? [["barLeftSag", "barRightSag"] as const] : []),
        ]),
      ],
    },
  });
  const bends = rails.flatMap(({ bends }) => bends);
  return {
    ...assembly,
    acoustic: rail,
    ...(bends.length ? { bends } : {}),
  };
}
