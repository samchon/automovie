import type { IArchetypeCase } from "../IArchetypeCase";
import { accessoryWearableCases } from "../accessoryWearableCases";
import { dressGloveCases } from "../dressGloveCases";
import { earbudsCases } from "../earbudsCases";
import { faceMaskCases } from "../faceMaskCases";
import { fingerRingCases } from "../fingerRingCases";
import { hairClipCases } from "../hairClipCases";
import { hairTieCases } from "../hairTieCases";
import { handFanCases } from "../handFanCases";
import { hatStyleCases } from "../hatStyleCases";
import { headphonesCases } from "../headphonesCases";
import { jewelrySmallCases } from "../jewelrySmallCases";
import { necktieCases } from "../necktieCases";
import { scarfCases } from "../scarfCases";
import { spectaclesHingeCases } from "../spectaclesHingeCases";
import { stageJacketCases } from "../stageJacketCases";
import { watchStyleCases } from "../watchStyleCases";

/** Garments and what a body wears or carries on it. */
export const wornTopicCases: Readonly<Record<string, IArchetypeCase>> = {
  ...spectaclesHingeCases,
  ...hatStyleCases,
  ...watchStyleCases,
  ...fingerRingCases,
  ...handFanCases,
  ...faceMaskCases,
  ...headphonesCases,
  ...earbudsCases,
  ...hairTieCases,
  ...hairClipCases,
  ...jewelrySmallCases,
  ...necktieCases,
  ...dressGloveCases,
  ...accessoryWearableCases,
  ...stageJacketCases,
  ...scarfCases,
};
