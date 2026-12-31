import type {
  IAutoMovieModelBand,
  IAutoMovieModelSource,
  IAutoMovieModelValue,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import type { AircraftDrawnDimension } from "./AircraftDrawnDimension";

const noted = (source: IAutoMovieModelSource.IWeb, reads: string): IAutoMovieModelSource.IWeb =>
  ({ ...source, reads });

const EASA: IAutoMovieModelSource = {
  type: "web",
  title: "EASA TCDS A.024, Cessna 172 series, model 172S",
  address: "https://www.easa.europa.eu/es/downloads/7423/en",
};

const AOPA: IAutoMovieModelSource = {
  type: "web",
  title: "AOPA aircraft fact sheet, Cessna 172",
  address: "https://www.aopa.org/go-fly/aircraft-and-ownership/aircraft-fact-sheets/cessna-172",
};

export const AIRCRAFT_BANDS: Readonly<Record<AircraftDrawnDimension, IAutoMovieModelBand | IAutoMovieModelValue>> = {
  length: AutoMovieArchetypeDraw.value("m", 8.28, noted(AOPA, "length 27 ft 2 in (8.28 m)")),
  span: AutoMovieArchetypeDraw.value("m", 11, noted(EASA, "span 10.9982 m (36.08 ft)")),
  height: AutoMovieArchetypeDraw.value("m", 2.72, noted(AOPA, "height 8 ft 11 in (2.72 m)")),
  wingArea: AutoMovieArchetypeDraw.value("m2", 174 * (0.3048 * 0.3048), {
    type: "document",
    title: "Textron Aviation, Cessna 172S Pilot's Operating Handbook",
    place: "section 1",
    reads: "wing area 174 sq ft",
  }),
  mass: AutoMovieArchetypeDraw.band("kg", 744, 1157, {
    type: "several",
    sources: [
      noted(AOPA, "empty weight from 1,641 lb (744 kg)"),
      noted(EASA, "maximum takeoff weight 1157 kg (2550 lb)"),
    ],
  }),
};
