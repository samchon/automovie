import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import type { AutoMovieMotionHumanPerformance } from "../../perform/AutoMovieMotionHumanPerformance";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { FamilyCaseKit } from "./FamilyCaseKit";
import { aquaticCloseoutStages } from "./internal/aquaticCloseoutStages";

/*
 * Capture cases of the integrated aquatic closeout (#3803), one take per
 * staging in `aquaticCloseoutStages`, each with verdicts on the clock, support
 * and equipment it shares:
 *
 * - `aquatic-crew`: two rowers on one gliding double scull;
 * - `aquatic-craft`: a canoeist and a kayaker on their own hulls;
 * - `aquatic-sail`: a helm and a crew tacking one dinghy;
 * - `aquatic-dive`: a duck dive and its ascent;
 * - `aquatic-triathlon`: one athlete from the swim through the bicycle to the
 *   run.
 *
 * Water polo, artistic swimming, distress, rescue and the deck exits keep their
 * integrated public-entry takes in their own tests.
 * Parameter bodies: The sweep bodies; `m-average` when absent.
 * Returns: The cases.
 */
export function aquaticCloseoutCases(
  bodies: readonly string[] = ["m-average"],
): IMotionCaptureCase[] {
  return bodies.flatMap((id: string): IMotionCaptureCase[] => {
    const who: FamilyCaseKit.IBody = FamilyCaseKit.body(id);
    const suffix: string = bodies.length === 1 ? "" : `-${id}`;
    function named(stem: string): string {
      return `aquatic-${stem}${suffix}`;
    }
    return [
      attempt(named("crew"), (name: string): IMotionCaptureCase => {
        const take: AutoMovieMotionHumanPerformance =
          aquaticCloseoutStages.crew(who.body, name);
        const lead: number =
          take.instant({ of: "stroke/row", event: "catch2" }) -
          take.instant({ of: "bow/row", event: "catch2" });
        const expected: number = (aquaticCloseoutStages.BOW_PHASE * 60) / 26;
        return {
          name,
          times: FamilyCaseKit.times(take, 0.25, [
            [take.instant({ of: "bow/row", event: "catch2" }), "bow catch"],
            [
              take.instant({ of: "stroke/row", event: "catch2" }),
              "stroke catch",
            ],
          ]),
          performers: ["bow", "stroke"].map(
            (subject: string): IMotionCaptureCase.IPerformer =>
              FamilyCaseKit.figure(take, who.man, subject),
          ),
          verdicts: [
            verdict(
              "the crew shares one clock at its authored phase",
              Math.abs(lead - expected) < 1e-9,
              `bow leads by ${lead.toFixed(4)} s, authored ${expected.toFixed(4)} s`,
            ),
            verdict(
              "both seats bear on the one shell",
              ["bow", "stroke"].every((subject: string): boolean =>
                bears(take, subject, "seat", "scull"),
              ),
              "seat windows on scull",
            ),
          ],
        };
      }),
      attempt(named("craft"), (name: string): IMotionCaptureCase => {
        const take: AutoMovieMotionHumanPerformance =
          aquaticCloseoutStages.craft(who.body, name);
        return {
          name,
          times: FamilyCaseKit.times(take, 0.25, []),
          performers: ["canoeist", "kayaker"].map(
            (subject: string): IMotionCaptureCase.IPerformer =>
              FamilyCaseKit.figure(take, who.man, subject),
          ),
          verdicts: [
            verdict(
              "each paddler bears on its own hull",
              bears(take, "canoeist", "rightLowerLeg", "canoe") &&
                bears(take, "kayaker", "seat", "kayak"),
              "kneeling canoe and seated kayak supports",
            ),
          ],
        };
      }),
      attempt(named("sail"), (name: string): IMotionCaptureCase => {
        const take: AutoMovieMotionHumanPerformance =
          aquaticCloseoutStages.sail(who.body, name);
        const boom: number =
          (take.state("dinghy", take.duration).boom ?? 0) -
          (take.state("dinghy", 0).boom ?? 0);
        return {
          name,
          times: FamilyCaseKit.times(take, 0.25, []),
          performers: ["helm", "crew"].map(
            (subject: string): IMotionCaptureCase.IPerformer =>
              FamilyCaseKit.figure(take, who.man, subject),
          ),
          verdicts: [
            verdict(
              "the helm's tack swings the boom across",
              Math.abs(boom) > 30,
              `boom moved ${boom.toFixed(1)} degrees`,
            ),
            verdict(
              "both sailors bear on the one hull",
              bears(take, "helm", "leftFoot", "dinghy") &&
                bears(take, "crew", "leftFoot", "dinghy"),
              "foot windows on dinghy",
            ),
          ],
        };
      }),
      attempt(named("dive"), (name: string): IMotionCaptureCase => {
        const take: AutoMovieMotionHumanPerformance =
          aquaticCloseoutStages.dive(who.body, name);
        const legsUp: number = take.instant({ of: "dive", event: "legsUp" });
        const bottom: number = take.instant({ of: "dive", event: "bottom" });
        const ascend: number = take.instant({ of: "dive", event: "ascend" });
        const depth: number =
          aquaticCloseoutStages.WATER - take.posture("diver", bottom).root.y;
        return {
          name,
          times: FamilyCaseKit.times(take, 0.25, [
            [legsUp, "legsUp"],
            [bottom, "bottom"],
            [ascend, "ascend"],
          ]),
          performers: [FamilyCaseKit.figure(take, who.man, "diver")],
          verdicts: [
            verdict(
              "the dive orders its legs-up, bottom and ascent",
              legsUp < bottom && bottom < ascend,
              `${legsUp.toFixed(2)} s, ${bottom.toFixed(2)} s, ${ascend.toFixed(2)} s`,
            ),
            verdict(
              "the pelvis reaches the authored depth",
              depth > 1.5,
              `${depth.toFixed(2)} m below the surface at the bottom`,
            ),
          ],
        };
      }),
      attempt(named("triathlon"), (name: string): IMotionCaptureCase => {
        const staged: aquaticCloseoutStages.ITriathlon =
          aquaticCloseoutStages.triathlon(who.body, name);
        const take: AutoMovieMotionHumanPerformance = staged.performance;
        const taken: number = take.instant({ of: "guide", event: "take" });
        const mounted: number = take.instant({
          of: "mount",
          event: "mountLinePlant",
        });
        const dismounted: number = take.instant({
          of: "dismount",
          event: "dismountLinePlant",
        });
        const parked: number = AutoMovieEngineVector3.distance(
          take.prop("bike", staged.guide + staged.wheeled).position,
          take.prop("bike", staged.road).position,
        );
        return {
          name,
          times: FamilyCaseKit.times(take, 0.5, [
            [take.instant({ of: "exit", event: "footDown" }), "footDown"],
            [taken, "take"],
            [mounted, "mount line"],
            [staged.road, "ride"],
            [dismounted, "dismount line"],
            [take.instant({ of: "run", event: "start" }), "run"],
          ]),
          performers: [FamilyCaseKit.figure(take, who.man, "athlete")],
          verdicts: [
            verdict(
              "the transitions keep their order on one clock",
              taken < mounted &&
                mounted < staged.road &&
                staged.road < dismounted,
              `take ${taken.toFixed(2)} s, mount ${mounted.toFixed(2)} s, ride ${staged.road.toFixed(2)} s, dismount ${dismounted.toFixed(2)} s`,
            ),
            verdict(
              "the bicycle waits parked through the mount",
              parked < 1e-9,
              `${(parked * 1000).toFixed(3)} mm between its courses`,
            ),
            verdict(
              "the rider sits the same bicycle",
              bears(take, "athlete", "seat", "bike"),
              "seat window on bike",
            ),
          ],
        };
      }),
    ];
  });
}

// A case that refuses is reported as its refusal, not dropped.
function attempt(
  name: string,
  build: (name: string) => IMotionCaptureCase,
): IMotionCaptureCase {
  try {
    return build(name);
  } catch (error: unknown) {
    return FamilyCaseKit.refused(name, error);
  }
}

function verdict(
  name: string,
  passed: boolean,
  detail: string,
): IMotionCaptureCase.IVerdict {
  return { name, passed, detail };
}

// Whether any of a performer's played actions bears that part on the prop.
function bears(
  take: AutoMovieMotionHumanPerformance,
  subject: string,
  part: IAutoMovieMotionHumanContactWindow["part"],
  prop: string,
): boolean {
  return take
    .segments(subject)
    .some((segment: IAutoMovieMotionHumanSegment): boolean =>
      segment.plan.contacts.some(
        (window: IAutoMovieMotionHumanContactWindow): boolean =>
          window.part === part &&
          window.support.kind === "prop" &&
          window.support.subject === prop,
      ),
    );
}
