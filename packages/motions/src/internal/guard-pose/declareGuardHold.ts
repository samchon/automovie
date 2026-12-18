import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanGuard,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanReach,
} from "@automovie/interface";

import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { actBySide } from "./actBySide";

/** The head, whose heading the guard faces. */
const HEAD: IAutoMovieMotionFrameTarget = { type: "link", link: "head" };

/**
 * Place the gloves ahead of the jaw at the ear's height, the rear one outside
 * its ear and the lead one before its own shoulder. A boxing guard sits nearer,
 * between the jaw and the ear. The elbows hang below and ahead of the shoulders.
 */
export function declareGuardHold<Instant extends string>(
  props: IAutoMovieMotionHumanGuard.IHold<Instant>,
): IAutoMovieMotionHumanOperand<Instant> {
  function hold(
    lead: AutoMovieHumanSide,
  ): IAutoMovieMotionHumanOperand<Instant> {
    function arm(
      side: AutoMovieHumanSide,
    ): Omit<IAutoMovieMotionHumanReach.IArm<Instant>, "phases"> {
      const shoulder: IAutoMovieMotionFrameTarget = {
        type: "link",
        link: `${side}UpperArm`,
      };
      return {
        side,
        stages: [
          {
            type: "goal",
            goal: {
              effector: { type: "hand", side, surface: "fist" },
              target: placeGlove(side, side === lead, shoulder, props.style),
              align: "frame",
              track: "live",
            },
            start: props.ready ?? props.start,
            end: props.end,
          },
        ],
        start: props.start,
        elbow: {
          type: "pole",
          target: {
            type: "proportional",
            of: HEAD,
            axes: "heading",
            x: { from: shoulder },
            y: { from: shoulder, shares: { upperArm: -0.8 } },
            z: { from: shoulder, shares: { upperArm: 0.5 } },
          },
        },
        shape: "fist",
      };
    }
    if (props.hand === undefined)
      return AutoMovieMotionHumanReach.both({
        left: arm("left"),
        right: arm("right"),
      });
    const rear: AutoMovieHumanSide = lead === "left" ? "right" : "left";
    return AutoMovieMotionHumanReach.arm(
      arm(
        props.hand === "lead"
          ? lead
          : props.hand === "rear"
            ? rear
            : props.hand,
      ),
    );
  }
  return props.lead === undefined
    ? actBySide({ type: "stance", foot: "lead" }, hold)
    : hold(props.lead);
}

/** One fist's place on the performer's own face. */
function placeGlove(
  side: AutoMovieHumanSide,
  leads: boolean,
  shoulder: IAutoMovieMotionFrameTarget,
  style: IAutoMovieMotionHumanGuard.Style | undefined,
): IAutoMovieMotionFrameTarget {
  const ear: IAutoMovieMotionFrameTarget = {
    type: "site",
    site: side === "left" ? "earLeft" : "earRight",
  };
  const jaw: IAutoMovieMotionFrameTarget = {
    type: "site",
    site: side === "left" ? "jawLeft" : "jawRight",
  };
  const outward: 1 | -1 = side === "left" ? 1 : -1;
  return style === "boxing"
    ? {
        type: "proportional",
        of: HEAD,
        axes: "heading",
        x: {
          from: ear,
          shares: { forearmRadius: (leads ? -0.5 : 0.5) * outward },
        },
        y: { from: { type: "between", a: ear, b: jaw } },
        z: { from: jaw, shares: { forearmRadius: 1.5, forearm: 0.25 } },
      }
    : {
        type: "proportional",
        of: HEAD,
        axes: "heading",
        x: leads
          ? { from: shoulder }
          : { from: ear, shares: { forearmRadius: outward } },
        y: { from: ear },
        z: { from: jaw, shares: { forearmRadius: 2, forearm: 0.25 } },
      };
}
