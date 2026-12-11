import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanThighTrap,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCustody } from "../../authoring/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanEntry } from "../../authoring/AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanFoot } from "../../authoring/AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/** Prepare a one-leg reception against the raised thigh's collider. */
export function prepareThighTrap(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanThighTrap>,
): IAutoMovieMotionHumanPrepared {
  const p = context.params;
  const share = AutoMovieMotionHumanRefusal.Bound.within("share", p.share, 0, 1, "", "both");
  AutoMovieMotionHumanEntry.planted(context);
  const support: AutoMovieHumanSide = p.side === "left" ? "right" : "left";
  const beats = [
    ["prepare", "lift", "gather"],
    ["lift", "raised", "lift"],
    ["raised", "trap", "receive"],
    ["trap", "feetDown", "lower"],
    ["feetDown", "end", "settle"],
  ] as const;
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: beats.map(([name, , key]) => ({
      name,
      length: AutoMovieMotionHumanRefusal.Bound.above(`${key}.seconds`, p[key].seconds, 0, "s"),
      fixed: true,
      event: name === "trap",
    })),
  });
  const receiving = AutoMovieMotionHumanFoot.entryContact(context, p.side);
  const base = AutoMovieMotionHumanBase.support(context, {
    phases,
    contacts: [
      AutoMovieMotionHumanFoot.entryContact(context, support),
      { ...receiving, end: "lift" },
      { ...receiving, start: "feetDown" },
    ],
    keys: beats.map(([, time, key]) => ({ time, posture: p[key].posture })),
    balance: "static",
    ends: "standing",
  });
  const ball = AutoMovieMotionHumanCustody.strike(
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
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base,
    parts: [ball],
    family: "thighTrap",
    decisive: "trap",
  });
}
