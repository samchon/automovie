import type { AutoMovieArchetypeDrinkware } from "../../models/props/container/AutoMovieArchetypeDrinkware";

type Dimension = AutoMovieArchetypeDrinkware.Dimension;

/** The sizes of the parts one vessel has. */
export function drinkwareSizes({
  outline,
  handle,
  stem,
}: AutoMovieArchetypeDrinkware.IForm): Dimension[] {
  const having = (
    has: boolean,
    ...sizes: readonly Dimension[]
  ): readonly Dimension[] => (has ? sizes : []);
  return [
    "height",
    "diameter",
    "wall",
    "mass",
    "fullContents",
    "fill",
    "level",
    ...having(outline !== "shoulder", "floorDiameter"),
    ...having(outline === "straight" || outline === "belly", "rimDiameter"),
    ...having(outline === "belly" || outline === "shoulder", "belly"),
    ...having(outline === "shoulder", "neckDiameter", "neckHeight"),
    ...having(handle, "handleDiameter", "handleOpening", "handleLoop"),
    ...having(stem, "stemLength", "stemDiameter", "baseDiameter"),
  ];
}
