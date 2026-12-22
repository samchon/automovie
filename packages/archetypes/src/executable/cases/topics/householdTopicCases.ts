import type { IArchetypeCase } from "../IArchetypeCase";
import { bagLuggageCases } from "../bagLuggageCases";
import { barHospitalityCases } from "../barHospitalityCases";
import { beverageSingleUseCases } from "../beverageSingleUseCases";
import { boxFlapsCases } from "../boxFlapsCases";
import { compactMirrorCases } from "../compactMirrorCases";
import { deskToolsCases } from "../deskToolsCases";
import { fryingPanCases } from "../fryingPanCases";
import { hairCareCases } from "../hairCareCases";
import { handkerchiefCases } from "../handkerchiefCases";
import { ironingSetCases } from "../ironingSetCases";
import { kitchenUtensilCases } from "../kitchenUtensilCases";
import { makeupItemCases } from "../makeupItemCases";
import { petBowlCases } from "../petBowlCases";
import { tissueBoxCases } from "../tissueBoxCases";
import { vacuumCleanerCases } from "../vacuumCleanerCases";
import { wateringCanCases } from "../wateringCanCases";

/** Kitchen, table and cleaning goods. */
export const householdTopicCases: Readonly<Record<string, IArchetypeCase>> = {
  ...bagLuggageCases,
  ...barHospitalityCases,
  ...beverageSingleUseCases,
  ...boxFlapsCases,
  ...compactMirrorCases,
  ...deskToolsCases,
  ...fryingPanCases,
  ...hairCareCases,
  ...handkerchiefCases,
  ...ironingSetCases,
  ...kitchenUtensilCases,
  ...makeupItemCases,
  ...petBowlCases,
  ...tissueBoxCases,
  ...vacuumCleanerCases,
  ...wateringCanCases,
};
