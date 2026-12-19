import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeMotorcycle } from "../../models/vehicles/land/AutoMovieArchetypeMotorcycle";

/**
 * Each kind's read machines, each whole: its seat height, wheelbase, overall
 * width (taken as the handlebar's), tyres' outer diameters
 * (`AutoMovieArchetypeUnits.TYRE`) and kerb or wet mass. The CB500 Hornet at
 * Honda UK's page (the 2026 E-Clutch version: seat 785 mm, wheelbase 1,410,
 * 800 mm wide, 120/70 ZR17 and 160/60 ZR17, 191 kg;
 * https://www.honda.co.uk/motorcycles/range/street/cb500-hornet/specifications-and-price.html);
 * the MT-07 at Yamaha's 2019 factsheet, p. 4 (seat 805 mm, wheel base 1,400,
 * 745 mm wide, 120/70 ZR17 and 180/55 ZR17, wet weight 182 kg;
 * https://cdn2.yamaha-motor.eu/prod/product-assets/2019/MT07/Factsheets/2019-MT07_en.pdf);
 * the PCX125 at Honda UK's page (the 2025 version: seat 763 mm, wheelbase
 * 1,315, 740 mm wide, 110/70-14 and 130/70-13, 134 kg;
 * https://www.honda.co.uk/motorcycles/range/scooter/pcx-125/specifications.html).
 */
export const MOTORCYCLE_MODELS: Readonly<
  Record<
    AutoMovieArchetypeMotorcycle.Kind,
    Readonly<
      Partial<
        Record<
          AutoMovieArchetypeMotorcycle.Model,
          Readonly<Partial<Record<AutoMovieArchetypeMotorcycle.Dimension, number>>>
        >
      >
    >
  >
> = {
  motorcycle: {
    cb500Hornet: {
      seatHeight: 0.785,
      wheelbase: 1.41,
      width: 0.8,
      frontWheelDiameter: AutoMovieCoreModelCompiler.derive(AutoMovieArchetypeUnits.TYRE, { width: 120, aspect: 70, rim: 17 }),
      wheelDiameter: AutoMovieCoreModelCompiler.derive(AutoMovieArchetypeUnits.TYRE, { width: 160, aspect: 60, rim: 17 }),
      mass: 191,
    },
    mt07: {
      seatHeight: 0.805,
      wheelbase: 1.4,
      width: 0.745,
      frontWheelDiameter: AutoMovieCoreModelCompiler.derive(AutoMovieArchetypeUnits.TYRE, { width: 120, aspect: 70, rim: 17 }),
      wheelDiameter: AutoMovieCoreModelCompiler.derive(AutoMovieArchetypeUnits.TYRE, { width: 180, aspect: 55, rim: 17 }),
      mass: 182,
    },
  },
  scooter: {
    pcx125: {
      seatHeight: 0.763,
      wheelbase: 1.315,
      width: 0.74,
      frontWheelDiameter: AutoMovieCoreModelCompiler.derive(AutoMovieArchetypeUnits.TYRE, { width: 110, aspect: 70, rim: 14 }),
      wheelDiameter: AutoMovieCoreModelCompiler.derive(AutoMovieArchetypeUnits.TYRE, { width: 130, aspect: 70, rim: 13 }),
      mass: 134,
    },
  },
};
