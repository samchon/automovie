import { AutoMovieEngineVector3, AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieMotionHumanProp, IAutoMovieMotionHumanKickboxingRing, IAutoMovieAffordance, IAutoMovieMotionHumanRefusal, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

import type { OfProp } from "./OfProp";
import { prepareCorner as kickboxingRingPrepareCorner } from "./prepareCorner";
import { POSTS as KICKBOXING_RING_POSTS } from "./POSTS";

/**
 * The ring a placed prop is.
 * Parameter prop: The ring's prop.
 * Returns: Its centre on the canvas, its size between the ropes and its
 * heading.
 * When the prop declares no canvas, a top rope or a
 * corner post, its ropes stand no square apart, or a post stands off its
 * corner.
 */
export function readRing(
  prop: Pick<IAutoMovieMotionHumanProp, OfProp>,
): IAutoMovieMotionHumanKickboxingRing.IRing {
  const affordances: readonly IAutoMovieAffordance[] = prop.affordances ?? [];
  function refuse(reason: string): IAutoMovieMotionHumanRefusal {
    return new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "ring",
      value: prop.subject,
      feasible: {
        kind: "alternatives",
        values: affordances.map((a: IAutoMovieAffordance): string => a.id),
      },
      reason,
      fix: "name a ring whose canvas, top ropes and corner posts its contacts declare, as AutoMovieArchetypeRing.create does",
    });
  }
  function at(id: string): IAutoMovieVector3 {
    const found: IAutoMovieAffordance | undefined = affordances.find(
      (a: IAutoMovieAffordance): boolean => a.id === id,
    );
    if (found === undefined) throw refuse(`${prop.subject} declares no ${id}`);
    return AutoMovieEngineVector3.add(
      prop.frame.position,
      AutoMovieEngineQuaternion.rotateVector(
        prop.frame.rotation,
        found.frame.translation,
      ),
    );
  }
  const canvas: IAutoMovieVector3 = at("canvas");
  function across(a: string, b: string): number {
    const d: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(at(a), at(b));
    return Math.hypot(d.x, d.z);
  }
  const size: number = across("northRope", "southRope");
  if (Math.abs(across("eastRope", "westRope") - size) > 1e-3)
    throw refuse(
      `${prop.subject}'s ropes stand ${size.toFixed(3)} m apart one way and ${across("eastRope", "westRope").toFixed(3)} m the other, no square`,
    );
  const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    prop.frame.rotation,
    { x: 0, y: 0, z: 1 },
  );
  const ring: IAutoMovieMotionHumanKickboxingRing.IRing = {
    centre: canvas,
    size,
    yaw: (Math.atan2(forward.x, forward.z) * 180) / Math.PI,
  };
  const cornerOf: ReturnType<typeof kickboxingRingPrepareCorner> =
    kickboxingRingPrepareCorner(ring);
  for (const [name, id] of Object.entries(KICKBOXING_RING_POSTS) as [
    IAutoMovieMotionHumanKickboxingRing.Corner,
    string,
  ][]) {
    const post: IAutoMovieVector3 = at(id);
    const foot: IAutoMovieVector3 = cornerOf(name);
    if (Math.hypot(post.x - foot.x, post.z - foot.z) > 1e-3)
      throw refuse(
        `${prop.subject}'s ${id} stands off the ${name} corner its ropes put it at`,
      );
  }
  return ring;
}
