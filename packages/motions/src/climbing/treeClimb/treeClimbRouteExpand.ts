import { AutoMovieEngineGravity } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanLieDown,
  IAutoMovieMotionHumanSupport,
} from "@automovie/interface";

import { limbOf } from "../../compose/locomotion/supportContact";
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
  // The holds in `current` by the limb that bears each, kept in step with it.
  const held: (treeClimbRoute.IHold | undefined)[] = [];
  for (const stance of stances) {
    if (out.length === 0) {
      out.push(emit(stance.holds, stance.event, stance.prefer));
      staged.push(...stance.holds);
      current = [...stance.holds];
      for (const hold of stance.holds) held[limbOf(hold.part)] = hold;
      continue;
    }
    // The stance's holds by limb, and the limbs in the order they first
    // appear in the holds so far and then in the stance's.
    const wanted: (treeClimbRoute.IHold | undefined)[] = [];
    for (const hold of stance.holds) wanted[limbOf(hold.part)] = hold;
    const limbs: number[] = [
      ...current.map((hold: treeClimbRoute.IHold): number =>
        limbOf(hold.part),
      ),
      ...stance.holds
        .map((hold: treeClimbRoute.IHold): number => limbOf(hold.part))
        .filter((limb: number): boolean => held[limb] === undefined),
    ];
    // New holds first, then moves, the feet before the hands as a climber
    // steps before reaching on, then the holds let go.
    function rank(limb: number): number {
      return held[limb] === undefined
        ? 0
        : wanted[limb] === undefined
          ? 3
          : held[limb]!.part === "leftFoot" || held[limb]!.part === "rightFoot"
            ? 1
            : 2;
    }
    const changes: number[] = limbs
      .filter(
        (limb: number): boolean => held[limb]?.key !== wanted[limb]?.key,
      )
      .sort((a: number, b: number): number => rank(a) - rank(b));
    // The changes of one rank go together: the new holds, then the feet,
    // then the hands, then the holds let go, each group one stance, so a
    // step costs at most four keys whatever the number of limbs it moves.
    const ranks: number[] = [0, 1, 2, 3].filter(
      (r: number): boolean => changes.some((l: number): boolean => rank(l) === r),
    );
    for (const [i, r] of ranks.entries()) {
      for (const limb of changes.filter(
        (l: number): boolean => rank(l) === r,
      )) {
        const next: treeClimbRoute.IHold | undefined = wanted[limb];
        current = current.filter(
          (hold: treeClimbRoute.IHold): boolean => limbOf(hold.part) !== limb,
        );
        if (next !== undefined) current.push(next);
        held[limb] = next;
      }
      const last: boolean = i === ranks.length - 1;
      out.push(
        emit(
          current,
          last
            ? stance.event
            : `${stance.event}${treeClimbRouteForms.GROUPS[r]}`,
          last ? stance.prefer : stance.approach,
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
