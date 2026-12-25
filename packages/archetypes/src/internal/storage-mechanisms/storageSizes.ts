import type { AutoMovieArchetypeStorage } from "../../models/furniture/AutoMovieArchetypeStorage";

type Dimension = AutoMovieArchetypeStorage.Dimension;

/** The sizes of the parts that one piece of storage has. */
export function storageSizes(
  form: Readonly<AutoMovieArchetypeStorage.IForm>,
): readonly Dimension[] {
  const having = (
    has: boolean,
    ...sizes: readonly Dimension[]
  ): readonly Dimension[] => (has ? sizes : []);
  const { base, front } = form;
  return [
    "mass",
    "width",
    "height",
    "depth",
    "panel",
    ...having(base === "plinth", "plinth"),
    ...having(base === "legs", "legs", "legWidth"),
    ...having(
      front !== "open",
      "leaf",
      "pullLength",
      "pullDiameter",
      "pullClearance",
    ),
    ...having(front === "doors", "pullHeight", "pullInset", "swing"),
    ...having(
      front === "drawers",
      "travel",
      "slideLength",
      "slideSpace",
      "slideHeight",
      "slideMember",
      "wall",
      "reveal",
      "boxRoom",
      "rearGap",
    ),
    ...having(front !== "drawers" && form.shelves === "hat", "shelfHeight"),
  ];
}
