import type { IAutoMovieModelConstraint } from "@automovie/interface";

import type { AutoMovieArchetypeStorage } from "../../models/furniture/AutoMovieArchetypeStorage";

type Constraint = IAutoMovieModelConstraint<AutoMovieArchetypeStorage.Dimension>;

/**
 * How the parts of a piece of storage fit in each other.
 *
 * @param form The parts it has.
 * @param count The drawers or the shelves that share its height.
 */
export function storageFits(
  form: Readonly<AutoMovieArchetypeStorage.IForm>,
  count: number,
): readonly Constraint[] {
  const { base, front } = form;
  return [
    {
      terms: { width: 1, panel: -2 },
      minimum: 0,
      reason: "The sides leave room between them.",
    },
    ...(front === "open"
      ? []
      : [
          {
            terms: { depth: 1, panel: -1, leaf: -1 },
            minimum: 0,
            reason: "The back and the front leave room between them.",
          },
          {
            terms: { pullLength: 1, pullDiameter: -2 },
            minimum: 0,
            reason: "A pull's two feet stand apart.",
          },
        ]),
    ...(front === "drawers"
      ? drawerFits(base, count)
      : shelfFits(base, form.shelves, count)),
  ];
}

/** Shelves between the lowest board and the roof. */
function shelfFits(
  base: AutoMovieArchetypeStorage.IForm["base"],
  shelves: number | "hat",
  count: number,
): readonly Constraint[] {
  if (shelves === "hat")
    return [
      {
        terms: { height: 1, shelfHeight: -1, panel: -1 },
        minimum: 0,
        reason: "The hat shelf stands under the roof.",
      },
      {
        terms:
          base === "plinth"
            ? { shelfHeight: 1, panel: -1, plinth: -1 }
            : { shelfHeight: 1, panel: -2 },
        minimum: 0,
        reason: "The hat shelf stands over the bottom.",
      },
    ];
  return [
    {
      terms:
        base === "plinth"
          ? { height: 1, plinth: -1, panel: -(count + 1) }
          : { height: 1, panel: -(count + 2) },
      minimum: 0,
      reason: "Every shelf has room above it.",
    },
  ];
}

/** Boxes, each in its bay, and the slides that carry them. */
function drawerFits(
  base: AutoMovieArchetypeStorage.IForm["base"],
  count: number,
): readonly Constraint[] {
  const bay = {
    height: 1 / count,
    ...(base === "plinth" ? { plinth: -1 / count } : {}),
  };
  return [
    {
      terms: { ...bay, boxRoom: -2, wall: -1 },
      minimum: 0,
      reason: "Each drawer has walls above its bottom.",
    },
    {
      terms: { ...bay, slideHeight: -1 },
      minimum: 0,
      reason: "The slides of one drawer end below the next.",
    },
    {
      terms: { slideSpace: 1, slideMember: -3 },
      minimum: 0,
      reason: "Three slide members lie side by side beside a drawer.",
    },
    {
      terms: { slideLength: 1, travel: -0.5 },
      minimum: 0,
      reason: "The middle member keeps hold of the drawer and the case.",
    },
    {
      terms: { depth: 1, leaf: -1, panel: -1, slideLength: -1 },
      minimum: 0,
      reason: "The slides end before the back.",
    },
  ];
}
