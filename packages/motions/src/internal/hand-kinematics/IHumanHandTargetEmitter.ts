import {
  prepareHumanArmTargetTarget,
} from "../../compose/internal/prepareHumanArmTargetTarget";

/*
 * Existing raw-row producer, retaining only genuine fixed local-surface
 * geometry.
 */
type ITargetEmitter = ReturnType<
  typeof prepareHumanArmTargetTarget
>;

export type { ITargetEmitter as IHumanHandTargetEmitter };
