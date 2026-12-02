import { AutoMovieEngineGravity } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanLieDown,
  IAutoMovieMotionHumanSupport,
} from "@automovie/interface";

import { treeClimbRoute } from "./treeClimbRoute";
import { treeClimbRouteForms } from "./treeClimbRouteForms";
import { treeLimbs } from "./treeLimbs";

/*
 * Expand stances so the holds change a group at a time (taken, feet, hands, let
 * go), and check every one against the branches' loads.
 * Parameter body: The body, for its mass.
 * Parameter tree: The tree.
 * Parameter stances: The stances in order.
 * Returns: The support stances, with every staged point by name.
 * If a stance loads a branch past its limit, naming the
 * branch and the load.
 */
export function treeClimbRouteExpand(
  body: ITreeClimbRouteExpandBody,
  tree: treeLimbs.ITree,
  stances: readonly treeClimbRoute.IStance[],
): treeClimbRoute.IRoute {
  const weight: number = body.massModel.mass * AutoMovieEngineGravity.STANDARD;
  function emit(
    holds: readonly treeClimbRoute.IHold[],
    event: string,
    prefer?: IAutoMovieMotionHumanLieDown.IPose,
  ): IAutoMovieMotionHumanSupport.IStance {
    const share: number = weight / Math.max(1, holds.length);
    for (const hold of holds) {
      if (hold.branch === undefined) continue;
      const branch: treeLimbs.IBranch = tree.branches[hold.branch.index]!;
      const bound: number = treeLimbs.limit(branch, hold.branch.out);
      if (share > bound)
        throw treeLimbs.refusal(
          "branch",
          hold.branch.index,
          `branch ${hold.branch.index} bears ${bound.toFixed(0)} N ${hold.branch.out.toFixed(2)} m out, but the ${hold.part} loads it with ${share.toFixed(0)} N`,
        );
    }
    return {
      contacts: holds.map(
        (
          hold: treeClimbRoute.IHold,
        ): IAutoMovieMotionHumanSupport.IContact => ({
          part: hold.part,
          kind: hold.kind,
          target: { kind: "prop", subject: tree.subject, point: hold.key },
        }),
      ),
      duration: treeClimbRouteForms.BEAT,
      event,
      ...(prefer === undefined ? {} : { prefer }),
    };
  }
  const staged: treeClimbRoute.IHold[] = [];
  const out: IAutoMovieMotionHumanSupport.IStance[] = [];
  let current: treeClimbRoute.IHold[] = [];
  for (const stance of stances) {
    if (out.length === 0) {
      out.push(emit(stance.holds, stance.event, stance.prefer));
      staged.push(...stance.holds);
      current = [...stance.holds];
      continue;
    }
    const parts: string[] = [
      ...[...current, ...stance.holds]
        .map((hold: treeClimbRoute.IHold): string => hold.part)
        .filter(
          (value: string, at: number, list: readonly string[]): boolean =>
            list.indexOf(value) === at,
        ),
    ];
    function of(
      holds: readonly treeClimbRoute.IHold[],
      part: string,
    ): treeClimbRoute.IHold | undefined {
      return holds.find(
        (hold: treeClimbRoute.IHold): boolean => hold.part === part,
      );
    }
    // New holds first, then moves, the feet before the hands as a climber
    // steps before reaching on, then the holds let go.
    function rank(part: string): number {
      return of(current, part) === undefined
        ? 0
        : of(stance.holds, part) === undefined
          ? 3
          : part.endsWith("Foot")
            ? 1
            : 2;
    }
    const changes: string[] = parts
      .filter(
        (part: string): boolean =>
          of(current, part)?.key !== of(stance.holds, part)?.key,
      )
      .sort((a: string, b: string): number => rank(a) - rank(b));
    // The changes of one rank go together: the new holds, then the feet,
    // then the hands, then the holds let go, each group one stance, so a
    // step costs at most four keys whatever the number of limbs it moves.
    const ranks: number[] = [
      ...changes
        .map(rank)
        .filter(
          (value: number, at: number, list: readonly number[]): boolean =>
            list.indexOf(value) === at,
        ),
    ];
    for (const [i, r] of ranks.entries()) {
      for (const part of changes.filter(
        (p: string): boolean => rank(p) === r,
      )) {
        const next: treeClimbRoute.IHold | undefined = of(stance.holds, part);
        current = current.filter(
          (hold: treeClimbRoute.IHold): boolean => hold.part !== part,
        );
        if (next !== undefined) current.push(next);
      }
      const last: boolean = i === ranks.length - 1;
      out.push(
        emit(
          current,
          last
            ? stance.event
            : `${stance.event}${treeClimbRouteForms.GROUPS[r]}`,
          last ? stance.prefer : undefined,
        ),
      );
      staged.push(...current);
    }
  }
  return { stances: out, staged };
}

interface ITreeClimbRouteExpandBody {
  massModel: Pick<IAutoMovieMotionHumanBody["massModel"], "mass">;
}
