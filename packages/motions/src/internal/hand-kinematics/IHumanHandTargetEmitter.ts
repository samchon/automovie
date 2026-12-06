import {
  prepareHumanArmTargetTarget,
} from "../arm-targeting/prepareHumanArmTargetTarget";

/**
 * Existing raw-row producer, retaining only genuine fixed local-surface
 * geometry.
 */
type ITargetEmitter = ReturnType<
  typeof prepareHumanArmTargetTarget
>;

export type { ITargetEmitter as IHumanHandTargetEmitter };
