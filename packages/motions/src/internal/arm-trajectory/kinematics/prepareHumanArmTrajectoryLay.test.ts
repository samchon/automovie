import { nclose } from "@automovie/config";
import type { AutoMovieHumanSide, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { syntheticArmPath } from "../../test/motions/armPlanner/syntheticArmPath";
import { prepareHumanArmTrajectoryContext } from "../prepareHumanArmTrajectoryContext";
import type { IHumanArmTrajectoryLayScope } from "./IHumanArmTrajectoryLayScope";
import type { IHumanArmTrajectoryLayTransport } from "./IHumanArmTrajectoryLayTransport";
import { prepareHumanArmTrajectoryLay } from "./prepareHumanArmTrajectoryLay";

interface IFixture {
  scope: IHumanArmTrajectoryLayScope;
  reads: () => number;
}

/** A wrist translation read places one hand in the forward chain. */
function transport(side: AutoMovieHumanSide, times: number[]): IFixture {
  const fixture: ReturnType<typeof syntheticArmPath> = syntheticArmPath(times, side);
  const read: IHumanArmTrajectoryLayScope["read"] = fixture.problem;
  const context: IHumanArmTrajectoryLayScope["context"] =
    prepareHumanArmTrajectoryContext(read.body, [side])(read);
  const original: typeof context.setups[number] = context.setups[0]!;
  const hand: typeof original.rest.hand = original.rest.hand;
  let reads: number = 0;
  const rest: typeof read.arms[number]["rest"] = read.arms[0]!.rest;
  const end: number[] = fixture.coordinates({ ...rest, lower: [100, 0, -25] });
  const scope: IHumanArmTrajectoryLayScope = {
    read,
    times,
    x: [times.map((_, i) => i === 0 ? fixture.coordinates(rest) : end)],
    context: {
      ...context,
      setups: [{
        ...original,
        rest: {
          ...original.rest,
          hand: {
            ...hand,
            get translation(): IAutoMovieVector3 {
              ++reads;
              return hand.translation;
            },
          },
        },
      }],
    },
  };
  return { scope, reads: (): number => reads };
}

test.each(["left", "right"] as const)("measures only the %s paths with a consumer", (side) => {
  const { scope, reads } = transport(side, [0, 0.5, 1]);
  const stopped: IHumanArmTrajectoryLayTransport = prepareHumanArmTrajectoryLay(scope, 0, 0, true)();
  assert.equal(stopped.poses, undefined);
  assert.equal(stopped.pace, 0);
  const inherited: IHumanArmTrajectoryLayTransport = prepareHumanArmTrajectoryLay(scope, 0, 1, false)();
  assert.equal(inherited.poses, undefined);
  assert.equal(inherited.ratios[1], 1);
  assert.equal(reads(), 0);
  const timed: IHumanArmTrajectoryLayTransport = prepareHumanArmTrajectoryLay(scope, 0, 1, true)();
  assert.ok(timed.pace > 0);
  assert.equal(reads(), 49);

  const gap: ReturnType<typeof prepareHumanArmTrajectoryLay> =
    prepareHumanArmTrajectoryLay(scope, 0, 2, false);
  const bridge: IHumanArmTrajectoryLayTransport = gap();
  assert.ok(bridge.effector);
  assert.ok(nclose(bridge.ratios[1]!, 0.5, 1e-12));
  const bridgeReads: number = reads() - 49;
  const before: number = reads();
  const retry: IHumanArmTrajectoryLayTransport = gap([]);
  assert.equal(reads() - before, 49);
  assert.ok(nclose(retry.poses![0]![0]![3]!, 92.5, 1e-9));

  const start: number = reads();
  const own: ReturnType<typeof prepareHumanArmTrajectoryLay> =
    prepareHumanArmTrajectoryLay(scope, 0, 2, true);
  const initial: IHumanArmTrajectoryLayTransport = own();
  assert.ok(initial.effector);
  assert.ok(nclose(initial.pace, timed.pace / 2, 1e-12));
  // Identical bridges differ only by the original 49-placement arc.
  assert.equal(reads() - start, bridgeReads + 49);
  const measured: number = reads();
  const fallback: IHumanArmTrajectoryLayTransport = own([]);
  assert.ok(nclose(fallback.poses![0]![0]![3]!, 92.5, 1e-9));
  assert.equal(reads(), measured);
  const bent: IHumanArmTrajectoryLayTransport =
    own([{ ratio: 0.5, depth: 1, delta: [[0, 0, 0, 0, 0, 0, 10, 0, 0]] }]);
  assert.equal(reads(), measured + 49);
  assert.ok(nclose(bent.pace, initial.pace, 1e-12));
  assert.ok(bent.poses![0]![0]![6]! > fallback.poses![0]![0]![6]!);
  const reverted: IHumanArmTrajectoryLayTransport = own([]);
  assert.ok(nclose(reverted.poses![0]![0]![6]!, fallback.poses![0]![0]![6]!, 1e-12));
  assert.equal(reads(), measured + 49);
});
