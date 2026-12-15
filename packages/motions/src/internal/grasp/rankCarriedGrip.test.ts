import type {
  IAutoMovieMotionHumanGrasp,
  IAutoMovieMotionHumanHand,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_BEND_STRAIN_UNMADE } from "../bend-strain/HUMAN_BEND_STRAIN_UNMADE";
import { ORIGIN } from "../reference-frames/ORIGIN";
import type { IHumanGraspPlacement } from "./IHumanGraspPlacement";
import { graspPlacement } from "./graspPlacement";
import { rankCarriedGrip } from "./rankCarriedGrip";

type Reach = Pick<IAutoMovieMotionHumanGrasp.IReach, "wrist" | "miss">;

/** The nearest pass has exhausted both ends of an infeasible rigid bar. */
test("skips strain and opposite ranking after both rigid ends fail", (): void => {
  const wrist: IAutoMovieMotionHumanHand.IWrist = {
    point: ORIGIN.position, rotation: ORIGIN.rotation,
  };
  function unexpected(): never {
    throw new Error("an exhausted rigid carry must not start another search");
  }
  for (const miss of [0, 2]) {
    const first: Reach = { wrist, miss };
    const chosen: Reach = rankCarriedGrip(
      first, 1, false, (): boolean => miss > 1,
      unexpected, unexpected, unexpected, unexpected,
    );
    assert.equal(chosen, first);
  }
});

/** The new wrist and incumbent tie on cost and floor, so authored order wins. */
test("keeps the incumbent slot and rereads every custom course on retry", (): void => {
  function wrist(): IAutoMovieMotionHumanHand.IWrist {
    return { point: ORIGIN.position, rotation: ORIGIN.rotation };
  }
  const first: Reach = { wrist: wrist(), miss: 0 };
  const incumbent: IHumanGraspPlacement = graspPlacement(0, 0, wrist());
  const entrant: IHumanGraspPlacement = graspPlacement(100, 0, wrist());
  const loser: IHumanGraspPlacement = graspPlacement(50, 0, wrist());
  const visits: number[][] = [];
  function choose(
    all: readonly IHumanGraspPlacement[],
    custom: boolean,
  ): Reach {
    visits.length = 0;
    // The incumbent misses its carry by 2 mm. The entrant holds at
    // 1 mm with 1 mm of turn preference. Only the custom course can
    // change its answer for an already tried wrist.
    function course(placement: IHumanGraspPlacement): number {
      visits[visits.length - 1]!.push(placement.turn);
      if (placement === incumbent) return 2;
      if (placement === entrant) return 1;
      return custom && visits.length === 2 ? 0.5 : 3;
    }
    function rank(placements: readonly IHumanGraspPlacement[]): Reach {
      visits.push([]);
      let winner: Reach | undefined;
      let cost: number = Infinity;
      for (const placement of placements) {
        const miss: number = course(placement);
        if (miss + placement.preference < cost) {
          winner = { wrist: placement.wrist, miss };
          cost = miss + placement.preference;
        }
      }
      return winner!;
    }
    return rankCarriedGrip(
      first, 1, custom, (): boolean => true,
      (): ((reach: Reach) => number) =>
        (reach: Reach): number => reach === first ? HUMAN_BEND_STRAIN_UNMADE : 0,
      (): readonly IHumanGraspPlacement[] => all,
      (goal: IAutoMovieMotionHumanHand.IWrist): boolean => goal !== entrant.wrist,
      rank,
    );
  }
  assert.equal(choose([loser, entrant, incumbent], false).wrist, entrant.wrist);
  assert.deepEqual(visits, [[50, 0], [100, 0]]);
  assert.equal(choose([loser, incumbent, entrant], false), first);
  assert.deepEqual(visits, [[50, 0], [0, 100]]);
  first.miss = 2;
  assert.equal(choose([loser, incumbent, entrant], true).wrist, loser.wrist);
  assert.deepEqual(visits, [[50, 0], [50, 0, 100]]);
});
