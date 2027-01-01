import type { AutoMovieArchetypeHospitalBed } from "../../../templates/furniture/AutoMovieArchetypeHospitalBed";
import type { IAutoMovieModelBand } from "@automovie/interface";
import type { IAutoMovieModelValue } from "@automovie/interface";
import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { HOSPITAL_BED_GOBED_SOURCE } from "./HOSPITAL_BED_GOBED_SOURCE";

export const HOSPITAL_BED_BANDS: Readonly<Partial<Record<AutoMovieArchetypeHospitalBed.Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>> = {
  width: AutoMovieArchetypeDraw.value("m", 0.91, { ...HOSPITAL_BED_GOBED_SOURCE, reads: "the patient surface" }),
  length: AutoMovieArchetypeDraw.value("m", 2.13, { ...HOSPITAL_BED_GOBED_SOURCE, reads: "the patient surface" }),
  overallLength: AutoMovieArchetypeDraw.value("m", 2.394, HOSPITAL_BED_GOBED_SOURCE),
  overallWidth: AutoMovieArchetypeDraw.value("m", 1.016, HOSPITAL_BED_GOBED_SOURCE),
  litter: AutoMovieArchetypeDraw.band("m", 0.368, 0.737, { ...HOSPITAL_BED_GOBED_SOURCE, reads: "the litter top's range" }),
  rail: AutoMovieArchetypeDraw.value("m", 0.22, {
    type: "web",
    title: "Hospital bed siderail height estimate",
    address: "https://www.stryker.com/us/en/acute-care/products/gobed-ii.html",
  }),
};
