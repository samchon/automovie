import type { IAutoMovieMotionHumanInterruptRow } from "@automovie/interface";

import type { IEntered as IHumanSegmentCutEntered } from "./IEntered";
import { find } from "./find";

/**
 * The interrupt row that legalises entering an action at a second, as `row`
 * reads it, without refusing a cut outside every window. An alignment trial
 * reads it (`HumanPerformancePlace.place`): the trial only measures the time
 * to the synced instant, and the cut is checked once, where the action is
 * placed at the start the alignment settles on. Godot's state machine
 * (7c97c297, `scene/animation/animation_node_state_machine.cpp`) checks a
 * transition's switch mode only at the switch it takes
 * (`_can_transition_to_next`), and its look-ahead reads the next state's
 * remaining length in a test-only pass that applies nothing
 * (`_transition_to_next_recursive`).
 * Parameter props: The entry.
 * Returns: The row, or undefined for a first action, a gap, a natural end
 * or a cut no window legalises.
 */
export function provisional(
  props: IHumanSegmentCutEntered,
): IAutoMovieMotionHumanInterruptRow | undefined {
  const { previous, before }: IHumanSegmentCutEntered = props;
  return previous === undefined || before === undefined
    ? undefined
    : find(previous, before, props)?.row;
}
