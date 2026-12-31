import type { IAutoMovieModelSource, IAutoMovieModelValue } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import type { DoubleScullDimension } from "./DoubleScullDimension";

const HULL_SOURCE: IAutoMovieModelSource = {
  type: "web",
  title: "Filippi F13",
  address: "https://www.filippiboats.com/eng/boats/competition/double-pair/f13",
};

const OARS_SOURCE: IAutoMovieModelSource = {
  type: "web",
  title: "Empacher adjustable racing sculls",
  address: "https://www.empacher.com/en/products/sculls-oars/racing-scull",
};

const RIG_SOURCE: IAutoMovieModelSource = {
  type: "web",
  title: "Filippi order form, sculling span and height",
  address: "https://www.filippiboats.com/application/files/1817/5247/9595/order_form_v25_r2.pdf",
};

const OARS_AND_RIG_SOURCE: IAutoMovieModelSource = {
  type: "several",
  sources: [OARS_SOURCE, RIG_SOURCE],
};

export const DOUBLE_SCULL_BANDS: Readonly<Partial<Record<DoubleScullDimension, IAutoMovieModelValue>>> = {
  length: AutoMovieArchetypeDraw.value("m", 9.4, HULL_SOURCE),
  beam: AutoMovieArchetypeDraw.value("m", 0.33, HULL_SOURCE),
  oarLength: AutoMovieArchetypeDraw.value("m", 2.9, OARS_AND_RIG_SOURCE),
  oarMass: AutoMovieArchetypeDraw.value("kg", 1.41, OARS_SOURCE),
};
