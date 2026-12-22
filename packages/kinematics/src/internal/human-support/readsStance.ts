import type { IHumanAction } from "../human-action/IHumanAction";

/** Whether a part of an action moves on the stance reference, which reads both measured soles. */
export function readsStance(action: IHumanAction, part: IHumanAction.Part): boolean {
  if (part.type === "footPlant")
    return !action.parts.some(({ type }: IHumanAction.Part): boolean => type === "ride");
  if (part.type === "support")
    return part.props.contacts?.some(({ effector }): boolean => effector.type === "held") === true;
  return part.type === "footwork" || part.type === "footSlide" || part.type === "stepShuffle" || part.type === "stepLunge";
}
