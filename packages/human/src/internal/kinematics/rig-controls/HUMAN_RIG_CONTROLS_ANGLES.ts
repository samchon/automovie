import { HUMAN_RIG_CONTROLS_CATALOGUE } from "./HUMAN_RIG_CONTROLS_CATALOGUE";
import type { HumanRigControlsCompiledChannel } from "./HumanRigControlsCompiledChannel";

/**
 * Exact expanded angular entries; jaw millimetres remain outside degree admission.
 */
export const HUMAN_RIG_CONTROLS_ANGLES: ReadonlyMap<string, HumanRigControlsCompiledChannel> = new Map(
  HUMAN_RIG_CONTROLS_CATALOGUE.filter(
    (row: HumanRigControlsCompiledChannel): boolean => !row.path.startsWith("head.jaw."),
  ).map((
    row: HumanRigControlsCompiledChannel,
  ): [string, HumanRigControlsCompiledChannel] => [row.path, row]),
);
