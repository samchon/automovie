import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeRing } from "../../../../templates/gym/AutoMovieArchetypeRing";
import { MEASURE } from "../authored-measures/MEASURE";
import { quotient } from "../authored-measures/quotient";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { roundRod } from "../part-templates/roundRod";
import { saggingSpan } from "../part-templates/saggingSpan";
import { strutBetween } from "../part-templates/strutBetween";
import { dressOf } from "../sport-parts/dressOf";
import { RING_GUIDE } from "../suspended-apparatus/RING_GUIDE";
import { SUSPENDED_COLORS } from "../suspended-apparatus/SUSPENDED_COLORS";
import { SUSPENDED_DRESSES } from "../suspended-apparatus/SUSPENDED_DRESSES";
import { declareRopeLevels } from "../suspended-apparatus/declareRopeLevels";

type Measure = IStandingBodies.Measure;

/** The corners, counted round from `+X +Z`. */
const CORNERS = [
  { name: "corner1", x: 1, z: 1 },
  { name: "corner2", x: -1, z: 1 },
  { name: "corner3", x: -1, z: -1 },
  { name: "corner4", x: 1, z: -1 },
] as const;

/** The sides, each with the turn by which a site of it faces the canvas. */
const SIDES = [
  { name: "north", x: 0, z: 1, along: "x", toward: "+z", in: PART_FRAMES.Y_TO_NEG_Z },
  { name: "south", x: 0, z: -1, along: "x", toward: "-z", in: PART_FRAMES.Y_TO_POS_Z },
  { name: "east", x: 1, z: 0, along: "z", toward: "+x", in: PART_FRAMES.Y_TO_NEG_X },
  { name: "west", x: -1, z: 0, along: "z", toward: "-x", in: PART_FRAMES.Y_TO_POS_X },
] as const;

/**
 * A square platform with a post near each corner and ropes round it at the given levels.
 *
 * Ties hold the corners of the ropes to the posts, which stand farther out. A rope that gives
 * runs straight from either corner to what leans on its middle.
 */
export function declareRingPart(
  input: AutoMovieArchetypeRing.IPartParams = {},
): IAutoMoviePartAssembly {
  const {
    size,
    platform,
    apron,
    postInset,
    rope,
    levels,
    postDiameter = 0.1,
    massKg = 1100,
    give,
    material = "composite",
  } = { ...RING_GUIDE, ...input };
  const colors = { ...SUSPENDED_COLORS.ring, ...input.colors };
  const { highest, grips } = declareRopeLevels(levels);
  const topRope: Measure = input.topRope ?? highest;
  const deck: Measure = MEASURE.plus(size, MEASURE.times(2, apron));
  const half: Measure = MEASURE.times(0.5, size);
  const stand: Measure = MEASURE.less(MEASURE.times(0.5, deck), postInset);
  const radius: Measure = MEASURE.times(0.5, postDiameter);
  const cord: Measure = MEASURE.times(0.5, rope);
  const heights: readonly Measure[] = levels.map((level) =>
    MEASURE.plus(platform, input.topRope === undefined ? level : MEASURE.times(quotient(level, highest), topRope)));
  const matter = { material, weight: { type: "allocated" } } as const;
  const dress = (piece: string) => dressOf(SUSPENDED_DRESSES.ring, piece);
  const spans = SIDES.flatMap(({ name, x, z, along, toward, in: turn }) =>
    heights.map((height, k) => {
      const middle: IStandingBodies.Point = [MEASURE.times(x, half), height, MEASURE.times(z, half)];
      const grip = {
        index: "grip",
        enabled: grips[k]!,
        count: { name: "grips", value: 1, least: 1, reason: "One grip lies at the middle of a side." },
        sites: {
          [`${name}Rope`]: {
            at: middle,
            turn,
            surface: { type: "span", length: size, radius: cord },
            holds: { turnX: { type: "open" } },
          },
        },
      } as const;
      const span = saggingSpan({
        name: `${name}Rope${k + 1}`,
        on: "ring",
        middle,
        along,
        length: size,
        sag: give,
        toward,
        wire: true,
        rod: (reach) => ({ ...matter, color: colors.ropes, shape: roundRod(reach, cord) }),
        drawing: dress(`${name}Rope${k + 1}`),
        sites: {},
      });
      return {
        ...span,
        grip,
        bodies: Object.fromEntries(Object.entries(span.bodies).map(([key, body]) => [
          key, { ...body, solidGroups: [grip] },
        ])),
      };
    }),
  );
  const solids: Record<string, IStandingBodies.Solid> = {
    platform: {
      ...matter,
      color: colors.platform,
      shape: { type: "box", width: deck, height: platform, depth: deck },
      at: [0, MEASURE.times(0.5, platform), 0],
      drawing: dress("platform"),
    },
  };
  const sites: Record<string, IStandingBodies.ISite> = {
    canvas: {
      at: [0, platform, 0],
      surface: { type: "rectangle", width: size, depth: size },
    },
  };
  const ties: string[] = [];
  for (const { name, x, z } of CORNERS) {
    const post = (height: Measure): IStandingBodies.Point =>
      [MEASURE.times(x, stand), height, MEASURE.times(z, stand)];
    solids[`${name}Post`] = {
      ...matter,
      color: colors.posts,
      shape: roundRod(topRope, radius),
      at: post(platform),
      drawing: dress(`${name}Post`),
    };
    sites[name] = {
      at: post(MEASURE.plus(platform, topRope)),
      surface: { type: "round", radius },
    };
    for (const [k, height] of heights.entries()) {
      const tie = `${name}Tie${k + 1}`;
      ties.push(`ring/${tie}`);
      solids[tie] = {
        ...matter,
        color: colors.posts,
        ...strutBetween([MEASURE.times(x, half), height, MEASURE.times(z, half)], post(height), cord),
        drawing: dress(tie),
      };
    }
  }
  const assembly = declareStandingBodies({
    base: "ring",
    bodies: {
      ring: {
        solids: Object.assign(solids, ...spans.map(({ body }) => body.solids)),
        sites,
        ...(give === undefined && { solidGroups: spans.map(({ grip }) => grip) }),
      },
      ...Object.assign({}, ...spans.map(({ bodies }) => bodies)),
    },
    joints: Object.assign({}, ...spans.map(({ joints }) => joints)),
    totalKg: massKg,
  });
  const bends = spans.flatMap(({ bends }) => bends);
  // A post at a rope corner leaves nothing to tie, including after the draw binds its inset.
  const uses = { ...assembly.uses };
  for (const tie of ties)
    uses[tie] = {
      ...uses[tie]!,
      enabled: { operator: ">", left: apron, right: postInset },
    };
  return { ...assembly, uses, ...(bends.length && { bends }) };
}
