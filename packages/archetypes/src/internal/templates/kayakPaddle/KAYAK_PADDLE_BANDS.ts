import type { IAutoMovieModelBand, IAutoMovieModelValue } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import type { KayakPaddleDimension } from "./KayakPaddleDimension";

const KAYAK_PADDLE_SOURCE = {
  type: "web" as const,
  title: "Werner Skagit FG adjustable straight shaft",
  address: "https://wernerpaddles.com/products/werner-skagit-fg-adjustable-straight-shaft-kayak-paddle" as const,
};

export const KAYAK_PADDLE_BANDS: Readonly<Partial<Record<KayakPaddleDimension, IAutoMovieModelBand | IAutoMovieModelValue>>> = {
  length: AutoMovieArchetypeDraw.band("m", 2.2, 2.6, KAYAK_PADDLE_SOURCE),
  bladeLength: AutoMovieArchetypeDraw.value("m", 0.49, KAYAK_PADDLE_SOURCE),
  bladeWidth: AutoMovieArchetypeDraw.value("m", 0.156, KAYAK_PADDLE_SOURCE),
  mass: AutoMovieArchetypeDraw.value("kg", 1.042, KAYAK_PADDLE_SOURCE),
};
