import type { IAutoMovieComposition } from "@automovie/interface";

import type { AutoMovieMotionHumanChainCore } from "../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { overlayHumanActionChainMarkOverlay as markOverlay } from "./overlayHumanActionChainMarkOverlay";
import { readHumanActionChainParts } from "./readHumanActionChainParts";

/** Admit a carrier before building and marking its overlay. */
export function overlayHumanActionChain(
  chain: Pick<AutoMovieMotionHumanChainCore, "node" | "subject">,
  build: () => IAutoMovieComposition,
): IAutoMovieComposition {
  const parts: readonly IAutoMovieComposition[] = readHumanActionChainParts(
    chain.node,
  );
  const last: IAutoMovieComposition | undefined = parts.at(-1);
  const carried: boolean =
    last !== undefined &&
    last.type === "parallel" &&
    last.parts[0]?.type === "intent" &&
    last.parts[0].intent.subject === chain.subject;
  if (last?.type === "at")
    throw new Error(
      "over rides an action before it is synced; put the overlays on it first, then sync it",
    );
  if (last === undefined || !(last.type === "intent" || carried))
    throw new Error("over rides an action; append one first");

  const overlay: IAutoMovieComposition = markOverlay(build());
  return {
    type: "sequence",
    parts: [
      ...parts.slice(0, -1),
      {
        type: "parallel",
        parts:
          last.type === "parallel" ? [...last.parts, overlay] : [last, overlay],
      },
    ],
  };
}
