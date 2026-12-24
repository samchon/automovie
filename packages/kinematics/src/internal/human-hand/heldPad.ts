import type { IHumanAction } from "../human-action/IHumanAction";

export function heldPad(
  digit: Extract<IHumanAction.Part, { type: "handDriveHeld" }>["props"]["by"]["digit"],
) {
  return digit === "little" ? "littleTip" : `${digit}Pad` as const;
}
