import type { AutoMovieArchetypeStorage } from "../../../templates/furniture/AutoMovieArchetypeStorage";

/** Boards of wood, a darker case than its front. */
const WOODEN = {
  matter: "wood",
  base: "floor",
  colors: {
    case: "#9b7a55",
    front: "#b08a60",
    lining: "#c9a77c",
    slides: "#b9bcc2",
    pulls: "#55595f",
  },
} as const;

/** Painted sheet steel. */
const STEEL = {
  matter: "steel",
  base: "floor",
  colors: {
    case: "#8f979e",
    front: "#8f979e",
    lining: "#a3acb4",
    slides: "#b9bcc2",
    pulls: "#55595f",
  },
} as const;

/** The parts and the look of each piece of storage that has a name. */
export const STORAGE_FORMS: Readonly<AutoMovieArchetypeStorage.IForms> = {
  wardrobe: {
    ...WOODEN,
    name: "wardrobe",
    front: "doors",
    hinges: "both",
    shelves: 0,
  },
  chest: { ...WOODEN, name: "chest of drawers", front: "drawers", drawers: 3 },
  filingCabinet: {
    ...STEEL,
    name: "filing cabinet",
    front: "drawers",
    drawers: 4,
  },
  locker: {
    ...STEEL,
    colors: { ...STEEL.colors, front: "#a3acb4" },
    name: "locker",
    base: "legs",
    front: "doors",
    hinges: "right",
    shelves: "hat",
  },
  bookcase: {
    ...WOODEN,
    colors: { ...WOODEN.colors, case: "#efece6" },
    name: "bookcase",
    base: "plinth",
    front: "open",
    shelves: 5,
  },
};
