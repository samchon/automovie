import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanThighTrap,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCustody } from "../../authoring/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanFoot } from "../../authoring/AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { admitHumanEntryPlanted } from "../action-entry/requireHumanEntryPlanted";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { prepareHumanSupportedAction } from "../base/prepareHumanSupportedAction";

/** Prepare a one-leg reception against the raised thigh's collider. */
export function prepareThighTrap(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanThighTrap>,
): ReturnType<typeof prepareHumanSupportedAction> {
  const p: IAutoMovieMotionHumanThighTrap = context.params;
  const admittedShare: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange("share", p.share, {
    kind: "range", minimum: 0, maximum: 1, open: "both", unit: "",
  });
  if (!admittedShare.success) return admittedShare;
  const share: number = admittedShare.value;
  const planted: ReturnType<typeof admitHumanEntryPlanted> = admitHumanEntryPlanted(context);
  if (!planted.success) return planted;
  const support: AutoMovieHumanSide = p.side === "left" ? "right" : "left";
  const beats: ([string, string, keyof Pick<IAutoMovieMotionHumanThighTrap, "gather" | "lift" | "receive" | "lower" | "settle">])[] = [
    ["prepare", "lift", "gather"],
    ["lift", "raised", "lift"],
    ["raised", "trap", "receive"],
    ["trap", "feetDown", "lower"],
    ["feetDown", "end", "settle"],
  ];
  const timing: IAutoMovieMotionHumanPhases.IPhase[] = [];
  for (const [name, , key] of beats) {
    const bound: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(`${key}.seconds`, p[key].seconds, {
      kind: "range", minimum: 0, maximum: null, open: "minimum", unit: "s",
    });
    if (!bound.success) return bound;
    timing.push({ name, length: bound.value, fixed: true, event: name === "trap" });
  }
  const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<string>> =
    AutoMovieMotionHumanPhases.sequenceResult(context, { phases: timing });
  if (!clock.success) return clock;
  const phases: IAutoMovieMotionHumanPhases<string> = clock.value;
  const receiving: ReturnType<typeof AutoMovieMotionHumanFoot.entryContact> = AutoMovieMotionHumanFoot.entryContact(context, p.side);
  const prepared: ReturnType<typeof prepareHumanSupportedAction> = prepareHumanSupportedAction(
    context,
    phases,
    AutoMovieMotionHumanBase.support(context, {
      phases,
      contacts: [
        AutoMovieMotionHumanFoot.entryContact(context, support),
        { ...receiving, end: "lift" },
        { ...receiving, start: "feetDown" },
      ],
      keys: beats.map(([, time, key]) => ({ time, posture: p[key].posture })),
      balance: "static",
      ends: "standing",
    }),
    (base: IAutoMovieMotionHumanPreparedPart): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> => {
      const ball: ReturnType<typeof AutoMovieMotionHumanCustody.strike> = AutoMovieMotionHumanCustody.strike(
        AutoMovieMotionHumanAuthoring.over(context, [base]),
        {
          phases,
          prop: p.ball,
          effector: { type: "segment", link: `${p.side}UpperLeg`, share, face: "front" },
          time: "trap",
          aim: { type: "deflect", restitution: 0 },
          contact: "sphere",
        },
      );
      return AutoMovieMotionHumanAuthoring.prepareResult(context, {
        phases,
        base,
        parts: [ball],
        family: "thighTrap",
        decisive: "trap",
      });
    },
  );
  return clock.warnings === undefined ? prepared : {
    ...prepared,
    warnings: [...clock.warnings, ...(prepared.warnings ?? [])],
  };
}
