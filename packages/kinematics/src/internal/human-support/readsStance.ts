import type { IHumanAction } from "../human-action/IHumanAction";
import { opensEntered } from "./opensEntered";

/** Whether a part of an action moves on the stance reference, which reads both measured soles. */
export function readsStance(action: IHumanAction, part: IHumanAction.Part): boolean {
  if (part.type === "footPlant")
    return !action.parts.some(({ type }: IHumanAction.Part): boolean => type === "ride");
  if (part.type === "support") {
    const { contacts, stances } = part.props;
    if (action.row.entryBase === "standing" && opensEntered(action, part)) return true;
    return (stances ? stances.flatMap((stance) => stance.contacts) : contacts ?? []).some(({ effector, target }): boolean =>
      effector.type === "foot" || effector.type === "held" ||
      (target !== undefined && "type" in target && target.type === "seat" && target.contacts?.some(({ type }): boolean => type !== "handhold") === true));
  }
  return part.type === "standUp" || part.type === "scoot" || part.type === "footwork" || part.type === "footSlide" ||
    part.type === "travel" || part.type === "stepClimb" || part.type === "stepOver" ||part.type === "stepShuffle" || part.type === "stepLunge" || part.type === "answerForce";
}
