import type { IArchetypeCase } from "../IArchetypeCase";
import { crabCases } from "../crabCases";
import { frogCases } from "../frogCases";
import { jellyfishCases } from "../jellyfishCases";
import { myriapodCases } from "../myriapodCases";
import { nematodeCases } from "../nematodeCases";
import { spiderCases } from "../spiderCases";
import { squidCases } from "../squidCases";

/** Small animals a motion walks, hops or swims. */
export const creatureTopicCases: readonly Readonly<Record<string, IArchetypeCase>>[] = [
  crabCases,
  frogCases,
  jellyfishCases,
  myriapodCases,
  nematodeCases,
  spiderCases,
  squidCases,
];
