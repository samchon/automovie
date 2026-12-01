import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import type { AutoMovieMotionHumanPerformance } from "../../perform/AutoMovieMotionHumanPerformance";
import { AquaticSailBounds } from "../../sport/internal/AquaticSailBounds";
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
 * integrated public-entry takes in their own tests. The stock craft, bicycle,
 * helmet and rack come from the host's kit, since `motions` does not depend on
 * `archetypes`; the capture registry therefore does not list these cases, and
 * a host that can build the kit, such as the closeout test, runs them. The
 * cases judge takes the host built once (`aquaticCloseoutStages.takes`), so a
 * host's own assertions and these verdicts read the same take objects.
 * Parameter who: The body the takes were built on, with its drawn figure.
 * Parameter takes: The takes built once on that body.
 * Parameter suffix: Appended to every case name, such as a sweep body's id.
 * Returns: The cases.
 */
export function aquaticCloseoutCases(
  who: FamilyCaseKit.IBody,
  takes: aquaticCloseoutStages.ITakes,
  suffix: string = "",
): IMotionCaptureCase[] {
  function named(stem: string): string {
    return `aquatic-${stem}${suffix}`;
  }
  return [
    attempt(named("crew"), (name: string): IMotionCaptureCase => {
      const take: AutoMovieMotionHumanPerformance = takes.crew;
      const lead: number =
        take.instant({ of: "stroke/row", event: "catch2" }) -
        take.instant({ of: "bow/row", event: "catch2" });
      const expected: number = (aquaticCloseoutStages.BOW_PHASE * 60) / 26;
      return {
        name,
        times: FamilyCaseKit.times(take, 0.25, [
          [take.instant({ of: "bow/row", event: "catch2" }), "bow catch"],
          [take.instant({ of: "stroke/row", event: "catch2" }), "stroke catch"],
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
      const take: AutoMovieMotionHumanPerformance = takes.craft;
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
      const take: AutoMovieMotionHumanPerformance = takes.sail;
      // A tack is the boom crossing to the other side. The boom is read from
      // the helm-in instant, when the helm has sheeted it to its trim, to the
      // tack's end. It passes when the boom ends on the opposite side of the
      // centreline and each side reaches the law's own close-hauled trim
      // (`AquaticSailBounds.CLOSE_HAULED`).
      const sheeted: number =
        take.state("dinghy", take.instant({ of: "helm/tack", event: "helmIn" }))
          .boom ?? 0;
      const tacked: number = take.state("dinghy", take.duration).boom ?? 0;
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
            sheeted * tacked < 0 &&
              Math.min(Math.abs(sheeted), Math.abs(tacked)) >=
                AquaticSailBounds.CLOSE_HAULED,
            `boom ${sheeted.toFixed(1)} degrees at helm-in, ${tacked.toFixed(1)} at the end, close-hauled ${AquaticSailBounds.CLOSE_HAULED}`,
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
      const take: AutoMovieMotionHumanPerformance = takes.dive;
      const legsUp: number = take.instant({ of: "dive", event: "legsUp" });
      const bottom: number = take.instant({ of: "dive", event: "bottom" });
      const ascend: number = take.instant({ of: "dive", event: "ascend" });
      // The pelvis itself: a head-down diver's posture root stands a hip's
      // height above it.
      const depth: number =
        aquaticCloseoutStages.WATER -
        take.bones("diver", bottom).get("hips")!.worldPosition.y;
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
      const staged: aquaticCloseoutStages.ITriathlon = takes.triathlon;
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
            `${(parked * 1000).toFixed(3)} mm between its trajectories`,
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
}

// A case whose reading refuses is reported as its refusal, not dropped.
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
