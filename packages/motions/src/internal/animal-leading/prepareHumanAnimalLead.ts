import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanLeadAnimal,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPropReader,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanGrip } from "../../authoring/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { createHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";
import { HumanMotionBound } from "../human-refusal-diagnostics/HumanMotionBound";

/** Hold the live lead site through a walk without transferring animal custody. */
export function prepareHumanAnimalLead(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLeadAnimal>,
): IAutoMovieMotionHumanPrepared {
  const { hand, on, point, duration, transition }: IAutoMovieMotionHumanLeadAnimal =
    context.params;
  HumanMotionBound.above("duration", duration, 0, "s");
  const travel: number = HumanMotionBound.within(
    "transition", transition, 0, duration / 2, "s", "both",
  );
  if (context.entry.holds[hand] !== undefined)
    throw createHumanMotionAbort({
      kind: "affordance",
      axis: "hand",
      value: hand,
      reason: "the lead hold needs a free hand at entry",
      fix: "choose an unoccupied hand for the lead",
    });
  const { prop }: IAutoMovieMotionHumanPropReader = context.prop(on);
  const site: string = point ?? "lead";
  const handle: boolean = (prop.affordances ?? []).some(
    ({ id, kind }): boolean => id === site && (kind === "rein" || kind === "handle"),
  );
  if (prop.motion === undefined || !handle)
    throw createHumanMotionAbort({
      kind: "affordance",
      axis: "on",
      value: `${on}.${site}`,
      reason: "the animal needs an independently placed moving lead handle",
      fix: "place the animal's plan and name its fitted lead handle",
    });
  const phases: IAutoMovieMotionHumanPhases<"start" | "approach" | "hold" | "letGo" | "end"> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "approach", length: travel, fixed: true, event: false },
        { name: "hold", length: duration - 2 * travel, fixed: true, event: false },
        { name: "letGo", length: travel, fixed: true, event: false },
      ],
    });
  const base: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanBase.entered(
    context, { phases },
  );
  const grip: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanGrip.on(
    AutoMovieMotionHumanAuthoring.over(context, [base]),
    {
      phases,
      beneath: base,
      target: { type: "site", entity: on, site },
      side: hand,
      time: "hold",
      release: "letGo",
      back: "end",
      take: false,
      recourse: [],
    },
  );
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base,
    parts: [grip],
    decisive: "grip",
    overlay: true,
  });
}
