import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAgreedRole,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { AutoMovieMotionHumanStep } from "../../primitives/human/authoring/foot/AutoMovieMotionHumanStep";
import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { performMutual } from "../layered-action/performMutual";
import type { HumanCoupledSupportWalkRole } from "./HumanCoupledSupportWalkRole";
import { SUPPORT_WALK_DURATION } from "./SUPPORT_WALK_DURATION";
import { SUPPORT_WALK_SPEED } from "./SUPPORT_WALK_SPEED";
import { supportWalkDrape } from "./supportWalkDrape";
import { supportWalkHolds } from "./supportWalkHolds";

type Phase = "drape" | "walk";
type Instant = Phase | "start" | "end";

/** Take a role's holds in a supported walk, then walk straight ahead abreast. */
export function performSupportWalk(
  context: IAutoMovieMotionHumanActionContext,
  role: HumanCoupledSupportWalkRole,
  cast: Readonly<Record<HumanCoupledSupportWalkRole, string>>,
  duration: number | undefined,
  holds: readonly IAutoMovieMotionHumanOperand<Instant>[],
): ReturnType<typeof performMutual> {
  return performMutual<Instant>(context, {
    family: "supportWalk",
    decisive: "walk",
    interrupts: {},
    timing: {
      act: "supportWalk",
      role,
      roles: {
        helped: timed("supportedWalk", [
          rise("left", supportWalkDrape("left", cast.helper)),
          rise("right", supportWalkDrape("right", cast.second)),
        ]),
        helper: timed("supportingWalk", take("left")),
        second: timed("supportingWalk", take("right")),
      },
    },
    partners: (["helped", "helper", "second"] as const)
      .filter((name) => name !== role)
      .map((name) => ({ role: name, subject: cast[name] })),
    body: [
      AutoMovieMotionHumanStep.locomote<Instant>({
        mode: "walk",
        straight: { azimuth: 0 },
        speed: SUPPORT_WALK_SPEED,
        armSwing: 0,
        lead: "right",
        start: "walk",
        end: "end",
      }),
    ],
    limbs: holds,
  });

  /** A role's phases: the holds, as long as its farther hand needs, then the walk. */
  function timed(
    action: IAutoMovieMotionHumanAgreedRole["action"],
    of: readonly IAutoMovieMotionHumanPhases.Length[],
  ): IAutoMovieMotionHumanAgreedRole<Phase, string> {
    return {
      action,
      props: {
        phases: [
          { name: "drape", length: { type: "longest", of } },
          {
            name: "walk",
            length: duration ?? SUPPORT_WALK_DURATION,
            fixed: true,
          },
        ],
      },
    };
  }

  /** The time each of a helper's hands takes to its hold on the helped person. */
  function take(side: AutoMovieHumanSide): IAutoMovieMotionHumanPhases.Length[] {
    const near: AutoMovieHumanSide = side === "left" ? "right" : "left";
    return supportWalkHolds(side).map(({ effector, on, kind }) =>
      rise(kind === "grip" ? side : near, {
        effector,
        target: { ...on, entity: cast.helped },
      }));
  }
}

/** The time one hand takes to its goal. */
function rise(
  side: AutoMovieHumanSide,
  { effector, target }: IAutoMovieMotionHumanEffectorGoal,
): IAutoMovieMotionHumanPhases.Length {
  return {
    type: "transport",
    reach: AutoMovieMotionHumanReach.travel({
      limb: `${side}Arm`,
      side,
      target,
      effector,
    }),
  };
}
