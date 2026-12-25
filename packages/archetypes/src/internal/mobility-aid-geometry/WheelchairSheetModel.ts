import type { IWheelchairSheetRow } from "./IWheelchairSheetRow";

/**
 * The names of the models that rows of the sheet give: the series, the seat's
 * width in millimetres and the caster's size in inches.
 *
 * @typeParam Row The rows, each by its own figures.
 */
export type WheelchairSheetModel<Row extends IWheelchairSheetRow> =
  Row extends IWheelchairSheetRow
    ? `${Row["series"]}-${Row["widths"][number][0]}-${Row["caster"]}`
    : never;
