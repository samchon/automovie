import type { IAutoMovieModelConstraint } from "@automovie/interface";

import type { AutoMovieArchetypeStorage } from "../../models/furniture/AutoMovieArchetypeStorage";

type Constraint = IAutoMovieModelConstraint<AutoMovieArchetypeStorage.Dimension>;

/** Room inside the panels, across and from front to back. */
const HOLLOW: readonly Constraint[] = [
  {
    terms: { width: 1, panel: -2 },
    minimum: 0,
    reason: "The sides leave room between them.",
  },
  {
    terms: { depth: 1, panel: -1, leaf: -1 },
    minimum: 0,
    reason: "The back and the front leave room between them.",
  },
];

const PULLED: Constraint = {
  terms: { pullLength: 1, pullDiameter: -2 },
  minimum: 0,
  reason: "A pull's two feet stand apart.",
};

/**
 * How the parts of one kind fit in each other.
 *
 * @param kind The kind of storage.
 * @param count Its drawers or its shelves.
 */
export function storageFits(
  kind: AutoMovieArchetypeStorage.Kind,
  count: number,
): readonly Constraint[] {
  switch (kind) {
    case "bookcase":
      return [
        {
          terms: { width: 1, panel: -2 },
          minimum: 0,
          reason: "The sides leave room between them.",
        },
        {
          terms: { height: 1, plinth: -1, panel: -(count + 1) },
          minimum: 0,
          reason: "Every shelf has room above it.",
        },
      ];
    case "wardrobe":
      return [...HOLLOW, PULLED];
    case "locker":
      return [
        ...HOLLOW,
        PULLED,
        {
          terms: { height: 1, shelfHeight: -1, panel: -1 },
          minimum: 0,
          reason: "The hat shelf stands under the roof.",
        },
        {
          terms: { shelfHeight: 1, panel: -2 },
          minimum: 0,
          reason: "The hat shelf stands over the bottom.",
        },
      ];
    case "chest":
    case "filingCabinet":
      return [
        ...HOLLOW,
        PULLED,
        {
          terms: { height: 1 / count, boxRoom: -2, wall: -1 },
          minimum: 0,
          reason: "Each drawer has walls above its bottom.",
        },
        {
          terms: { height: 1 / count, slideHeight: -1 },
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
}
