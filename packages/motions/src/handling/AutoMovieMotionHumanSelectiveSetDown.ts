import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanSelectiveSetDown,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanCustody } from "../authoring/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanChain } from "../chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";

/** Retain a small object in the palm while setting another down with the pinch. */
export namespace AutoMovieMotionHumanSelectiveSetDown {
  /**
   * Stage the named episode for its performer. The native motion carries its
   * own template with the chain and leaves the retained item held.
   *
   * @param input The performer, hand, two items and receiving tabletop mark.
   * @returns The chain playing the episode, ready for subsequent actions.
   * @throws {AutoMovieMotionHumanRefusal} When the id or performer is empty.
   * @mechanics delegated
   */
  export function stage(
    input: IAutoMovieMotionHumanSelectiveSetDown.IStage,
  ): IStaged {
    if (input.id.trim().length === 0 || input.performer.trim().length === 0)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "selectiveSetDown.id",
        value: input.id,
        reason: "the episode needs an id and a performing subject",
        fix: "give the tabletop episode and its performer distinct names",
      });
    const episode: IAutoMovieMotionHumanSelectiveSetDown.IStage = {
      ...input,
      selected: { ...input.selected },
      retained: { ...input.retained },
      table: { ...input.table, mark: { ...input.table.mark } },
    };
    return {
      chain: AutoMovieMotionHumanChain.subject(episode.performer).play({
        name: `selectiveSetDown/${episode.id}`,
        anchor: episode.id,
        template: prepare,
        params: episode,
      }),
    };
  }

  /** The chain playing the episode. */
  export interface IStaged {
    chain: AutoMovieMotionHumanChain;
  }
}

function prepare(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSelectiveSetDown.IStage>,
): IAutoMovieMotionHumanPrepared {
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    ...AutoMovieMotionHumanCustody.prepareSelectivePlacement(context, context.params),
    parts: [],
    interrupts: {},
  });
}
