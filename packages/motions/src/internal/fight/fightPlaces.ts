import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionHumanGuard,
} from "@automovie/interface";

import type { AutoMovieMotionHumanGuard } from "../../primitives/human/authoring/gesture/AutoMovieMotionHumanGuard";

type Shares = IAutoMovieMotionFrameTargetProportional.IDistance["shares"];

/** Places a fighter's limbs go to, in the performer's own measures. */
export namespace fightPlaces {
  /** A distance ahead of a hip joint and up from it, along a heading turned out to its side. */
  export interface IByHip {
    ahead: Shares;
    up?: Shares;

    /** Degrees turned out to the leg's own side; straight ahead when absent. */
    out?: number;
  }

  /** A place seen from one hip joint. */
  export function byHip(
    side: AutoMovieHumanSide,
    { ahead, up, out = 0 }: IByHip,
  ): IAutoMovieMotionFrameTarget {
    return {
      type: "proportional",
      of: atJoint(`${side}UpperLeg`, side === "left" ? out : -out, 0),
      ...(up === undefined ? {} : { y: { shares: up } }),
      z: { shares: ahead },
    };
  }

  /** The elbow where the upper arm points this way: degrees out to its side and up from level. */
  export function elbow(
    side: AutoMovieHumanSide,
    out: number,
    up: number,
  ): IAutoMovieMotionFrameTarget {
    return {
      type: "proportional",
      of: atJoint(`${side}UpperArm`, side === "left" ? out : -out, -up),
      z: { shares: { upperArm: 1 } },
    };
  }

  function atJoint(
    link: "leftUpperLeg" | "rightUpperLeg" | "leftUpperArm" | "rightUpperArm", yaw: number, pitch: number,
  ): IAutoMovieMotionFrameTarget {
    const from: IAutoMovieMotionFrameTarget = { type: "link", link };
    return {
      type: "proportional",
      of: { type: "root" },
      axes: "heading",
      x: { from },
      y: { from },
      z: { from },
      yaw,
      pitch,
    };
  }

  /**
   * Both gloves before the head at the height of the ears, the lead one out over its
   * shoulder and the rear one by its jaw, over elbows that hang.
   */
  export const GLOVES: AutoMovieMotionHumanGuard.IHold<string>["targets"] = {
    left: { lead: glove("left", true), rear: glove("right", false) },
    right: { lead: glove("right", true), rear: glove("left", false) },
  };

  /**
   * Both soles of a stance on the line to an opponent: hip wide, a little over two half
   * shoulder widths long, the toes turned 15 degrees in front and 45 behind.
   *
   * @todo Waits for a frame whose axes follow the line from the performer to a named
   *   place. Then these marks are laid as they stand; today the compiler does not
   *   resolve the axes `stance`.
   */
  export function stance(
    lead: AutoMovieHumanSide, facing: IAutoMovieMotionHumanGuard.ITake<string>["facing"],
  ): AutoMovieMotionHumanGuard.IStance {
    const away: 1 | -1 = lead === "left" ? -1 : 1;
    const sole = (side: AutoMovieHumanSide): IAutoMovieMotionFrameTarget => ({
      type: "proportional",
      of: { type: "root" },
      axes: "stance",
      ...(facing === undefined ? {} : { toward: facing }),
      x: { shares: { hipHalfWidth: side === "left" ? 1 : -1 } },
      z: { shares: { shoulderHalfWidth: side === lead ? 1.15 : -1.15 } },
      yaw: away * (side === lead ? 15 : 45),
    });
    return {
      lead: sole(lead),
      rear: sole(lead === "left" ? "right" : "left"),
      turn: away * 28,
    };
  }

  function glove(
    side: AutoMovieHumanSide,
    leads: boolean,
  ): AutoMovieMotionHumanGuard.IGlove {
    const head: IAutoMovieMotionFrameTarget = { type: "link", link: "head" };
    const shoulder: IAutoMovieMotionFrameTarget = {
      type: "link",
      link: `${side}UpperArm`,
    };
    const ear: IAutoMovieMotionFrameTarget = {
      type: "site",
      site: side === "left" ? "earLeft" : "earRight",
    };
    const jaw: IAutoMovieMotionFrameTarget = {
      type: "site",
      site: side === "left" ? "jawLeft" : "jawRight",
    };
    return {
      fist: {
        type: "proportional",
        of: head,
        axes: "heading",
        x: leads
          ? { from: shoulder }
          : { from: ear, shares: { forearmRadius: side === "left" ? 1 : -1 } },
        y: { from: ear },
        z: { from: jaw, shares: { forearmRadius: 2, forearm: 0.25 } },
      },
      elbow: {
        type: "proportional",
        of: head,
        axes: "heading",
        x: { from: shoulder },
        y: { from: shoulder, shares: { upperArm: -0.8 } },
        z: { from: shoulder, shares: { upperArm: 0.5 } },
      },
    };
  }
}
