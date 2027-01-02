import type { AutoMovieArchetypeWalker } from "../../../../templates/props/AutoMovieArchetypeWalker";
import { WALKER_ROLLATOR_REFERENCE } from "./WALKER_ROLLATOR_REFERENCE";

export const WALKER_REFERENCE: Readonly<{
  standard: Readonly<Pick<AutoMovieArchetypeWalker.IFrameParams, "diameter" | "depth" | "wheelWidth">>;
  rollator: Readonly<Record<AutoMovieArchetypeWalker.RollatorDimension, number>>;
}> = {
  standard: { diameter: 0.027, depth: 0.4572, wheelWidth: 0.024 },
  rollator: WALKER_ROLLATOR_REFERENCE,
};
