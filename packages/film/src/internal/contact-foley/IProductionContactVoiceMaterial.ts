import type { AutoMovieAcousticMaterial } from "@automovie/interface";

import { CONTACT_MODES } from "./CONTACT_MODES";

export type IProductionContactVoiceMaterial =
  (typeof CONTACT_MODES)["materials"][AutoMovieAcousticMaterial];
