import type { IHumanFigure } from "./IHumanFigure";

/** Find a rigid part of the figure. */
export function figurePart(
  solids: IHumanFigure["solids"] | ((bone: string) => IHumanFigure["solids"][number] | undefined),
  bone: string,
): IHumanFigure["solids"][number] {
  const part = typeof solids === "function" ? solids(bone) : solids.find(({ carrier }) => carrier.bone === bone);
  if (part === undefined) throw new Error(`The figure has no part ${bone}.`);
  return part;
}
