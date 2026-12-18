import { AutoMovieMotionHumanPerformance } from "../../../primitives/human/perform/AutoMovieMotionHumanPerformance";
import { FamilyCaseKit } from "../FamilyCaseKit";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

/**
 * Play a case's staging through the compiler, without judging it: to compare
 * what two stagings compile to, such as the same case under two seeds.
 *
 * @param feature The case.
 * @param people Its performers' bodies, as `FamilyCaseKit.body` builds them;
 *   built here when absent.
 * @returns The compiler's result.
 */
export function playMotionFeatureCase(
  feature: IMotionFeatureCase,
  people: readonly FamilyCaseKit.IBody[] = feature.performers.map(
    ({ body }): FamilyCaseKit.IBody => FamilyCaseKit.body(body),
  ),
): ReturnType<typeof AutoMovieMotionHumanPerformance.prepare> {
  const { name, seed, performers, promises: _promises, ...staging } = feature;
  return AutoMovieMotionHumanPerformance.prepare({
    ...staging,
    seed: seed ?? name,
    performers: performers.map((person, i) => ({
      at: { x: 0, y: 0, z: 0 },
      yaw: 0,
      proficiency: { type: "level", level: "trained" },
      ...person,
      body: people[i]!.body,
    })),
  });
}
