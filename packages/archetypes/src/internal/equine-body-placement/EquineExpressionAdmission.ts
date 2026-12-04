import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import type { AutoMovieArchetypeRide } from "../../core/AutoMovieArchetypeRide";
import type { AutoMovieArchetypeEquineExpressionCue } from "../../animals/AutoMovieArchetypeEquineExpressionCue";

/*
 * The expression layer's cue admission and the readers its channels share: each
 * cue's eased share, a target's world point and a world point in a sample's
 * model space.
 */
export namespace EquineExpressionAdmission {
  /*
   * A held cue with its channel.
   */
  export type Held = Exclude<AutoMovieArchetypeEquineExpressionCue.Cue, Marked>;

  /*
   * The channels a held cue plays on, one cue at a time each.
   */
  export type Channel =
    | "head"
    | "leftEar"
    | "rightEar"
    | "tail"
    | "jaw"
    | "lip"
    | "shake";

  /*
   * A cue on the head channel that faces a target.
   */
  export type Facing =
    | AutoMovieArchetypeEquineExpressionCue.IAttend
    | AutoMovieArchetypeEquineExpressionCue.IReach;

  /*
   * Any cue on the head channel.
   */
  export type Heading =
    | Facing
    | AutoMovieArchetypeEquineExpressionCue.ICarriage;

  /*
   * A cue's minimum-jerk share at a second: zero outside its window, one when
   * fully held.
   * Parameter cue: The cue.
   * Returns: The reader of the film second: the share, 0 to 1.
   */
  export function prepareEnvelope(cue: Held): (t: number) => number {
    const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
      AutoMovieEngineMotionSampling.prepareMinimumJerk();
    return (t: number): number => {
      if (t <= cue.from || t >= cue.to) return 0;
      return share(
        Math.min(1, (t - cue.from) / cue.ease, (cue.to - t) / cue.ease),
      );
    };
  }

  /*
   * A target's world point at a second.
   * Parameter cue: The facing cue.
   * Returns: The reader of the film second: the world point.
   */
  export function prepareTarget(
    cue: { readonly target: AutoMovieArchetypeEquineExpressionCue.Target },
  ): (t: number) => IAutoMovieVector3 {
    const target: AutoMovieArchetypeEquineExpressionCue.Target = cue.target;
    if (target.kind === "point") {
      const point: IAutoMovieVector3 = target.point;
      return (): IAutoMovieVector3 => point;
    }
    return (t: number): IAutoMovieVector3 => target.at(t);
  }

  /*
   * A world point in a sample's model space.
   * Parameter sample: The sample.
   * Parameter point: The world point.
   * Returns: The point in its model space.
   */
  export function local(
    sample: AutoMovieArchetypeRide.IPose<string, string>,
    point: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      sample.placement.rotation,
    );
    return AutoMovieEngineQuaternion.rotateVector(
      inverse,
      AutoMovieEngineVector3.subtract(point, sample.placement.translation),
    );
  }

  /*
   * Admit the cues: ordered windows, one cue at a time per channel, and
   * clearances that agree with their acts.
   * Parameter archetype: The animal's producer name, for a refusal.
   * Parameter cues: The cues.
   * Returns: The held cues.
   * For a malformed window, overlapping
   * cues on a channel or a clearance its act contradicts.
   */
  export function admit(
    archetype: string,
    cues: readonly AutoMovieArchetypeEquineExpressionCue.Cue[],
  ): readonly Held[] {
    function refuse(axis: string, value: unknown, reason: string): never {
      throw new AutoMovieArchetypeRefusal({
        kind: "parameter",
        archetype,
        axis,
        value,
        feasible: null,
        reason,
        fix: "Give each cue a window longer than twice its ease, one cue at a time per channel, and a clearance its act allows.",
      });
    }
    const held: Held[] = [];
    for (const cue of cues) {
      if (cue.kind === "vocalize" || cue.kind === "twitch") {
        continue;
      }
      if (cue.ease <= 0 || 2 * cue.ease > cue.to - cue.from)
        refuse("ease", cue.ease, `a ${cue.kind} cue needs from + 2 ease <= to`);
      if (cue.kind === "reach") {
        // Acts whose muzzle touches its target.
        const touching: boolean =
          cue.act === "greet" ||
          cue.act === "graze" ||
          cue.act === "hay" ||
          cue.act === "drink" ||
          cue.act === "rub" ||
          cue.act === "groom" ||
          cue.act === "bite" ||
          cue.act === "suckle";
        if (touching ? cue.gap !== 0 : cue.gap <= 0)
          refuse(
            "gap",
            cue.gap,
            touching
              ? `a ${cue.act} touches its target, so its clearance is zero`
              : "a sniff keeps a positive clearance",
          );
      }
      held.push(cue);
    }
    function channel(cue: Held): Channel {
      return cue.kind === "attend" ||
        cue.kind === "reach" ||
        cue.kind === "carriage"
        ? "head"
        : cue.kind === "ear"
          ? `${cue.side}Ear`
          : cue.kind;
    }
    const ordered: Held[] = [...held].sort(
      (p: Held, q: Held): number => p.from - q.from,
    );
    ordered.forEach((cue: Held, index: number): void => {
      // The latest earlier cue on the same channel.
      let before: Held | undefined;
      for (let k: number = index - 1; k >= 0 && before === undefined; --k)
        if (channel(ordered[k]!) === channel(cue)) before = ordered[k];
      if (before !== undefined && cue.from < before.to)
        refuse(
          "cues",
          channel(cue),
          `two cues overlap on the ${channel(cue)} channel at ${cue.from} s`,
        );
    });
    return held;
  }
}

/*
 * A cue that poses nothing and only marks an instant.
 */
type Marked =
  | AutoMovieArchetypeEquineExpressionCue.IVocalize
  | AutoMovieArchetypeEquineExpressionCue.ITwitch;
