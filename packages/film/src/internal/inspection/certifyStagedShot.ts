import type {
  IAutoMovieCompilerVerdict,
  IAutoMoviePerformanceReader,
} from "@automovie/interface";

import type { IShotReader } from "../reader/IShotReader";
import { certifyStagedCamera } from "./certifyStagedCamera";

/**
 * Judge the clearance of a shot of a staged scene over a whole interval.
 *
 * @param evidence Receives the verdict of every obstacle and every link.
 */
export function certifyStagedShot(
  { binding, obstacles, staged, pose, rests, course }: IShotReader.IShot & IShotReader.IStaged,
  start: number,
  end: number,
  terminal: boolean,
  evidence: IAutoMoviePerformanceReader.IEvidence[],
): IAutoMovieCompilerVerdict {
  const { shot } = binding;
  const { motion, tolerance, features, links } = staged;
  function undecided(reason: string): IAutoMovieCompilerVerdict {
    return { type: "undecided", representation: "proxy", reason };
  }
  if (shot.clearance.type === "push")
    return undecided("A pushed camera holds its place between two samples. Judge it on a grid.");
  if (!links)
    return undecided("The shot was prepared without the solids of its scene.");
  if (!rests && !course)
    return undecided("No bound of the way of this camera is known.");
  let verdict: IAutoMovieCompilerVerdict = {
    type: "proof",
    representation: "proxy",
  };
  for (const found of certifyStagedCamera({
    motion,
    links,
    tolerance,
    obstacles,
    interval: { start, end },
    terminal,
    features,
    course,
    sample: (second, side) => staged.read(second, side),
    camera: pose,
  })) {
    const { id, domain, verdict: result } = found;
    evidence.push({
      shapes: [shot.id, id],
      domain: domain.start === domain.end
        ? { filmSecond: domain.start }
        : domain,
      verdict: result,
    });
    if (
      result.type === "violation" ||
      (result.type === "undecided" &&
      verdict.type === "proof")
    )
      verdict = result;
  }
  return verdict;
}
