import type { IAutoMovieModelBand } from "@automovie/interface";

/**
 * The pin that a bar rests on: pin 28 is the last 25 mm step from the lowest rest to
 * the highest, 1.00 m to 1.70 m.
 */
export const RACK_BANDS: Readonly<Record<"pin", IAutoMovieModelBand>> = {
  pin: {
    unit: "",
    minimum: 0,
    maximum: 28,
    whole: true,
    source:
      "IPF Technical Rules Book January 2026, p. 10, Squat Racks 2. From 1.00 m through at least 1.70 m at 25 mm intervals. https://www.powerlifting.sport/fileadmin/ipf/data/rules/technical-rules/english/IPF_Technical_Rules_Book_2026_1_January_2026.pdf#page=10",
  },
};
