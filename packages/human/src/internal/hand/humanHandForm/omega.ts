import { AutoMovieEngineSolidVector, AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieHumanArmPrior } from "../../../generation/AutoMovieHumanArmPrior";

import type { Vec3 } from "./Vec3";

export function omega(): number {
  const t: Vec3 = AutoMovieEngineVector3.normalizeTuple([
    AutoMovieHumanArmPrior.PRIOR.arm.lower[0]!,
    AutoMovieHumanArmPrior.PRIOR.arm.lower[1]!,
    AutoMovieHumanArmPrior.PRIOR.arm.lower[2]!,
  ]);
  const seed: Vec3 = [1, 0, 0];
  const k: number = AutoMovieEngineSolidVector.dot(seed, t);
  const f: Vec3 = AutoMovieEngineVector3.normalizeTuple([
    seed[0] - k * t[0],
    seed[1] - k * t[1],
    seed[2] - k * t[2],
  ]);
  return (
    Math.atan2(
      AutoMovieEngineSolidVector.dot(f, [
        ...AutoMovieHumanArmPrior.PRIOR.hand.through,
      ]),
      AutoMovieEngineSolidVector.dot(f, [
        ...AutoMovieHumanArmPrior.PRIOR.hand.across,
      ]),
    ) - AutoMovieHumanArmPrior.PRIOR.arm.phase
  );
}
