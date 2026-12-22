import type {
  IAutoMovieModelDraw,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeFloorCushion } from "../../models/furniture/AutoMovieArchetypeFloorCushion";
import { FLOOR_CUSHION_UNITS } from "./FLOOR_CUSHION_UNITS";

type Dimension = AutoMovieArchetypeFloorCushion.Dimension;

function authored(
  unit: "m" | "kg",
  source: string,
  maximum: Dimension | null = null,
): {
  required: true;
  unit: "m" | "kg";
  minimum: number;
  maximum: Dimension | null;
  open: "minimum" | "both";
  source: string;
} {
  return {
    required: true,
    unit,
    minimum: 0,
    maximum,
    open: maximum === null ? "minimum" : "both",
    source,
  };
}

const ZABUTON_LIMITS: IAutoMovieModelOption<Dimension>["limits"] = {
  width: authored("m", "Authored: the zabuton width across X."),
  length: authored("m", "Authored: the zabuton depth along Z."),
  thickness: authored("m", "Authored: the stuffed thickness at the middle."),
  seam: authored("m", "Authored: the height of the side seam.", "thickness"),
  mass: authored("kg", "Authored: the zabuton mass with its filling."),
};

const POUF_LIMITS: IAutoMovieModelOption<Dimension>["limits"] = {
  diameter: authored("m", "Authored: the pouf diameter."),
  height: authored("m", "Authored: the pouf height."),
  edgeRadius: authored("m", "Authored: the rounding of the two rims.", "height"),
  mass: authored("kg", "Authored: the pouf mass with its filling."),
};

const BEAN_BAG_LIMITS: IAutoMovieModelOption<Dimension>["limits"] = {
  diameter: authored("m", "Authored: the bean bag diameter."),
  height: authored("m", "Authored: the seat height of the slumped bag."),
  edgeRadius: authored("m", "Authored: the rounding of the two rims.", "height"),
  bolsterHeight: authored("m", "Authored: the height of the back bolster."),
  bolsterDepth: authored("m", "Authored: the depth of the back bolster.", "diameter"),
  mass: authored("kg", "Authored: the bean bag mass with its filling."),
};

/** The dimensions of the floor cushion family. */
export function drawFloorCushion(
  params: AutoMovieArchetypeFloorCushion.IParams,
  seed: number | undefined,
): IAutoMovieModelDraw<Dimension> {
  const { location: _location, id: _id, kind, ...fixed } = params;
  const rims = [
    {
      terms: { diameter: 1, edgeRadius: -2 } as const,
      minimum: 0,
      reason: "Both rounded rims fit across the diameter.",
    },
    {
      terms: { height: 1, edgeRadius: -2 } as const,
      minimum: 0,
      reason: "Both rounded rims fit in the height.",
    },
  ];
  return {
    family: "floorCushion",
    units: FLOOR_CUSHION_UNITS,
    ...(seed === undefined ? {} : { seed }),
    fixed,
    constraints: kind === "zabuton"
      ? [
          {
            terms: { thickness: 1, seam: -4 },
            minimum: 0,
            reason: "The faces swell out from the seam at the edges.",
          },
        ]
      : kind === "pouf"
        ? rims
        : [
            ...rims,
            {
              terms: { diameter: 1, edgeRadius: -1, bolsterDepth: -1 },
              minimum: 0,
              reason: "The bolster leaves seat depth in front of it.",
            },
            {
              terms: { height: 2, bolsterHeight: -1 },
              minimum: 0,
              reason: "The bolster, centred at seat height, stays above the floor.",
            },
          ],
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
