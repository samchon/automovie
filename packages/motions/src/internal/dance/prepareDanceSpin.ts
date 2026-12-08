import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanReach,
  AutoMovieMotionHumanStep,
} from "../../authoring";
import { AutoMovieMotionHumanRefusal } from "../../law";

/** A spin's inputs, and a raised hand for an underarm turn. */
export interface IDanceSpin {
  /** Whole revolutions, 1 or more; 1 when absent. */
  turns?: number;

  /** The way the body turns, seen from above; `right` (clockwise) when absent. */
  direction?: AutoMovieHumanSide;

  /** The hand raised over the head through the turn; none when absent. */
  hand?: AutoMovieHumanSide;

  /** The partner whose palm the raised hand holds; overhead alone when absent. */
  partner?: string;
}

/**
 * Turn the body whole revolutions on the ball of the foot on the turning side
 * and return it to its heading, a raised hand optionally held overhead.
 */
export function prepareDanceSpin(
  context: IAutoMovieMotionHumanActionContext,
  props: IDanceSpin,
): IAutoMovieMotionHumanPrepared {
  const turns: number = props.turns ?? 1;
  AutoMovieMotionHumanRefusal.Bound.least("turns", turns, 1);
  if (!Number.isInteger(turns))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "turns",
      value: turns,
      reason: "a spin returns to its heading only after whole revolutions",
      fix: "give a whole number of revolutions",
    });
  const direction: AutoMovieHumanSide = props.direction ?? "right";
  const free: AutoMovieHumanSide = direction === "right" ? "left" : "right";

  // Provisional seconds: a social-dance spin's preparation, each revolution
  // and the settle (missing: a measured partner-dance spin's tempo).
  const phases: IAutoMovieMotionHumanPhases<"start" | "prepare" | "turn" | "spun" | "end"> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "prepare", length: 0.2, event: false },
        { name: "turn", length: 0.8 * turns, event: false },
        { name: "spun", length: 0.3 },
      ],
    });
  const parts: IAutoMovieMotionHumanPreparedPart[] = [
    AutoMovieMotionHumanStep.shuffle(context, {
      phases,
      travel: { x: 0, y: 0, z: 0 },
      first: free,
      pivot: direction,
      free: true,
      turn: (direction === "left" ? 360 : -360) * turns,
      start: "turn",
      end: "spun",
    }),
  ];
  if (props.hand !== undefined) {
    const target: IAutoMovieMotionFrameTarget = props.partner === undefined
      ? {
          type: "offset",
          of: { type: "link", link: "head" },
          transform: {
            position: { x: 0, y: context.body.measure.headRadius * 3, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          },
        }
      : {
          type: "site",
          entity: props.partner,
          site: props.hand === "right" ? "palmLeft" : "palmRight",
        };
    parts.push(
      AutoMovieMotionHumanReach.arm(context, {
        phases,
        side: props.hand,
        stages: [
          {
            type: "goal",
            goal: { effector: { type: "hand", side: props.hand }, target },
            start: "turn",
            end: "spun",
          },
        ],
        back: "end",
      }),
    );
  }
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts,
    decisive: "spun",
  });
}
