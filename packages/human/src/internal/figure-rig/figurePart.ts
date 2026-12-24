import type { AutoMovieHumanoidBone } from "@automovie/interface";

import type { IHumanFigure } from "./IHumanFigure";

/** Find a rigid part of the figure. */
export function figurePart(
  solids: IHumanFigure["solids"],
  bone: AutoMovieHumanoidBone,
): IHumanFigure["solids"][number] {
  const part: IHumanFigure["solids"][number] | undefined = solids.find(
    ({ carrier }) => carrier.bone === bone,
  );
  if (part === undefined) throw new Error(`The figure has no part ${bone}.`);
  return part;
}
