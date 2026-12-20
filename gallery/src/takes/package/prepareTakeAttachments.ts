import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieHumanCanonicalBody } from "@automovie/interface";
import type { AutoMovieMotionHumanPerformance } from "@automovie/motions";

import type { SceneTrack } from "../../scenes/SceneTrack";

/** Keep exact custody boundaries independently of the packed frame clock. */
export function prepareTakeAttachments(
  performance: AutoMovieMotionHumanPerformance,
  figures: readonly string[],
  props: readonly string[],
  displays: readonly IAutoMovieHumanCanonicalBody.IDisplay[],
): SceneTrack.IAttachment[] {
  const out: SceneTrack.IAttachment[] = [];
  for (const [index, prop] of props.entries()) {
    const spans = performance.propAttachments(prop);
    if (spans.length === 0) continue;
    const read = performance.prop(prop);
    let prior: SceneTrack.IAttachment | undefined;
    for (const { subject, start, end, bone, moving } of spans) {
      const figure: number = figures.indexOf(subject);
      if (figure === -1) continue;
      const display = displays[figure]!;
      const slot: number = display.bones.findIndex((entry) => entry.bone === bone);
      if (slot === -1) throw new Error(`Missing display bone ${bone} on ${subject}`);
      const pose = performance.pose(subject);
      function local(time: number, world: SceneTrack.ITransform): SceneTrack.ITransform {
        // The displayed joint can be offset from the carrier's rig origin.
        // Undo the display reflection and invert the joint in one step.
        const { position: p, rotation: q } = display.posed(pose(time))[slot]!;
        const inverse = { x: q.z, y: q.y, z: q.x, w: q.w };
        return {
          position: AutoMovieGeometryQuaternion.rotateVector(inverse,
            AutoMovieGeometryVector3.subtract(world.position, { x: p.z, y: p.y, z: p.x })),
          rotation: AutoMovieGeometryQuaternion.multiply(inverse, world.rotation),
        };
      }
      const closed = prior?.end === start ? prior.released : read(start);
      const released = read(end);
      prior = {
        group: figures.length + index, figure, bone, reflected: true, start, end, closed, released,
        local: local(start, closed),
        ...(moving ? { final: local(end, released) } : {}),
      };
      out.push(prior);
    }
  }
  return out;
}
