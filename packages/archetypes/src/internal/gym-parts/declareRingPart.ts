import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeRing } from "../../models/gym/AutoMovieArchetypeRing";
import { MEASURE as M } from "../authored-measures/MEASURE";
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
  const highest: number = Math.max(...levels);
  const topRope: Measure = input.topRope ?? highest;
  const deck: Measure = M.plus(size, M.times(2, apron));
  const half: Measure = M.times(0.5, size);
  const stand: Measure = M.less(M.times(0.5, deck), postInset);
  const radius: Measure = M.times(0.5, postDiameter);
  const cord: Measure = M.times(0.5, rope);
  const heights: readonly Measure[] = levels.map((level) =>
    M.plus(platform, M.times(level / highest, topRope)));
  const matter = { material, weight: { type: "allocated" } } as const;
  const dress = (piece: string) => dressOf(SUSPENDED_DRESSES.ring, piece);
  const spans = SIDES.flatMap(({ name, x, z, along, toward, in: turn }) =>
    heights.map((height, k) => {
      const middle: IStandingBodies.Point = [M.times(x, half), height, M.times(z, half)];
      return saggingSpan({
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
        sites: levels[k] === highest
          ? {
              [`${name}Rope`]: {
                at: middle,
                turn,
                surface: { type: "span", length: size, radius: cord },
                holds: { turnX: { type: "open" } },
              },
            }
          : {},
      });
    }),
  );
  const solids: Record<string, IStandingBodies.Solid> = {
    platform: {
      ...matter,
      color: colors.platform,
      shape: { type: "box", width: deck, height: platform, depth: deck },
      at: [0, M.times(0.5, platform), 0],
      drawing: dress("platform"),
    },
  };
  const sites: Record<string, IStandingBodies.ISite> = {
    canvas: {
      at: [0, platform, 0],
      surface: { type: "rectangle", width: size, depth: size },
    },
  };
  for (const { name, x, z } of CORNERS) {
    const post = (height: Measure): IStandingBodies.Point =>
      [M.times(x, stand), height, M.times(z, stand)];
    solids[`${name}Post`] = {
      ...matter,
      color: colors.posts,
      shape: roundRod(topRope, radius),
      at: post(platform),
      drawing: dress(`${name}Post`),
    };
    sites[name] = {
      at: post(M.plus(platform, topRope)),
      surface: { type: "round", radius },
    };
    // Posts at the corners of the ropes leave nothing to tie.
    if (postInset !== apron)
      for (const [k, height] of heights.entries())
        solids[`${name}Tie${k + 1}`] = {
          ...matter,
          color: colors.posts,
          ...strutBetween([M.times(x, half), height, M.times(z, half)], post(height), cord),
          drawing: dress(`${name}Tie${k + 1}`),
        };
  }
  return declareStandingBodies({
    base: "ring",
    bodies: {
      ring: {
        solids: Object.assign(solids, ...spans.map(({ body }) => body.solids)),
        sites: Object.assign(sites, ...spans.map(({ body }) => body.sites)),
      },
      ...Object.assign({}, ...spans.map(({ bodies }) => bodies)),
    },
    joints: Object.assign({}, ...spans.map(({ joints }) => joints)),
    totalKg: massKg,
    rig: { couplings: spans.flatMap(({ couplings }) => couplings) },
  });
}
