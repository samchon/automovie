import type { IAutoMovieResolvedBody } from "@automovie/interface";
import type { AutoMoviePhysicsInfluencePreparing } from "@automovie/physics";

/**
 * List the link indices of each asked body that at least one prepared law actually reads.
 *
 * Forces, impulses, and ties only read the links referenced in their frames. Fields act on
 * every link of each reached body, while fluids act only on links that carry solids (plus any
 * link referenced by the surface frame). Links outside the returned list need no tracking.
 */
export function usedLinksOfLaws(
  laws: readonly AutoMoviePhysicsInfluencePreparing.ILaw[],
  bodies: readonly IAutoMovieResolvedBody[],
  group: readonly number[],
): ReadonlyMap<number, readonly number[]> {
  const allowed: ReadonlySet<number> = new Set(group);
  const picked: Map<number, Set<number>> = new Map();
  const mark = (body: number, link: number): void => {
    if (!allowed.has(body)) return;
    let own: Set<number> | undefined = picked.get(body);
    if (own === undefined) {
      own = new Set();
      picked.set(body, own);
    }
    own.add(link);
  };
  const markAll = (body: number, solidsOnly: boolean): void => {
    if (!allowed.has(body)) return;
    const { rig } = bodies[body]!;
    if (!solidsOnly) {
      for (let link: number = 0; link < rig.links.length; ++link) mark(body, link);
      return;
    }
    const solidIds: Set<string> = new Set();
    for (const one of rig.rig.links)
      if (one.solids.length > 0) solidIds.add(one.id);
    for (let link: number = 0; link < rig.links.length; ++link)
      if (solidIds.has(rig.links[link]!.id)) mark(body, link);
  };
  const visitFrame = (frame: AutoMoviePhysicsInfluencePreparing.IFrame): void => {
    if (frame.type === "link") {
      mark(frame.body, frame.link);
      return;
    }
    if (frame.type === "made")
      for (const member of frame.members) visitFrame(member.frame);
  };
  const visitOn = (
    law: AutoMoviePhysicsInfluencePreparing.ILaw.IOn,
    solidsOnly: boolean,
  ): void => {
    if (law.only === undefined) {
      for (const body of law.on) markAll(body, solidsOnly);
      return;
    }
    for (const reached of law.only) {
      if (!allowed.has(reached.body)) continue;
      if (reached.link === null) markAll(reached.body, solidsOnly);
      else mark(reached.body, reached.link);
    }
  };
  for (const law of laws) {
    switch (law.type) {
      case "force":
      case "impulse":
        visitFrame(law.at);
        visitFrame(law.in);
        break;
      case "tie":
        visitFrame(law.a);
        visitFrame(law.b);
        for (const over of law.over) visitFrame(over);
        break;
      case "field":
        visitFrame(law.in);
        visitOn(law, false);
        break;
      case "fluid":
        visitFrame(law.surface);
        visitOn(law, true);
        break;
    }
  }
  const result: Map<number, readonly number[]> = new Map();
  for (const [body, set] of picked)
    result.set(body, [...set].sort((a, b) => a - b));
  return result;
}
