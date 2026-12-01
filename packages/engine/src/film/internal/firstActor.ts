import { IAutoMovieLaunchAction } from "@automovie/interface";

export function firstActor(action: IAutoMovieLaunchAction): string | null {
  return typeof action.actor === "string"
    ? action.actor
    : (action.actor[0] ?? null);
}
