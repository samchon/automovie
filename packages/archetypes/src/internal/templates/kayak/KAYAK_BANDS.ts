import type { IAutoMovieModelValue } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import type { KayakDimension } from "./KayakDimension";

const KAYAK_SOURCE = {
  type: "web" as const,
  title: "Wilderness Systems Pungo 120 product specifications",
  address: "https://www.confluenceoutdoor.com/en-us/products/pungo-120-recreational-kayak/9730262133" as const,
};

export const KAYAK_BANDS: Readonly<Partial<Record<KayakDimension, IAutoMovieModelValue>>> = {
  length: AutoMovieArchetypeDraw.value("m", 3.66, KAYAK_SOURCE),
  beam: AutoMovieArchetypeDraw.value("m", 0.74, KAYAK_SOURCE),
  depth: AutoMovieArchetypeDraw.value("m", 0.33, KAYAK_SOURCE),
  cockpitLength: AutoMovieArchetypeDraw.value("m", 1.45, KAYAK_SOURCE),
  cockpitWidth: AutoMovieArchetypeDraw.value("m", 0.56, KAYAK_SOURCE),
  mass: AutoMovieArchetypeDraw.value("kg", 22, KAYAK_SOURCE),
};
