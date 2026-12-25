import type { IAutoMovieModelSource } from "@automovie/interface";

import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeCar } from "../../models/vehicles/land/AutoMovieArchetypeCar";

type Sizes = Readonly<Partial<Record<AutoMovieArchetypeCar.Dimension, number>>>;

/**
 * The 2023 Transit Custom, short and long, metres and kilograms.
 *
 * - `l1`: Ford's specification, p. 3. The load space is 1,392 mm wide between the wheelhouses.
 * - `l2`: the dealer's guide's 5,450 mm.
 * - The front overhang of both, from the front of the van to the front wheels' centre: 958 mm by
 *   CarExpert's MK3 listings and a Ford brochure seen in search results, secondary. With the 992 mm
 *   rear overhang it closes both bodies exactly, 958 + 3,100 + 992 = 5,050 mm and 958 + 3,500 + 992
 *   = 5,450 mm.
 * - `tyres`: 215/65 R16C on its standard wheels, 215/60 R17C on its optional ones (p. 2).
 */
export const CAR_TRANSIT: {
  readonly source: IAutoMovieModelSource;
  readonly l1: Sizes;
  readonly l2: Sizes;
  readonly tyres: Readonly<Partial<Record<AutoMovieArchetypeCar.Tyre, Sizes>>>;
} = {
  source: {
    type: "web",
    title: "Ford Transit Custom 2023 technical specification, L1H1 van, p. 3",
    address: "https://www.fordpers.be/content/documents/news/2023/2023_10_09_transit_custom_2023_technical_specification_eu.pdf",
  },
  l1: {
    length: 5.05,
    width: 2.032,
    wheelbase: 3.1,
    frontOverhang: 0.958,
    mass: 1892,
    loadLength: 2.394,
    rearWheelhouse: (2.032 - 1.392) / 2,
  },
  l2: {
    length: 5.45,
    width: 2.032,
    height: 1.966,
    wheelbase: 3.5,
    frontOverhang: 0.958,
    rearWheelhouse: (2.032 - 1.392) / 2,
  },
  tyres: {
    r16c: {
      tyreWidth: 0.215,
      wheelDiameter: 16 * AutoMovieArchetypeUnits.INCH + 2 * 215 * AutoMovieArchetypeUnits.MILLIMETRE * 65 / 100,
    },
    r17c: {
      tyreWidth: 0.215,
      wheelDiameter: 17 * AutoMovieArchetypeUnits.INCH + 2 * 215 * AutoMovieArchetypeUnits.MILLIMETRE * 60 / 100,
    },
  },
};
