import type { IHumanSkinContactExecutor } from "../page/IHumanSkinContactExecutor";

/** Sample function supplied by the live executor to a synthetic bake. */
export type ISyntheticSampleWave = Parameters<
  Parameters<IHumanSkinContactExecutor["withBakeContext"]>[1]
>[0];
