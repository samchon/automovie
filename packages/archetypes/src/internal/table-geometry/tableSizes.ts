import type { AutoMovieArchetypeTable } from "../../models/furniture/AutoMovieArchetypeTable";

type Dimension = AutoMovieArchetypeTable.Dimension;

/** The sizes that each support adds to those of the top. */
const SUPPORTS: Readonly<
  Record<AutoMovieArchetypeTable.IForm["support"], readonly Dimension[]>
> = {
  legs: ["leg", "legInset", "gripInset", "gripOffset"],
  pedestals: [
    "pedestalWidth",
    "pedestalDepth",
    "pedestalInset",
    "panel",
    "gripInset",
    "gripOffset",
  ],
  base: ["knee", "panel"],
};

/** The sizes of the parts that one table has. */
export function tableSizes({
  support,
}: Readonly<AutoMovieArchetypeTable.IForm>): readonly Dimension[] {
  return [
    "height",
    "length",
    "depth",
    "top",
    "perchDepth",
    "mass",
    ...SUPPORTS[support],
  ];
}
