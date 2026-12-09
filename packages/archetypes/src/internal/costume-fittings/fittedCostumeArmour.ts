import type { IAutoMovieBodyMeasure } from "@automovie/interface";

import type { IAutoMovieArchetypeRecord } from "../../core/IAutoMovieArchetypeRecord";
import type { AutoMovieArchetypeArmour } from "../../weapons/AutoMovieArchetypeArmour";
import { ARMOUR_MEASURE_FIELDS } from "./ARMOUR_MEASURE_FIELDS";
import type { AssembleCostumeArmourModel } from "./AssembleCostumeArmourModel";
import { refuseCostumeArmour } from "./refuseCostumeArmour";

/**
 * The piece's record, once its shell is known to fit the wearer: fitted to the
 * wearer's own value of every measurement its kind reads.
 *
 * @param kind The piece's kind.
 * @param model The piece.
 * @param measure The wearer's measure.
 * @returns The piece's record.
 * @throws {AutoMovieArchetypeRefusal} For a piece without an armour record, a
 *   catalogue-sized piece, or one fitted to another body.
 */
export function fittedCostumeArmour(
  kind: AutoMovieArchetypeArmour.Kind,
  model: AssembleCostumeArmourModel,
  measure: IAutoMovieBodyMeasure,
): AutoMovieArchetypeArmour.IRecord {
  const record: IAutoMovieArchetypeRecord | undefined = model.record;
  if (record?.kind !== "armour" || record.fitted === null)
    throw refuseCostumeArmour(
      "measure",
      model.id,
      "create the piece with the wearer's measure (`measure: body.measure`)",
    );
  for (const field of ARMOUR_MEASURE_FIELDS[kind])
    if (record.fitted[field] !== measure[field])
      throw refuseCostumeArmour(
        `measure.${field}`,
        record.fitted[field],
        `create the piece with the wearer's ${field} (\`measure: body.measure\`)`,
      );
  return record;
}
