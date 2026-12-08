import type {
  IAutoMovieComposition,
  IAutoMovieMotionHumanChainCore,
} from "@automovie/interface";

/** Place the draw on the carrier when the last action has overlays. */
export function syncHumanActionChainApplyLatency(
  node: IAutoMovieComposition,
  sync: IAutoMovieMotionHumanChainCore.ISync,
): IAutoMovieComposition {
  return node.type === "intent"
    ? {
        type: "intent",
        intent: {
          ...node.intent,
          parameters: { ...node.intent.parameters, latency: sync.latency },
        },
      }
    : node.type === "parallel"
      ? {
          type: "parallel",
          parts: [
            syncHumanActionChainApplyLatency(node.parts[0]!, sync),
            ...node.parts.slice(1),
          ],
        }
      : node;
}
