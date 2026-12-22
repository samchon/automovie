import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieError,
  IAutoMoviePerformanceReader,
  IAutoMovieResult,
} from "@automovie/interface";

import type { PlaygroundPerformance } from "../../playground/package/PlaygroundPerformance";
import type { SceneTrack } from "../../scenes/SceneTrack";

/** Keep exact custody boundaries independently of the packed frame clock. */
export function prepareTakeAttachments(
  performance: IAutoMoviePerformanceReader,
  figures: readonly PlaygroundPerformance.IFigure[],
  props: readonly string[],
): IAutoMovieResult<SceneTrack.IAttachment[], IAutoMovieError, null> {
  return prepareTakeAttachments.read(performance, figures, props);
}

export namespace prepareTakeAttachments {
  /** Default reader; overridden only by scoped failure tests. */
  export function read(
    performance: IAutoMoviePerformanceReader,
    figures: readonly PlaygroundPerformance.IFigure[],
    props: readonly string[],
  ): IAutoMovieResult<SceneTrack.IAttachment[], IAutoMovieError, null> {
    const out: SceneTrack.IAttachment[] = [];
    if (props.length === 0 || performance.custody.length === 0)
      return { success: true, value: out };
    const custodyByProp = new Map<string, IAutoMoviePerformanceReader["custody"][number][]>();
    for (let i: number = 0; i < performance.custody.length; ++i) {
      const span = performance.custody[i]!;
      let list = custodyByProp.get(span.prop);
      if (list === undefined) {
        list = [];
        custodyByProp.set(span.prop, list);
      }
      list.push(span);
    }
    const figureBySubject = new Map<string, number>();
    for (let i: number = 0; i < figures.length; ++i) {
      const subject: string = figures[i]!.subject;
      if (!figureBySubject.has(subject)) figureBySubject.set(subject, i);
    }
    const boneSlotsByFigure: (Map<string, number> | undefined)[] = new Array(figures.length);
    for (let index: number = 0; index < props.length; ++index) {
      const prop: string = props[index]!;
      const spans = custodyByProp.get(prop);
      if (spans === undefined) continue;
      let prior: SceneTrack.IAttachment | undefined;
      for (let s: number = 0; s < spans.length; ++s) {
        const { carrier, interval: { start, end }, bone, moving } = spans[s]!;
        if (bone === null) continue;
        const figure: number | undefined = figureBySubject.get(carrier);
        if (figure === undefined) continue;
        const bind = figures[figure]!.bones;
        if (bind === undefined) throw new Error(`Missing polygon bind on ${carrier}`);
        let boneSlots = boneSlotsByFigure[figure];
        if (boneSlots === undefined) {
          boneSlots = new Map<string, number>();
          for (let b: number = 0; b < bind.length; ++b) {
            const name: string = bind[b]!.bone;
            if (!boneSlots.has(name)) boneSlots.set(name, b);
          }
          boneSlotsByFigure[figure] = boneSlots;
        }
        const slot: number | undefined = boneSlots.get(bone);
        if (slot === undefined) throw new Error(`Missing display bone ${bone} on ${carrier}`);
        function local(
          time: number,
          world: SceneTrack.ITransform,
        ): IAutoMovieResult<SceneTrack.ITransform, IAutoMovieError, null> {
          // The displayed joint can be offset from the carrier's rig origin.
          // Undo the display reflection and invert the joint in one step.
          const sample = performance.read({ filmSecond: time });
          if (!sample.success)
            return { success: false, value: null, errors: sample.errors };
          const polygon = sample.value.performers.find(({ id }) => id === carrier)?.polygon;
          const entry = polygon?.[slot!];
          if (entry === undefined)
            throw new Error(`Missing polygon placement for ${carrier}.${bone} at ${time}`);
          const { position: p, rotation: q } = entry;
          const inverse = { x: q.z, y: q.y, z: q.x, w: q.w };
          return {
            success: true,
            value: {
              position: AutoMovieGeometryQuaternion.rotateVector(
                inverse,
                AutoMovieGeometryVector3.subtract(world.position, { x: p.z, y: p.y, z: p.x }),
              ),
              rotation: AutoMovieGeometryQuaternion.multiply(inverse, world.rotation),
            },
          };
        }
        let closed: SceneTrack.ITransform;
        if (prior?.end === start) closed = prior.released;
        else {
          const placed = performance.prop(prop, { filmSecond: start });
          if (!placed.success)
            return { success: false, value: null, errors: placed.errors };
          closed = placed.value;
        }
        const releasedResult = performance.prop(prop, { filmSecond: end });
        if (!releasedResult.success)
          return { success: false, value: null, errors: releasedResult.errors };
        const released: SceneTrack.ITransform = releasedResult.value;
        const localStart = local(start, closed);
        if (!localStart.success) return localStart;
        const localEnd = moving ? local(end, released) : undefined;
        if (localEnd !== undefined && !localEnd.success) return localEnd;
        prior = {
          group: figures.length + index,
          figure,
          bone,
          reflected: true,
          start,
          end,
          closed,
          released,
          local: localStart.value,
          ...(localEnd === undefined ? {} : { final: localEnd.value }),
        };
        out.push(prior);
      }
    }
    return { success: true, value: out };
  }
}
