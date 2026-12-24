import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanSword,
  IAutoMovieMotionHumanSwordGuard,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanGuard } from "../../primitives/human/authoring/gesture/AutoMovieMotionHumanGuard";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanSide } from "../../primitives/human/body/AutoMovieMotionHumanSide";
import { BLADE_GUARDS } from "./BLADE_GUARDS";
import { CUT_LINES } from "./CUT_LINES";
import { CUT_SWING } from "./CUT_SWING";
import { FIGHT_LIFT } from "./FIGHT_LIFT";
import { stepMark } from "./stepMark";

type Target = IAutoMovieMotionFrameTarget;
type Parts = IAutoMovieMotionHumanSword.IParts;

/** Places and lines of a held blade, seen by the performer who holds it, for any body and any blade. */
export namespace fightBlade {
  /** A blade as a hand holds it. */
  export interface ITool {
    /** The held weapon; the bare fist when absent. */
    blade: string | undefined;
    side: AutoMovieHumanSide;

    /** The handle, the end of the working line and the site that strikes. */
    handle: string;
    tip: string;
    site: string;
  }

  /** Which line a parry closes: at the breast with the point up or at the belly with it down, on the blade hand's side or on the other. */
  export type Closes = "highOutside" | "highInside" | "lowOutside" | "lowInside";

  /** The frame of a blade in a guard, +Y toward the point and +Z toward the true edge. */
  export function guard(
    side: AutoMovieHumanSide,
    name: IAutoMovieMotionHumanSwordGuard.Guard,
  ): Target {
    const { hilt, point, edge } = BLADE_GUARDS[name];
    return hold(side, hilt, point, edge);
  }

  /** The target itself, level and with its +Z the way the performer looks at it. */
  export function seen(target: Target): Target {
    return {
      type: "proportional",
      of: target,
      axes: "world",
      toward: { type: "root" },
      yaw: 180,
    };
  }

  /** A forearm before the target, where a parry meets the stroke. */
  export function short(target: Target): Target {
    return { type: "proportional", of: target, z: { shares: { forearm: -1 } } };
  }

  /** The way of a cut through a target {@link seen} by the performer. */
  export function through(
    side: AutoMovieHumanSide,
    from: IAutoMovieMotionHumanSword.Line,
  ): IAutoMovieVector3 {
    const { out, up } = CUT_LINES[from];
    return { x: side === "left" ? -out : out, y: -up, z: 0 };
  }

  /** Where the striking site is as a cut from this line begins, with the point swung back. */
  export function windup(
    tool: ITool,
    from: IAutoMovieMotionHumanSword.Line,
  ): Target {
    const { out, up, hilt } = CUT_LINES[from];
    return carried(
      tool,
      hilt,
      { out: out * SWUNG, up: up * SWUNG, forward: BACK },
      { out: -out * BACK, up: -up * BACK, forward: SWUNG },
    );
  }

  /** Where the striking site is at the end of a stretched arm, for a stroke at nobody. */
  export function ahead(tool: ITool): Target {
    return carried(
      tool,
      { out: -0.2, up: -0.15, forward: 0.75 },
      { out: 0, up: 0, forward: 1 },
      { out: 0, up: -1, forward: 0 },
    );
  }

  /** The working line of a blade that closes a line without a partner, +Z toward the point and +Y toward the edge. */
  export function closing(side: AutoMovieHumanSide, closes: Closes): Target {
    const outside = closes.endsWith("Outside");
    const high = closes.startsWith("high");
    return hold(
      side,
      { out: outside ? 0.15 : -0.7, up: high ? -0.4 : -0.3, forward: 0.5 },
      { out: outside ? 1 : -1, up: 0, forward: 0 },
      { out: 0, up: high ? 0.95 : -0.9, forward: high ? 0.3 : 0.45 },
    );
  }

  /** The foot in front carries a stroke forward: the rear one follows a step, and a lunge takes the front one back. */
  export function advance(
    kind: "step" | "lunge",
    lead: AutoMovieHumanSide | undefined,
    stays: boolean,
  ): IAutoMovieMotionHumanOperand {
    const going = (side: AutoMovieHumanSide): IAutoMovieMotionHumanOperand => {
      const other = AutoMovieMotionHumanSide.other(side);
      const length = kind === "lunge"
        ? { thigh: 0.7, shank: 0.7 }
        : { shoulderHalfWidth: 1.15 };
      const back = kind === "lunge"
        ? { side, leave: "strokeEnd", time: "end", point: "sole", target: { type: "site", site: side === "left" ? "soleLeft" : "soleRight" } } as const
        : { side: other, leave: "stroke", time: "end", point: "sole", target: stepMark(other, "forward", length) } as const;
      return AutoMovieMotionHumanBase.footwork<string>({
        start: "start",
        end: "end",
        lift: FIGHT_LIFT,
        steps: [
          {
            side,
            leave: "strokeStart",
            time: "stroke",
            point: "sole",
            target: stepMark(side, "forward", length),
          },
          ...(stays ? [] : [back]),
        ],
      });
    };
    return lead === undefined
      ? AutoMovieMotionHumanReach.side(
          AutoMovieMotionHumanGuard.stance("lead"),
          going("left"),
          going("right"),
        )
      : going(lead);
  }

  /** The striking site when the hilt is here and the blade lies along this line. */
  function carried(
    { blade, side, handle, tip, site }: ITool,
    hilt: Parts,
    point: Parts,
    edge: Parts,
  ): Target {
    const place = hold(side, hilt, point, edge);
    if (blade === undefined) return place;
    const grip: Target = { type: "site", entity: blade, site: handle };
    return {
      type: "kept",
      of: { type: "site", entity: blade, site },
      // A handle is taken from its back, so its edge lies opposite its outward side.
      from: {
        type: "aimed", at: grip, toward: { type: "site", entity: blade, site: tip },
        roll: {
          type: "offset", of: grip,
          transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 } },
        },
      },
      to: place,
    };
  }

  /** A frame held from the shoulder of one arm, in lengths of that arm. */
  function hold(
    side: AutoMovieHumanSide,
    hilt: Parts,
    y: Parts,
    z: Parts,
  ): Target {
    const from: Target = { type: "link", link: `${side}UpperArm` };
    const direct = ({ out, up, forward }: Parts): IAutoMovieVector3 => ({
      x: side === "left" ? out : -out,
      y: up,
      z: forward,
    });
    const place = direct(hilt);
    return {
      type: "proportional",
      of: { type: "root" },
      axes: "heading",
      x: { from, shares: { upperArm: place.x, forearm: place.x } },
      y: { from, shares: { upperArm: place.y, forearm: place.y } },
      z: { from, shares: { upperArm: place.z, forearm: place.z } },
      facing: { y: direct(y), z: direct(z), exact: "y" },
    };
  }

  const SWUNG = Math.sin((CUT_SWING * Math.PI) / 180);
  const BACK = Math.cos((CUT_SWING * Math.PI) / 180);
}
