import type { IAutoMovieModelValue } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";
import type { CanoePaddleDimension } from "./CanoePaddleDimension";

const CANOE_PADDLE_SOURCE = {
  type: "web" as const,
  title: "Bending Branches Expedition Plus product specifications",
  address: "https://www.bendingbranches.com/products/expedition-plus" as const,
};

export const CANOE_PADDLE_BANDS: Readonly<Partial<Record<CanoePaddleDimension, IAutoMovieModelValue>>> = {
  length: AutoMovieArchetypeDraw.value("m", 56 * AutoMovieArchetypeUnits.INCH, CANOE_PADDLE_SOURCE),
  bladeLength: AutoMovieArchetypeDraw.value("m", 19 * AutoMovieArchetypeUnits.INCH, CANOE_PADDLE_SOURCE),
  bladeWidth: AutoMovieArchetypeDraw.value("m", 8.2 * AutoMovieArchetypeUnits.INCH, CANOE_PADDLE_SOURCE),
  mass: AutoMovieArchetypeDraw.value("kg", 0.68, CANOE_PADDLE_SOURCE),
};
