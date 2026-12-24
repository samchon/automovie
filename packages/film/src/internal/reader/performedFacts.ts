import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type {
  IAutoMovieFilmView,
  IAutoMovieVector3,
} from "@automovie/interface";

import { locateFrame } from "../camera/locateFrame";
import type { IFactReader } from "./IFactReader";
import { eventSubject } from "./eventSubject";

/** Measure facts in a sample of a performance. */
export function performedFacts(
  view: Pick<IAutoMovieFilmView, "performance" | "environment">,
): IFactReader {
  // @todo The performance reader gives no value of a channel by its address and
  // no shortest distance between two shapes. Once it gives both, `angle` reads
  // any channel, and a distance may name two shapes in place of two points.
  return {
    point(selector): IAutoMovieVector3 | string {
      if (selector.kind === "point") return selector.position;
      if (selector.kind === "feature") return locateFrame(view.performance, selector.frame, selector.offset) ??
        `"${selector.frame.performer}" has no ${selector.frame.type} "${[...selector.frame.path, ...(selector.frame.feature === undefined ? [] : [selector.frame.feature])].join("/")}".`;
      if (selector.kind === "node") return eventSubject(view, selector.id)?.position ??
        `"${selector.id}" is absent from the scene or names several objects.`;
      return `A place of the kind "${selector.kind}" cannot be measured.`;
    },
    angle(joint): number | string {
      const performer = eventSubject(view, joint.actor)?.performer;
      if (!performer)
        return `"${joint.actor}" is absent from the performance or names several performers.`;
      if (!performer.motion) return `"${joint.actor}" has no articulated pose.`;
      const posed = performer.motion.pose.joints.find((item): boolean => item.bone === joint.bone);
      if (!posed && !performer.frames.some((frame): boolean =>
        frame.type === "joint" && frame.path.length === 1 && frame.path[0] === joint.bone))
        return `"${joint.actor}" has no joint "${joint.bone}".`;
      // A pose omits an axis at rest, and the rest angle need not be zero.
      // A joint without an entry in the table rests at zero by its contract.
      // @todo `IAutoMovieBone` declares no rest angle. Once a joint declares its
      // own, the pose reader gives it and the table of the human is not read.
      return posed?.[joint.axis] ?? AutoMovieHumanoidRestFrame[joint.bone]?.[joint.axis]?.neutral ?? 0;
    },
  };
}
