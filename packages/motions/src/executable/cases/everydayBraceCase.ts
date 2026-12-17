import type {
  IAutoMovieMotionHumanPerformance,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanBalanceAlong } from "../../internal/balance-reading/prepareHumanBalanceAlong";
import { prepareHumanBalanceSupport } from "../../internal/balance-reading/prepareHumanBalanceSupport";
import { AutoMovieMotionHumanChain } from "../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanEveryday } from "../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { everydayCaseKit } from "./internal/everydayCaseKit";
import { everydayVerdicts } from "./internal/everydayVerdicts";

/*
 * Brace for a push from straight ahead and compare the support margins at entry
 * and at the set event. The push runs back through the performer, along -Z.
 */
export function everydayBraceCase(
  c: everydayCaseKit.IContext,
): IMotionCaptureCase {
  const { body, man, suffix }: everydayCaseKit.IContext = c;
  const performance: IAutoMovieMotionHumanPerformance.IView =
    everydayCaseKit.one(
      c,
      AutoMovieMotionHumanChain.subject("a").play({
        name: "brace",
        template: AutoMovieMotionHumanEveryday.brace,
        params: {
          target: { kind: "point", at: { x: 0, y: 1.2, z: 2 }, frame: "world" },
          kind: "push",
        },
      }),
    );
  const set: number = everydayCaseKit.event(performance, "a", 0, "set");
  const supportOf: ReturnType<typeof prepareHumanBalanceSupport> =
    prepareHumanBalanceSupport(body);
  const postureOf: ReturnType<typeof performance.posture> =
    performance.posture("a");
  function margins(t: number): IMargins {
    const held = supportOf(postureOf(t));
    function along(direction: IAutoMovieVector3): number {
      return prepareHumanBalanceAlong(held.points, direction)(held.centre);
    }
    return {
      push: along({ x: 0, y: 0, z: -1 }),
      side: Math.min(along({ x: 1, y: 0, z: 0 }), along({ x: -1, y: 0, z: 0 })),
    };
  }
  const before: IMargins = margins(0);
  const after: IMargins = margins(set);
  return {
    name: `everyday-brace${suffix}`,
    times: [
      { time: 0, label: "start" },
      { time: set / 2, label: "stepping" },
      { time: set, label: "set" },
      { time: performance.segments("a")[0]!.end, label: "end" },
    ],
    performers: [everydayCaseKit.figure(performance, "a", man)],
    verdicts: [
      {
        name: "margin along the push higher at set",
        passed: after.push > before.push,
        detail: `${(before.push * 1000).toFixed(1)} mm before, ${(after.push * 1000).toFixed(1)} mm at set`,
      },
      {
        name: "lateral margin not lower at set",
        passed: after.side >= before.side - 1e-3,
        detail: `${(before.side * 1000).toFixed(1)} mm before, ${(after.side * 1000).toFixed(1)} mm at set`,
      },
      ...everydayVerdicts.standard(performance, "a", body),
    ],
  };
}

/* Support margins in metres along the push and across the body. */
interface IMargins {
  push: number;
  side: number;
}
