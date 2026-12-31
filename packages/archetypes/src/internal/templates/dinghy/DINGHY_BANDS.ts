import type { IAutoMovieModelSource, IAutoMovieModelValue } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import type { DinghyDimension } from "./DinghyDimension";

const DINGHY_SOURCE: IAutoMovieModelSource = {
  type: "web",
  title: "RS Sailing Feva Mk2 specifications",
  address: "https://www.rssailing.com/project/rs-feva/",
};

export const DINGHY_BANDS: Readonly<Partial<Record<DinghyDimension, IAutoMovieModelValue>>> = {
  length: AutoMovieArchetypeDraw.value("m", 3.64, DINGHY_SOURCE),
  beam: AutoMovieArchetypeDraw.value("m", 1.42, DINGHY_SOURCE),
  mainArea: AutoMovieArchetypeDraw.value("m2", 5.5, DINGHY_SOURCE),
};
