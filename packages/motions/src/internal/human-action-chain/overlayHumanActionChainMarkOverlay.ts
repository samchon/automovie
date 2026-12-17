import type { IAutoMovieComposition } from "@automovie/interface";

/** Mark every overlay intent, including an action already tied to an anchor. */
export function overlayHumanActionChainMarkOverlay(
  node: IAutoMovieComposition,
): IAutoMovieComposition {
  switch (node.type) {
    case "intent":
      return {
        type: "intent",
        intent: {
          ...node.intent,
          parameters: { ...node.intent.parameters, over: true },
        },
      };
    case "sequence":
    case "parallel":
      return {
        type: node.type,
        parts: node.parts.map(overlayHumanActionChainMarkOverlay),
      };
    case "at":
      return { ...node, part: overlayHumanActionChainMarkOverlay(node.part) };
  }
}
