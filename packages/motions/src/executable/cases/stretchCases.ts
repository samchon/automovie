import type { IAutoMovieMotionHumanStretch } from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanStretching } from "../../exercise/AutoMovieMotionHumanStretching";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { FamilyCaseKit } from "./FamilyCaseKit";
import { everydayVerdicts } from "./internal/everydayVerdicts";

/*
 * Capture cases of the standing stretches, each held 3 s on the right side at
 * moderate depth from quiet standing (`IAutoMovieMotionHumanStretch.Kind`).
 *
 * Every case reports foot slip at most 5 mm and no range-of-motion overshoot
 * (`everydayVerdicts.standard`), and a dynamic margin of stability (Hof 2005)
 * of at least 0 mm inside the planted feet's base through the whole stretch. A
 * kind the template refuses shows its refusal.
 * Parameter bodies: The bodies; `m-average` when absent.
 * Returns: The cases.
 */
export function stretchCases(
  bodies: readonly string[] = ["m-average"],
): IMotionCaptureCase[] {
  const kinds = [
    "neckSide",
    "crossBody",
    "overheadSide",
    "quadriceps",
    "tree",
  ] satisfies readonly IAutoMovieMotionHumanStretch.Kind[];
  return bodies.flatMap((id) => {
    const suffix: string = bodies.length === 1 ? "" : `-${id}`;
    const { man, body } = FamilyCaseKit.body(id);
    const out: IMotionCaptureCase[] = [];
    for (const kind of kinds) {
      const name: string = `stretch-${kind}${suffix}`;
      const performance = FamilyCaseKit.attempt(out, name, () =>
        FamilyCaseKit.perform(
          "stretch",
          [{ subject: "a", body }],
          AutoMovieMotionHumanChain.subject("a").play({
            name: "stretch",
            params: { kind, side: "right", hold: 3, depth: "moderate" },
            template: AutoMovieMotionHumanStretching.stretch,
          }).node,
        ),
      );
      if (performance === null) continue;
      const reachEnd: number = FamilyCaseKit.event(performance, "reachEnd", "a");
      const release: number = FamilyCaseKit.event(performance, "release", "a");
      const stable = FamilyCaseKit.stability(
        performance,
        "a",
        body,
        0,
        performance.end,
      );
      out.push({
        name,
        times: FamilyCaseKit.times(performance, 0.5, [
          [reachEnd, "reachEnd"],
          [(reachEnd + release) / 2, "hold"],
          [release, "release"],
        ]),
        performers: [FamilyCaseKit.figure(performance, man, "a")],
        verdicts: [
          ...everydayVerdicts.standard(performance, "a", body),
          {
            name: "least margin of stability inside the feet's base",
            passed: stable.value >= 0,
            detail: `${(stable.value * 1000).toFixed(1)} mm at ${stable.time.toFixed(2)} s (limit 0.0 mm)`,
          },
        ],
      });
    }
    return out;
  });
}
