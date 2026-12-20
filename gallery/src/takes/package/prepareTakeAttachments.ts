import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMoviePerformanceReader } from "@automovie/interface";

import type { PlaygroundPerformance } from "../../playground/package/PlaygroundPerformance";
import type { SceneTrack } from "../../scenes/SceneTrack";

/** Keep exact custody boundaries independently of the packed frame clock. */
export function prepareTakeAttachments(
  performance: IAutoMoviePerformanceReader,
  figures: readonly PlaygroundPerformance.IFigure[],
  props: readonly string[],
): SceneTrack.IAttachment[] {
  return prepareTakeAttachments.read(performance, figures, props);
}

export namespace prepareTakeAttachments {
  /** Default reader; overridden only by scoped failure tests. */
  export function read(
    performance: IAutoMoviePerformanceReader,
    figures: readonly PlaygroundPerformance.IFigure[],
    props: readonly string[],
  ): SceneTrack.IAttachment[] {
    const out: SceneTrack.IAttachment[] = [];
    for (const [index, prop] of props.entries()) {
      const spans = performance.custody.filter((span) => span.prop === prop);
      if (spans.length === 0) continue;
      const sampleProp = (filmSecond: number): SceneTrack.ITransform => {
        const placed = performance.prop(prop, { filmSecond });
        if (!placed.success)
          throw new Error(placed.errors.map((error) => error.reason).join("\n"));
        return placed.value;
      };
      let prior: SceneTrack.IAttachment | undefined;
      for (const { carrier, interval: { start, end }, bone, moving } of spans) {
        if (bone === null) continue;
        const figure: number = figures.findIndex((entry) => entry.subject === carrier);
        if (figure === -1) continue;
        const bind = figures[figure]!.bones;
        if (bind === undefined) throw new Error(`Missing polygon bind on ${carrier}`);
        const slot: number = bind.findIndex((entry) => entry.bone === bone);
        if (slot === -1) throw new Error(`Missing display bone ${bone} on ${carrier}`);
        function local(time: number, world: SceneTrack.ITransform): SceneTrack.ITransform {
          // The displayed joint can be offset from the carrier's rig origin.
          // Undo the display reflection and invert the joint in one step.
          const sample = performance.read({ filmSecond: time });
          if (!sample.success)
            throw new Error(sample.errors.map((error) => error.reason).join("\n"));
          const polygon = sample.value.performers.find(({ id }) => id === carrier)?.polygon;
          const entry = polygon?.[slot];
          if (entry === undefined)
            throw new Error(`Missing polygon placement for ${carrier}.${bone} at ${time}`);
          const { position: p, rotation: q } = entry;
          const inverse = { x: q.z, y: q.y, z: q.x, w: q.w };
          return {
            position: AutoMovieGeometryQuaternion.rotateVector(
              inverse,
              AutoMovieGeometryVector3.subtract(world.position, { x: p.z, y: p.y, z: p.x }),
            ),
            rotation: AutoMovieGeometryQuaternion.multiply(inverse, world.rotation),
          };
        }
        const closed = prior?.end === start ? prior.released : sampleProp(start);
        const released = sampleProp(end);
        prior = {
          group: figures.length + index,
          figure,
          bone,
          reflected: true,
          start,
          end,
          closed,
          released,
          local: local(start, closed),
          ...(moving ? { final: local(end, released) } : {}),
        };
        out.push(prior);
      }
    }
    return out;
  }
}
