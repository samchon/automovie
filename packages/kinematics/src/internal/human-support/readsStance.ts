import type { IHumanAction } from "../human-action/IHumanAction";

/** Whether a part of an action moves on the stance reference, which reads both measured soles. */
export function readsStance(action: IHumanAction, part: IHumanAction.Part): boolean {
  switch (part.type) {
    case "footwork":
    case "footSlide":
    case "stepShuffle":
    case "stepLunge":
      return true;
    case "footPlant":
      return !action.parts.some(({ type }: IHumanAction.Part): boolean => type === "ride");
    case "support":
      return part.props.contacts?.some(({ effector }): boolean => effector.type === "held") === true;
    default:
      return false;
  }
}
