import type {
  IAutoMovieFormationBlock,
  IAutoMovieFormationDesign,
  IAutoMovieMotionHumanEnsemble,
  IAutoMovieMotionHumanFormation,
  IAutoMovieMotionHumanPopulation,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { count as humanFormationCount } from "../human-formation/count";
import { prepare as humanFormationPrepare } from "../human-formation/prepare";
import type { IDesignOrigin } from "./IDesignOrigin";
import type { IDesignResult } from "./IDesignResult";

/**
 * An ensemble's formation as one formation design: its blocks as the design's
 * blocks (`IAutoMovieFormationBlock`), its frame at a film second as the
 * design's anchor and facing turned about (the engine lays a layout's depth
 * ahead, the formation behind), and every member that is performed as a hero
 * override, so the population layer draws the others.
 *
 * @param ensemble The ensemble, standing in a formation.
 * @param props The design's id and model group, and the film second its frame
 * is read at.
 * @returns The design.
 * @throws {AutoMovieMotionHumanRefusal} When the ensemble has no formation or no population
 * member.
 */
export function design(
  ensemble: IAutoMovieMotionHumanEnsemble.IEnsemble,
  props: IAutoMovieMotionHumanPopulation.IDesignProps,
): IAutoMovieFormationDesign {
  const formation: IAutoMovieMotionHumanFormation | undefined =
    ensemble.input.formation;
  const population: number = ensemble.members.filter(
    (m: IAutoMovieMotionHumanEnsemble.IMember): boolean =>
      m.detail === "population",
  ).length;
  if (formation === undefined || population === 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: `${ensemble.input.id}.detail`,
      value: population,
      reason:
        formation === undefined
          ? "a population is laid by the ensemble's formation, and it has none"
          : "the ensemble has no population member",
      fix: "give the ensemble a formation and declare its background members `population`",
    });
  const origin: IDesignOrigin = humanFormationPrepare(formation).frame(
    props.time ?? 0,
  );
  return {
    id: props.id,
    model: props.model,
    count: humanFormationCount(formation),
    layout: formation.blocks[0]!.layout,
    blocks: formation.blocks.map(
      (
        block: IAutoMovieMotionHumanFormation.IBlock,
      ): IAutoMovieFormationBlock => ({
        layout: block.layout,
        count: block.count,
        ...(block.offset === undefined ? {} : { offset: block.offset }),
        ...(block.facing === undefined ? {} : { facing: block.facing }),
        seed: block.seed ?? 0,
      }),
    ),
    anchor: origin.at,
    facingDeg: origin.heading + 180,
    seed: formation.blocks[0]!.seed ?? 0,
    capabilities: [],
    heroOverrides: ensemble.members
      .filter(
        (m: IAutoMovieMotionHumanEnsemble.IMember): boolean =>
          m.detail !== "population",
      )
      .map(
        (m: IAutoMovieMotionHumanEnsemble.IMember): IDesignResult => ({
          slot: m.index,
          actor: m.subject,
        }),
      ),
  };
}
