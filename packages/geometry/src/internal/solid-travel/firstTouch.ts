import type { IAutoMovieCompilerEnvironment } from "@automovie/interface";

import { EnvironmentFault } from "../environment-runtime/EnvironmentFault";
import type { ISurfaceGap } from "../surface-gap/ISurfaceGap";
import type { ISurfaceGapWorkspace } from "../surface-gap/ISurfaceGapWorkspace";
import { createSurfaceGap } from "../surface-gap/createSurfaceGap";
import { createSurfaceGapWorkspace } from "../surface-gap/createSurfaceGapWorkspace";
import { readSurfaceGap } from "../surface-gap/readSurfaceGap";
import { distance } from "../vectors/vector3";
import type { ITraveller } from "./ITraveller";
import { prepareTraveller } from "./prepareTraveller";

/**
 * Find the first solid that a body touches while both move and turn on any way.
 *
 * Nothing can touch before the gap has been closed by the fastest that both bodies move: the speed of their
 * origins against each other, and each turn at the farthest place of the solid. So the time goes on by
 * the gap over that speed, and never past a touch. A step is at least the margin over the speed, so
 * the way ends.
 *
 * @reference [FCL](https://github.com/flexible-collision-library/fcl): conservative advancement, the method alone
 *
 * @param tell Hears of each statement that cannot be followed. The rest is measured.
 * @param broken Bodies that hold a number that is none. They are left out, told elsewhere.
 */
export function firstTouch(
  { body, others, margin }: IAutoMovieCompilerEnvironment.ITravel,
  tell: (fault: EnvironmentFault) => void, broken: ReadonlySet<number> = new Set(),
): IAutoMovieCompilerEnvironment.ITouch | null {
  if (margin !== undefined && margin <= 0)
    tell(new EnvironmentFault(["margin"], `Two solids cannot be told to touch at no distance, so ${MARGIN} m is taken.`,
      undefined, undefined, margin));
  const near: number = margin !== undefined && margin > 0 ? margin : MARGIN;
  const mover: ITraveller | null = prepareTraveller(body, ["body"], tell);
  const met: readonly ITraveller[] = others.flatMap((other, i) =>
    broken.has(i) ? [] : (prepareTraveller(other, ["others", i], tell) ?? []),
  );
  if (!mover) return null;
  const work: ISurfaceGapWorkspace = createSurfaceGapWorkspace(
    [mover, ...met].flatMap(({ solids }) => solids.map((solid) => solid.body)),
  );
  const gap: ISurfaceGap = createSurfaceGap();
  let best = null as IAutoMovieCompilerEnvironment.ITouch | null;
  let end: number = mover.end;
  for (const other of met) end = Math.max(end, other.end);
  for (const other of met)
    for (const own of mover.solids)
      for (const solid of other.solids) advance(own, other, solid);
  return best;

  function advance(
    own: ITraveller.ISolid,
    other: ITraveller,
    solid: ITraveller.ISolid,
  ): void {
    let time: number = mover!.start;
    // Of two that are touched at one moment the first declared one stays.
    while (time <= end && !(best && time >= best.time)) {
      const a: ITraveller.IPace = mover!.pace(time);
      const b: ITraveller.IPace = other.pace(time);
      const until: number = Math.min(a.until, b.until, end);
      const speed: number = distance(a.velocity, b.velocity) +
        a.turn * own.reach +
        b.turn * solid.reach;
      const spread: number = own.body.spread + solid.body.spread;
      let next: number = until;
      if (
        readSurfaceGap(
          own.body,
          mover!.place(time),
          solid.body,
          other.place(time),
          speed * (until - time) + near + spread,
          work,
          gap,
        )
      ) {
        const least: number = gap.distance - spread;
        if (least < near) {
          best =
            { id: other.id, own: own.id, solid: solid.id, time, gap: gap.distance, at: { ...gap.pointB }, normal: { ...gap.normal } };
          end = time;
          return;
        }
        if (speed > 0) next = Math.min(until, time + least / speed);
      }
      if (time === end) return;
      if (!(next > time)) {
        tell(
          new EnvironmentFault(
            ["body", "stops"],
            `${body.id} and ${other.id} move too fast at ${time} s for a second to be followed.`,
            undefined,
            undefined,
            speed,
          ),
        );
        return;
      }
      time = next;
    }
  }
}

/** Metres of a planned contact at rest, by which two solids count as touching where nobody states it. */
const MARGIN: number = 0.001;
