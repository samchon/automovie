import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieArticulatedRig,
  IAutoMovieMotionLegged,
  IAutoMovieMotionLeggedFailure,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { ORIGIN } from "../../reference-frames/ORIGIN";
import { refuseLeggedPosture } from "../refuseLeggedPosture";
import type { Shake } from "./Shake";

/** Prepare bounded axial roll windows on branches outside the supports. */
export function prepareShakes<Link extends string>(
  windows: readonly IAutoMovieMotionLegged.IPoseShake<Link>[],
  bones: Partial<Record<Link, IAutoMovieArticulatedRig.IBone<Link>>>,
  supports: readonly Link[],
  start: number,
  end: number,
): Shake<Link>[] | IAutoMovieMotionLeggedFailure {
  const readers: Shake<Link>[] = [];
  const twist: (angle: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
  for (const [i, window] of windows.entries()) {
    if (
      window.start < start ||
      window.end > end ||
      window.end <= window.start ||
      window.rate <= 0
    )
      return refuseLeggedPosture(`shakes[${i}]`, window, "Give a positive rate and a nonempty shake window inside the pose.");
    const links: readonly Link[] = [...window.links];
    for (const [j, link] of links.entries()) {
      const joint = bones[link]?.joint;
      if (
        joint?.type !== "spherical" ||
        joint.limit.type !== "free" ||
        (joint.locked?.length ?? 0) > 0 ||
        supports.includes(link) ||
        links.indexOf(link) !== j
      ) return refuseLeggedPosture(
        `shakes[${i}].links[${j}]`, link, "Use distinct freely turning links outside the support chains.",
      );
    }
    // Dickerson, Mills and Hu (2012), figure 1b, measures the axial shake as
    // a periodic angular displacement. The raised-cosine window seals both
    // edges at zero displacement and zero rate.
    const from: number = window.start;
    const to: number = window.end;
    const scale: number = Math.PI / (to - from);
    const frequency: number = 2 * Math.PI * window.rate;
    const amplitude: number = window.amplitude;
    const lag: number = Math.PI / Math.max(1, links.length);
    readers.push((t, poses): void => {
      if (t <= from || t >= to) return;
      const elapsed: number = t - from;
      const weight: number = Math.sin(scale * elapsed) ** 2 * amplitude;
      const phase: number = frequency * elapsed;
      for (const [j, link] of links.entries())
        poses[link] = AutoMovieEngineQuaternion.multiply(
          poses[link] ?? ORIGIN.rotation,
          twist(weight * Math.sin(phase - j * lag)),
        );
    });
  }
  return readers;
}
