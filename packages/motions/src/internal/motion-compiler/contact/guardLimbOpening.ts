import type { IHumanLimbKey } from "../../prepared-tracks/IHumanLimbKey";
import { guardLimbData } from "./guardLimbData";

/** Only a plain, independent stop can seed another fit of the same opening. */
export function guardLimbOpening(
  key: IHumanLimbKey,
): (() => boolean) | undefined {
  for (const field of Object.getOwnPropertyNames(key))
    if (field !== "type" && field !== "time" && field !== "frame" &&
        field !== "pose" && field !== "goal") return undefined;
  const guard: (() => boolean) | undefined = guardLimbData(key);
  if (guard === undefined || key.type !== "stop" || key.time !== 0 ||
      key.frame === undefined || key.goal.reach !== "exact") return undefined;
  for (const field of Object.getOwnPropertyNames(key.goal))
    if (field !== "point" && field !== "bend" && field !== "rotation" &&
        field !== "reach") return undefined;
  return guard;
}
