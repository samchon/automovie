/**
 * Print the rows of `HUMAN_LIP_GROUPS` as `fitHumanLipGroups` solves them.
 *
 * Run
 * `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/source.ts src/internal/test/appearance/tellHumanLipGroups.ts`
 * from packages/human.
 */
import type { IHumanPigmentFit } from "../../skin-appearance/IHumanPigmentFit";
import { fitHumanLipGroups } from "../../skin-appearance/fitHumanLipGroups";

const tell = ({ melanin, haemoglobin, residual }: IHumanPigmentFit): string =>
  `{ melanin: ${melanin}, haemoglobin: ${haemoglobin}, residual: ${residual} }`;
for (const { lip, skin } of fitHumanLipGroups()) console.log(`  {\n    lip: ${tell(lip)},\n    skin: ${tell(skin)},\n  },`);
