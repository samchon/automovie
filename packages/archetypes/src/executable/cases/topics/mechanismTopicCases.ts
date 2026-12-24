import type { IArchetypeCase } from "../IArchetypeCase";
import { cableCarCases } from "../cableCarCases";
import { hammockCases } from "../hammockCases";
import { harpCases } from "../harpCases";
import { pogoStickCases } from "../pogoStickCases";
import { robotArmCases } from "../robotArmCases";
import { wallClockCases } from "../wallClockCases";

/** Machines and fixtures that a motion drives by a joint. */
export const mechanismTopicCases: readonly Readonly<Record<string, IArchetypeCase>>[] = [
  cableCarCases,
  hammockCases,
  harpCases,
  pogoStickCases,
  robotArmCases,
  wallClockCases,
];
