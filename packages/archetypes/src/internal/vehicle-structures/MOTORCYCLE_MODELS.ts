import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeMotorcycle } from "../../models/vehicles/land/AutoMovieArchetypeMotorcycle";

/**
 * Each kind's read machines, each whole: its seat height, wheelbase, overall
 * width (taken as the handlebar's), tyres' outer diameters and widths
 * (nominal size from rim and tyre markings), rake, trail, ground clearance and
 * kerb or wet mass. The CB500 Hornet at
 * Honda UK's page (the 2026 E-Clutch version: seat 785 mm, wheelbase 1,410,
 * 800 mm wide, 120/70 ZR17 and 160/60 ZR17, caster 25.5 degrees, trail 102 mm,
 * ground clearance 145 mm, 191 kg;
 * https://www.honda.co.uk/motorcycles/range/street/cb500-hornet/specifications-and-price.html);
 * the MT-07 at Yamaha's 2019 factsheet, p. 4 (seat 805 mm, wheel base 1,400,
 * 745 mm wide, 120/70 ZR17 and 180/55 ZR17, caster 24 degrees 50 minutes, trail
 * 90 mm, ground clearance 140 mm, wet weight 182 kg;
 * https://cdn2.yamaha-motor.eu/prod/product-assets/2019/MT07/Factsheets/2019-MT07_en.pdf);
 * the PCX125 at Honda UK's page (the 2025 version: seat 763 mm, wheelbase
 * 1,315, 740 mm wide, 110/70-14 and 130/70-13, caster 26.5 degrees, trail 80 mm,
 * ground clearance 135 mm, 134 kg;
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
      frontWheelDiameter: 17 * AutoMovieArchetypeUnits.INCH + 2 * 120 * 0.001 * (70 / 100),
      wheelDiameter: 17 * AutoMovieArchetypeUnits.INCH + 2 * 160 * 0.001 * (60 / 100),
      frontRimDiameter: 17 * AutoMovieArchetypeUnits.INCH,
      rimDiameter: 17 * AutoMovieArchetypeUnits.INCH,
      frontTyreWidth: 0.12,
      tyreWidth: 0.16,
      rake: 25.5,
      trail: 0.102,
      groundClearance: 0.145,
      mass: 191,
    },
    mt07: {
      seatHeight: 0.805,
      wheelbase: 1.4,
      width: 0.745,
      frontWheelDiameter: 17 * AutoMovieArchetypeUnits.INCH + 2 * 120 * 0.001 * (70 / 100),
      wheelDiameter: 17 * AutoMovieArchetypeUnits.INCH + 2 * 180 * 0.001 * (55 / 100),
      frontRimDiameter: 17 * AutoMovieArchetypeUnits.INCH,
      rimDiameter: 17 * AutoMovieArchetypeUnits.INCH,
      frontTyreWidth: 0.12,
      tyreWidth: 0.18,
      rake: 24 + 50 / 60,
      trail: 0.09,
      groundClearance: 0.14,
      mass: 182,
    },
  },
  scooter: {
    pcx125: {
      seatHeight: 0.763,
      wheelbase: 1.315,
      width: 0.74,
      frontWheelDiameter: 14 * AutoMovieArchetypeUnits.INCH + 2 * 110 * 0.001 * (70 / 100),
      wheelDiameter: 13 * AutoMovieArchetypeUnits.INCH + 2 * 130 * 0.001 * (70 / 100),
      frontRimDiameter: 14 * AutoMovieArchetypeUnits.INCH,
      rimDiameter: 13 * AutoMovieArchetypeUnits.INCH,
      frontTyreWidth: 0.11,
      tyreWidth: 0.13,
      rake: 26.5,
      trail: 0.08,
      groundClearance: 0.135,
      mass: 134,
    },
  },
};
