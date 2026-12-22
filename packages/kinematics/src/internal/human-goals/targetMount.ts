import { AutoMovieGeometryBoneIndex as Index } from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieMotionFrameTarget as Target,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { IBodyMount } from "../body-solve/IBodyMount";
import type { IGoalContext } from "./IGoalContext";

/**
 * The bone that carries a declared target at an instant, null for a place that
 * no body carries.
 *
 * A point of a prop in a hand belongs to that hand, whichever way the hand still
 * turns on the prop.
 */
export function targetMount(
  context: Pick<IGoalContext, "actors" | "rigs" | "custody" | "grip" | "terminal">,
  target: Target,
  { filmSecond, side }: Reader.IInstant,
  performer: string,
): IBodyMount | null {
  function carried(id: string, name: string): IBodyMount | null {
    if (context.actors.has(id)) {
      const bone: Bone | undefined = context.rigs.get(id)?.sites.get(name)?.bone
        ?? (Object.hasOwn(Index, name) ? name as Bone : undefined);
      return bone ? { performer: id, bone } : null;
    }
    const left: boolean = side === "left" || (side === undefined && filmSecond === context.terminal);
    const hold = context.custody?.find((row) => row.prop === id && !row.moving &&
      (left ? row.interval.start < filmSecond && filmSecond <= row.interval.end
        : row.interval.start <= filmSecond && filmSecond < row.interval.end));
    if (!hold) return null;
    if (!hold.bone) return carried(hold.carrier, hold.site);
    const hand = hold.bone === "leftHand" ? "left" : hold.bone === "rightHand" ? "right" : null;
    return context.actors.has(hold.carrier) ? { performer: hold.carrier, bone: hold.bone,
      grip: hand ? context.grip?.(hold.carrier, hand, id, filmSecond) : undefined } : null;
  }
  if (target.type === "site") return carried(target.entity ?? performer, target.site);
  if (target.type === "link") return carried(target.entity ?? performer, target.link);
  if (target.type === "offset" || target.type === "turn")
    return targetMount(context, target.of, { filmSecond, side }, performer);
  if (target.type === "surfacePatch") {
    if ("type" in target.of) return targetMount(context, target.of, { filmSecond, side }, performer);
    return target.of.kind === "person" ? carried(target.of.subject ?? performer, target.of.region) : null;
  }
  return target.type === "place" && target.name === "palmSection"
    ? carried(target.entity ?? performer, target.bone) : null;
}
