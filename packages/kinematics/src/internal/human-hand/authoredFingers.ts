import type {
  AutoMovieHumanSide,
  IAutoMovieMotionInterval,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { digitChains } from "./digitChains";

/**
 * The film seconds in which an author shapes a hand's fingers as a whole, so that
 * no hold shapes them too: a named hand shape, a closing on a named thing, or
 * poses that state the fingers' angles.
 */
export function authoredFingers(
  actions: readonly IHumanAction[],
  performer: string,
  side: AutoMovieHumanSide,
): readonly IAutoMovieMotionInterval[] {
  const bones: readonly string[] = Object.values(digitChains(side)).flat();
  return actions.flatMap(({ row, parts }) => {
    if (row.performer !== performer) return [];
    const at = (name: string | undefined, fallback: number): number =>
      row.instants.find((instant) => instant.name === name)?.filmSecond ?? fallback;
    const { start, end } = row.interval;
    return parts.flatMap((part): IAutoMovieMotionInterval[] => {
      if (part.type === "handShape" && part.props.side === side)
        return [{ start: at(part.props.start, start), end: at(part.props.end, end) }];
      if (part.type === "handClose" && part.props.side === side)
        return [{ start: at(part.approach?.start ?? part.props.open?.start ?? part.props.start, start), end }];
      if (part.type === "reachArm" && part.props.side === side && part.props.shape !== undefined)
        return [{ start: at(part.props.start, start), end: at(part.props.back, end) }];
      if (part.type === "reachPoint" && part.props.side === side) return [{ start, end: at(part.props.times.relax, end) }];
      if (part.type === "traceSwipe" && part.props.side === side)
        return [{ start: at(part.props.travel?.[0], start), end: at(part.props.travel?.[1], end) }];
      if (part.type === "strike" && part.props.effector?.type === "hand" && part.props.effector.side === side)
        return [{ start: at(part.props.start, start), end: at(part.props.end, end) }];
      if (part.type !== "poseKeys") return [];
      const { keys, channels } = part.props;
      return keys.length && (!channels || channels.includes(`${side}Hand`)) &&
        keys.some(({ posture }) => Object.keys(posture.joints).some((bone) => bones.includes(bone)))
        ? [{ start: at(keys[0]!.time, start), end: at(keys.at(-1)!.time, end) }] : [];
    });
  });
}
