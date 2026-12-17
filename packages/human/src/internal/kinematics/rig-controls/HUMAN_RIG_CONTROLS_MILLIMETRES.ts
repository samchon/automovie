import { HUMAN_RIG_CONTROLS_CATALOGUE } from "./HUMAN_RIG_CONTROLS_CATALOGUE";
import type { HumanRigControlsCompiledChannel } from "./HumanRigControlsCompiledChannel";

/**
 * Exact jaw entries use their table's millimetre unit and remain disjoint from angles.
 */
export const HUMAN_RIG_CONTROLS_MILLIMETRES: ReadonlyMap<string, HumanRigControlsCompiledChannel> = new Map(
  HUMAN_RIG_CONTROLS_CATALOGUE.filter((
    row: HumanRigControlsCompiledChannel,
  ): boolean =>
    row.path.startsWith("head.jaw."),
  ).map((
    row: HumanRigControlsCompiledChannel,
  ): [string, HumanRigControlsCompiledChannel] => [row.path, row]),
);
