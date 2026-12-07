import type {
  IAutoMovieMotionChain,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { IGoal } from "./IGoal";
import type { ILink } from "./ILink";
import type { IReacher } from "./IReacher";
import type { ISolve } from "./ISolve";
import { NONE } from "./NONE";
import { fromTo } from "./fromTo";
import { poleSide } from "./poleSide";
import { prepareWithinCone } from "./prepareWithinCone";
import { restBends } from "./restBends";

/**
 * Prepare forward and backward reaching (Aristidou and Lasenby 2011). The
 * backward pass lays each segment, tip to root, at its length from the one
 * after it, starting from the target, its direction held within the next link's
 * swing reach and rest bend of the segment after it, as Godot's cone limitation
 * bounds it; the forward pass turns each link, root to tip, so its segment
 * points at the laid joint, and holds it within its exact limit, so the next
 * link starts where the limited link really puts it. With a pole, the first
 * backward pass starts each interior joint a segment's length toward the
 * pole's side of the line from the root joint to the target, so a chain lying
 * straight along that line bends toward it; without one, such a chain has no
 * bend plane and stays, with its residual.
 */
export function prepareFabrik(
  reacher: IReacher,
  solver: IAutoMovieMotionChain.ISolver,
): ISolve {
  const { links, segments, total, tipPoint }: IReacher = reacher;
  const length: number[] = segments.map((segment): number => segment.length);
  const { iterations, tolerance }: IAutoMovieMotionChain.ISolver = solver;
  const n: number = links.length;
  const within: ((
    direction: IAutoMovieVector3,
    axis: IAutoMovieVector3,
  ) => IAutoMovieVector3)[] = restBends(reacher).map(
    (bend: number, i: number) =>
      prepareWithinCone(i + 1 < n ? bend + links[i + 1]!.reach : 180),
  );
  return (
    goal: IGoal,
    begun: readonly IAutoMovieQuaternion[],
  ): IAutoMovieMotionChain.IReachResult => {
    const rotations: IAutoMovieQuaternion[] = [...begun];
    const posed: IAutoMovieVector3[] = reacher.joints(
      reacher.frames(goal, rotations),
    );
    let residual: number = AutoMovieEngineVector3.distance(
      posed[n]!,
      goal.target,
    );
    if (AutoMovieEngineVector3.distance(posed[0]!, goal.target) > total + NONE)
      return { rotations, residual };
    const lean: IAutoMovieVector3 | null = poleSide(goal, posed[0]!);
    for (
      let pass: number = 0;
      pass < iterations && residual > tolerance;
      ++pass
    ) {
      const laid: IAutoMovieVector3[] = posed.map(
        (p: IAutoMovieVector3, i: number): IAutoMovieVector3 =>
          pass === 0 && lean !== null && i > 0 && i < n
            ? AutoMovieEngineVector3.add(
                p,
                AutoMovieEngineVector3.scale(lean, length[i]!),
              )
            : p,
      );
      laid[n] = goal.target;
      for (let i: number = n - 1; i >= 0; --i) {
        if (length[i]! <= NONE) {
          laid[i] = laid[i + 1]!;
          continue;
        }
        const back: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          laid[i]!,
          laid[i + 1]!,
        );
        const away: IAutoMovieVector3 =
          AutoMovieEngineVector3.length(back) > NONE
            ? back
            : AutoMovieEngineVector3.subtract(posed[i]!, posed[i + 1]!);
        if (AutoMovieEngineVector3.length(away) <= NONE) {
          laid[i] = laid[i + 1]!;
          continue;
        }
        // The segment's direction, root to tip, within the next link's bound
        // about the segment after it.
        let along: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
          AutoMovieEngineVector3.scale(away, -1),
        );
        if (i + 1 < n) {
          const after: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
            laid[i + 2]!,
            laid[i + 1]!,
          );
          if (AutoMovieEngineVector3.length(after) > NONE)
            along = within[i]!(along, AutoMovieEngineVector3.normalize(after));
        }
        laid[i] = AutoMovieEngineVector3.subtract(
          laid[i + 1]!,
          AutoMovieEngineVector3.scale(along, length[i]!),
        );
      }
      let frame: IAutoMovieRigidTransform = goal.parent;
      for (let i: number = 0; i < n; ++i) {
        const link: ILink = links[i]!;
        if (length[i]! > NONE) {
          const placed: IAutoMovieRigidTransform = link.child(
            frame,
            rotations[i]!,
          );
          const to: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
            laid[i + 1]!,
            placed.position,
          );
          if (AutoMovieEngineVector3.length(to) > NONE)
            rotations[i] = link.spun(
              frame,
              rotations[i]!,
              fromTo(segments[i]!.offset(placed.rotation), to),
            );
        }
        frame = link.child(frame, rotations[i]!);
        posed[i] = frame.position;
      }
      // The settled origins also seed the next backward pass.
      // The forward pass ends on the tip's frame: the residual is read from it
      // rather than from a second walk of the chain.
      posed[n] = tipPoint(frame);
      residual = AutoMovieEngineVector3.distance(posed[n]!, goal.target);
    }
    return { rotations, residual };
  };
}
