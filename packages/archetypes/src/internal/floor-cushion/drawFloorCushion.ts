import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeFloorCushion } from "../../models/furniture/AutoMovieArchetypeFloorCushion";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { BEAN_BAG_SLUMP } from "./BEAN_BAG_SLUMP";
import { FLOOR_CUSHION_UNITS } from "./FLOOR_CUSHION_UNITS";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";

type Dimension = AutoMovieArchetypeFloorCushion.Dimension;
type Kind = AutoMovieArchetypeFloorCushion.Kind;

const HANDLE = {
  handleSpan: "The distance between the sewn ends of the carry handle.",
  handleReach: "How far the carry handle stands out from the side.",
  handleThickness: "The thickness of the padded carry handle.",
};

const ZABUTON_LIMITS = authoredLimits<Dimension>(FLOOR_CUSHION_UNITS, {
  width: "The width of the zabuton across X.",
  length: "The depth of the zabuton along Z.",
  thickness: "The thickness of the stuffed middle.",
  seam: "The height of the side seam.",
  mass: "The mass of the zabuton with its filling.",
});

const POUF_LIMITS = authoredLimits<Dimension>(FLOOR_CUSHION_UNITS, {
  diameter: "The diameter of the pouf without its handle.",
  height: "The height of the pouf.",
  edgeRadius: "The rounding of the two rims.",
  ...HANDLE,
  mass: "The mass of the pouf with its filling.",
});

const BEAN_BAG_LIMITS = authoredLimits<Dimension>(FLOOR_CUSHION_UNITS, {
  diameter: "The largest diameter of the slumped bag without its handle.",
  height: "The seat height of the slumped bag.",
  bolsterHeight: "The height of the back bolster.",
  bolsterDepth: "The depth of the back bolster.",
  ...HANDLE,
  mass: "The mass of the bean bag with its filling.",
});

const HANDLE_CONSTRAINTS: readonly IAutoMovieModelConstraint<Dimension>[] = [
  {
    terms: { diameter: 1, handleSpan: -2 },
    minimum: 0,
    reason: "Both ends of the carry handle are sewn to the side at +X.",
  },
  {
    terms: { handleReach: 1, handleThickness: -2 },
    minimum: 0,
    reason: "The carry handle stands clear of the side.",
  },
];

/** The dimensions of the floor cushion family. */
export function drawFloorCushion(
  params: AutoMovieArchetypeFloorCushion.IParams,
  seed: number | undefined,
): IAutoMovieModelDraw<Dimension> {
  // A dimension of another kind reaches the chosen kind's limits and is
  // reported.
  const {
    location: _location,
    id: _id,
    squeeze: _squeeze,
    colors: _colors,
    build: _build,
    kind,
    ...stated
  } = params;
  const {
    slump = BEAN_BAG_SLUMP,
    laden: _laden,
    ...fixed
  } = { slump: undefined, laden: undefined, ...stated };
  return {
    family: "floorCushion",
    units: FLOOR_CUSHION_UNITS,
    ...(seed === undefined ? {} : { seed }),
    fixed,
    constraints: constraintsOf(slump.at(-1)!.out)[kind],
    choices: {
      kind: {
        value: kind,
        options: {
          zabuton: { limits: ZABUTON_LIMITS },
          pouf: { limits: POUF_LIMITS },
          beanBag: { limits: BEAN_BAG_LIMITS },
        },
      },
    },
  };
}

/** @param top A bean bag's flat top, as a share of its largest radius. */
const constraintsOf = (top: number): Readonly<
  Record<Kind, readonly IAutoMovieModelConstraint<Dimension>[]>
> => ({
  zabuton: [
    {
      terms: { thickness: 1, seam: -1 },
      minimum: 0,
      reason: "The faces swell out from the seam at the sides.",
    },
  ],
  pouf: [
    {
      terms: { diameter: 1, edgeRadius: -2 },
      minimum: 0,
      reason: "Both rounded rims fit across the diameter.",
    },
    {
      terms: { height: 1, edgeRadius: -2 },
      minimum: 0,
      reason: "Both rounded rims fit in the height.",
    },
    ...HANDLE_CONSTRAINTS,
  ],
  beanBag: [
    {
      terms: { diameter: sum<never>(0.5, scaled<never>(0.5, top)), bolsterDepth: -1 },
      minimum: 0,
      reason: "The bolster leaves seat depth in front of it.",
    },
    {
      terms: { height: 2, bolsterHeight: -1 },
      minimum: 0,
      reason: "The bolster, centred at seat height, stays above the floor.",
    },
    ...HANDLE_CONSTRAINTS,
  ],
});
