import type { AutoMovieEngineMotionBallistic } from "../../motion/AutoMovieEngineMotionBallistic";
import type { IStagedRoundLookup } from "./IStagedRoundLookup";
import { prepareUniqueRoundLookup } from "./prepareUniqueRoundLookup";

/** Reuse each staging inventory when binding more than the launch prop. */
export function prepareStagedRoundLookup(input: AutoMovieEngineMotionBallistic.ISceneFlightInput): IStagedRoundLookup {
  const shared: boolean = input.colliders.length !== 0;
  let mounted: ReadonlySet<string> | undefined;
  return {
    node: prepareUniqueRoundLookup(input.staged.scene.nodes, shared),
    model: prepareUniqueRoundLookup(input.models, shared),
    mounted: (id: string): boolean => {
      if (!shared) return input.staged.mounts.some((mount) => mount.node === id);
      mounted ??= new Set(input.staged.mounts.map((mount) => mount.node));
      return mounted.has(id);
    },
  };
}
