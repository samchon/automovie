import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPose,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";
import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import type { IFrameScene } from "../frame-reading/IFrameScene";
import { massGroup } from "../frame-reading/massGroup";
import { sweepTree } from "../tree-sweep/sweepTree";
import type { IMeasuringScene } from "./IMeasuringScene";

/**
 * Sweep each body of a pose once, for all links that some frames and pairs of solids read.
 *
 * Frames that are read from another moment or from the bases alone are left out. A body whose
 * common mass is not known is swept without it, so that its frames still have their places.
 * Whoever reads the mass tells what is missing.
 *
 * @param velocities Whether links get the velocities of a pose that has rates.
 */
export function sweepBodies(
  { bodies, relations }: Pick<IFrameScene, "bodies" | "relations">,
  pose: IAutoMovieResolvedPose,
  frames: readonly IAutoMovieResolvedFrame[],
  solids: AutoMovieKinematicsStatementMeasuring.ISolids | null,
  velocities: boolean,
): ISweptBodies {
  const read: Map<number, Set<number>> = new Map();
  const masses: Set<number> = new Set();
  const add = (body: number, link: number): void => {
    read.set(body, (read.get(body) ?? new Set()).add(link));
  };
  const visit = (frame: IAutoMovieResolvedFrame): void => {
    if (frame.type === "fixed" && frame.body >= 0) add(frame.body, frame.link);
    if (
      frame.type !== "derived" ||
      frame.rule.type === "held" ||
      frame.rule.type === "delayed" ||
      frame.rule.type === "base"
    )
      return;
    if (frame.rule.type === "mass")
      for (
      const body of
      massGroup(relations, frame.bodies)
    )
      masses.add(body);
    frame.of.forEach(visit);
  };
  frames.forEach(visit);
  if (solids !== null)
    solids.first.forEach((first: number, body: number): void => {
      if (first < 0) return;
      const count: number = bodies[body]!.rig.links.length;
      for (const { pair } of solids.pairs)
        for (const link of [pair.a, pair.b])
          if (
          link >= first && link < first + count
        )
          add(body, link - first);
    });

  const links: (AutoMovieKinematicsTreeSweep.ISweep | null)[] = bodies.map(
    (): null => null,
  );
  const moves: Map<number, ReadonlyMap<number, Float64Array>> = new Map();
  for (const one of pose.bodies) {
    const own: ReadonlySet<number> = read.get(one.body) ?? new Set();
    if (own.size === 0 && !masses.has(one.body)) continue;
    const asked: Int32Array = Int32Array.from(own).sort(
      (a: number, b: number): number => a - b,
    );
    const sweep = (
      mass: boolean,
    ): IAutoMovieStagingResult<AutoMovieKinematicsTreeSweep.ISweep> => sweepTree(
      {
        rig: bodies[one.body]!.rig,
        pose: one,
        want: {
          links: asked,
          derivatives: asked,
          mass,
          velocities: velocities && one.velocity !== null && one.rates !== null,
        },
      },
    );
    const swept: AutoMovieKinematicsTreeSweep.ISweep | null = (masses.has(one.body) ? sweep(true).value : null) ??
      sweep(false).value;
    if (swept === null) continue;
    links[one.body] = swept;
    moves.set(
      one.body,
      new Map(
        Array.from(
          asked,
          (link: number, index: number): readonly [number, Float64Array] => [
            link,
            swept.derivatives![index]!,
          ],
        ),
      ),
    );
  }
  return { links, moves };
}

/** What the bodies of one pose give to the frames that are read there. */
interface ISweptBodies {
  readonly links: readonly (AutoMovieKinematicsTreeSweep.ISweep | null)[];
  readonly moves: IMeasuringScene["moves"];
}
