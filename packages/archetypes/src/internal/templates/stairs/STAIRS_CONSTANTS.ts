import type { AutoMovieModelUnit, IAutoMovieModelBand, IAutoMovieModelOption } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";

const STAIRS_IBC = { type: "web", title: "IBC 2021, read in its Illinois adoption", address: "https://up.codes/viewer/illinois/ibc-2021/chapter/10/means-of-egress" } as const;
const STAIRS_ADA = { type: "web", title: "2010 ADA Standards", address: "https://www.access-board.gov/ada/chapter/ch05/" } as const;

const STAIRS_BUILD = { clearance: 0.038, extension: 0.305 } as const;
const STAIRS_COLORS = { steps: "#b9b4a8", rail: "#55595f" } as const;
const STAIRS_LANDING: number = 48 * AutoMovieArchetypeUnits.INCH;
const STAIRS_UNITS: Readonly<
  Record<"steps" | "riser" | "tread" | "width" | "railHeight" | "railDiameter" | "slant" | "landing" | "mass", AutoMovieModelUnit>
> = {
  steps: "", riser: "m", tread: "m", width: "m", railHeight: "m", railDiameter: "m", slant: "m", landing: "m", mass: "kg",
};
const STAIRS_OCCUPANCIES: Readonly<Record<"under50" | "over50", IAutoMovieModelOption<keyof typeof STAIRS_UNITS>>> = {
  under50: { figures: { width: 0.914 } },
  over50: { figures: { width: 1.118 } },
};
const STAIRS_BANDS: Readonly<Record<"riser" | "railHeight" | "railDiameter", IAutoMovieModelBand>> = {
  riser: AutoMovieArchetypeDraw.band("m", 0.102, 0.178, { type: "several", sources: [{ ...STAIRS_IBC, reads: "1011.5.2, risers 4 to 7 in (102 to 178 mm)" }, { ...STAIRS_ADA, reads: "504.2" }] }),
  railHeight: AutoMovieArchetypeDraw.band("m", 0.865, 0.965, { type: "several", sources: [{ ...STAIRS_ADA, reads: "505.4, gripping surface 34 to 38 in (865 to 965 mm) above the nosings" }, { ...STAIRS_IBC, reads: "1014.2" }] }),
  railDiameter: AutoMovieArchetypeDraw.band("m", 0.032, 0.051, { ...STAIRS_ADA, reads: "505.7.1, circular gripping surface 1-1/4 to 2 in (32 to 51 mm)" }),
};
const STAIRS_REFERENCE = { steps: 7, tread: 0.3, mass: 40, rail: "both" } as const;

export const STAIRS_CONSTANTS = { STAIRS_BUILD, STAIRS_COLORS, STAIRS_LANDING, STAIRS_UNITS, STAIRS_OCCUPANCIES, STAIRS_BANDS, STAIRS_REFERENCE };
