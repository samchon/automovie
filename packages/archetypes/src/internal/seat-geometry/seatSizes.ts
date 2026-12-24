import type { AutoMovieArchetypeSeat } from "../../models/furniture/AutoMovieArchetypeSeat";

type Dimension = AutoMovieArchetypeSeat.Dimension;

/** The sizes of the parts one seat has. */
export function seatSizes(form: AutoMovieArchetypeSeat.IForm): Dimension[] {
  const having = (
    has: boolean,
    ...sizes: readonly Dimension[]
  ): readonly Dimension[] => (has ? sizes : []);
  const { arms, back, base } = form;
  const cornered = arms === "panels" && back !== "none";
  return [
    ...new Set<Dimension>([
      "mass",
      "seatHeight",
      "seatWidth",
      "slab",
      ...having(form.pan === "square", "seatDepth"),
      ...having(base === "legs", "leg"),
      ...having(
        base === "column",
        "base",
        "hub",
        "column",
        "spoke",
        "caster",
        "casterWidth",
        "tube",
      ),
      ...having(
        base === "plinth",
        "panel",
        "leg",
        "footHeight",
        "lip",
        "board",
        "handRoom",
        "gripOffset",
      ),
      ...having(back !== "none", "backHeight", "panel"),
      ...having(back === "reclining", "recline", "tube"),
      ...having(arms !== "none", "armHeight", "arm", "armLength"),
      ...having(arms === "posts", "post", "panel", "tube"),
      ...having(cornered, "cornerGap", "cornerSpan", "cornerSide"),
      ...having(form.footrest, "footrestDrop", "footrest", "tube"),
      ...having(
        base === "legs" && (arms === "panels" || form.shared),
        "gripInset",
        "gripOffset",
      ),
      ...having(form.shared, "places"),
    ]),
  ];
}
