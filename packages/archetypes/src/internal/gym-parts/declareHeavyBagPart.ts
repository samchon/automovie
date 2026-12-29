import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeHeavyBag } from "../../models/gym/AutoMovieArchetypeHeavyBag";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { builtCount } from "../authored-measures/builtCount";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { roundRod } from "../part-templates/roundRod";
import { strutBetween } from "../part-templates/strutBetween";
import { dressOf } from "../sport-parts/dressOf";
import { HEAVY_BAG_REFERENCE } from "../training-apparatus/HEAVY_BAG_REFERENCE";
import { TRAINING_COLORS } from "../training-apparatus/TRAINING_COLORS";
import { TRAINING_DRESSES } from "../training-apparatus/TRAINING_DRESSES";

type Measure = IStandingBodies.Measure;

const DEFAULT_STRANDS: number = 4;

/**
 * A hanging heavy bag suspended along `-Y` from its `hook` at the origin, directly or on
 * taut chain strands, with three hinges (`swing`, `sway`, `twist`) at the hook.
 */
export function declareHeavyBagPart(
  input: AutoMovieArchetypeHeavyBag.IPartParams = {},
): IAutoMoviePartAssembly {
  const {
    height = 1.32,
    diameter = 0.35,
    massKg = 45,
    swingTravel = HEAVY_BAG_REFERENCE.swingTravel,
    twistTravel = HEAVY_BAG_REFERENCE.twistTravel,
    chain,
  } = input;
  const colors = { ...TRAINING_COLORS.heavyBag, ...input.colors };
  const dress = (piece: string) => dressOf(TRAINING_DRESSES.heavyBag, piece);

  const radius: Measure = M.times(0.5, diameter);
  const hung: Measure = chain?.length ?? 0;
  const bagTop: Measure = M.times(-1, hung);
  const bagBottom: Measure = M.less(bagTop, height);

  const solids: Record<string, IStandingBodies.Solid> = {
    bag: {
      material: "composite",
      color: colors.bag,
      weight: { type: "allocated" },
      shape: roundRod(height, radius),
      at: [0, bagBottom, 0],
      drawing: dress("bag"),
    },
  };

  const stated: number = chain?.strands ?? DEFAULT_STRANDS;
  if (chain !== undefined) {
    const strands: number = builtCount(stated, 1);
    const link: Measure = M.times(0.5, chain.diameter);
    const rimRadius: Measure = M.less(radius, link);
    const strandKg: Measure = M.over(chain.mass, strands);
    const chainDress = dress("chain");
    for (let i: number = 0; i < strands; i += 1) {
      const deg: number = (360 * i) / strands;
      const sx: Measure = M.times(rimRadius, M.sine(deg));
      const sz: Measure = M.times(rimRadius, M.cosine(deg));
      solids[`chain${i}`] = {
        material: "steel",
        color: colors.chain,
        weight: { type: "measured", kg: strandKg },
        ...strutBetween([sx, bagTop, sz], [0, 0, 0], link),
        drawing: chainDress,
      };
    }
  }

  return declareStandingBodies({
    base: "mount",
    bodies: {
      mount: {
        sites: {
          hook: {
            at: [0, 0, 0],
            surface: { type: "point" },
          },
        },
      },
      swung: {},
      swayed: {},
      bag: {
        solids,
        sites: {
          target: {
            at: [0, M.less(bagTop, M.times(0.5, height)), radius],
            turn: PART_FRAMES.Y_TO_POS_Z,
            surface: { type: "rectangle", width: diameter, depth: height },
          },
        },
      },
    },
    joints: {
      swing: {
        type: "hinge",
        parent: "mount",
        child: "swung",
        at: [0, 0, 0],
        turn: PART_FRAMES.Y_TO_POS_X,
        range: [M.times(-1, swingTravel), swingTravel],
      },
      sway: {
        type: "hinge",
        parent: "swung",
        child: "swayed",
        at: [0, 0, 0],
        turn: PART_FRAMES.Y_TO_POS_Z,
        range: [M.times(-1, swingTravel), swingTravel],
      },
      twist: {
        type: "hinge",
        parent: "swayed",
        child: "bag",
        at: [0, 0, 0],
        turn: PART_FRAMES.IDENTITY,
        range: [M.times(-1, twistTravel), twistTravel],
      },
    },
    totalKg: massKg,
    ...(chain === undefined
      ? {}
      : { counts: { strands: { count: stated, least: 1, reason: "A strand carries the bag." } } }),
  });
}
