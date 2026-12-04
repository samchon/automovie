import type {
  IAutoMovieComposition,
  IAutoMovieIntent,
} from "@automovie/interface";

import { readHumanActionChainParts } from "./readHumanActionChainParts";

/** Cut the last intent before it is synchronized. */
export function cutHumanActionChain(
  node: IAutoMovieComposition,
  until: IAutoMovieIntent.IUntil,
): IAutoMovieComposition {
  const parts: readonly IAutoMovieComposition[] =
    readHumanActionChainParts(node);
  const last: IAutoMovieComposition | undefined = parts.at(-1);
  if (last?.type === "at")
    throw new Error(
      "until cuts an action before it is synced; cut it first, then sync it",
    );
  if (last === undefined || last.type !== "intent")
    throw new Error("until cuts an action; append one first");
  return {
    type: "sequence",
    parts: [
      ...parts.slice(0, -1),
      { type: "intent", intent: { ...last.intent, until } },
    ],
  };
}
