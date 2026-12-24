import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieError,
  IAutoMoviePerformanceReader,
  IAutoMovieResult,
} from "@automovie/interface";

import { PlaygroundConstraintRefusal } from "../../playground/package/PlaygroundConstraintRefusal";
import type { PlaygroundPerformance } from "../../playground/package/PlaygroundPerformance";
import type { SceneTrack } from "../../scenes/SceneTrack";

/**
 * Keep exact custody boundaries independently of the packed frame clock.
 *
 * @returns Every span that can be read, with the reason for each that cannot.
 */
export function prepareTakeAttachments(
  performance: IAutoMoviePerformanceReader,
  figures: readonly PlaygroundPerformance.IFigure[],
  props: readonly string[],
): IAutoMovieResult<SceneTrack.IAttachment[], IAutoMovieError> {
  return prepareTakeAttachments.read(performance, figures, props);
}

export namespace prepareTakeAttachments {
  /** Default reader; overridden only by scoped failure tests. */
  export function read(
    performance: IAutoMoviePerformanceReader,
    figures: readonly PlaygroundPerformance.IFigure[],
    props: readonly string[],
  ): IAutoMovieResult<SceneTrack.IAttachment[], IAutoMovieError> {
    const out: SceneTrack.IAttachment[] = [];
    const errors: IAutoMovieError[] = [];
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
        const bind = figures[figure]!.bones ?? [];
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
        const undrawn = (path: string, time: number): IAutoMovieError => ({
          ...PlaygroundConstraintRefusal.finding(
            prop, path, `${carrier}.${bone}`, `The displayed body of ${carrier} has no ${bone} to hold ${prop}.`,
            "Hold the prop with a bone that the body displays.",
          ),
          location: { subject: prop, filmTime: time },
        });
        if (slot === undefined) {
          errors.push(undrawn("custody.bone", start));
          prior = undefined;
          continue;
        }
        const local = (time: number, world: SceneTrack.ITransform | null): SceneTrack.ITransform | null => {
          if (world === null) return null;
          // The displayed joint can be offset from the carrier's rig origin.
          // Undo the display reflection and invert the joint in one step.
          const sample = performance.read({ filmSecond: time });
          if (!sample.success) {
            errors.push(...sample.errors);
            return null;
          }
          const entry = sample.value.performers.find(({ id }) => id === carrier)?.polygon?.[slot];
          if (entry === undefined) {
            errors.push(undrawn("custody.polygon", time));
            return null;
          }
          const { position: p, rotation: q } = entry;
          const inverse = { x: q.z, y: q.y, z: q.x, w: q.w };
          return {
            position: AutoMovieGeometryQuaternion.rotateVector(
              inverse,
              AutoMovieGeometryVector3.subtract(world.position, { x: p.z, y: p.y, z: p.x }),
            ),
            rotation: AutoMovieGeometryQuaternion.multiply(inverse, world.rotation),
          };
        };
        const placed = (time: number): SceneTrack.ITransform | null => {
          const result = performance.prop(prop, { filmSecond: time });
          if (!result.success) errors.push(...result.errors);
          return result.value;
        };
        const closed: SceneTrack.ITransform | null = prior?.end === start ? prior.released : placed(start);
        const released: SceneTrack.ITransform | null = placed(end);
        const opening: SceneTrack.ITransform | null = local(start, closed);
        const final: SceneTrack.ITransform | null = moving ? local(end, released) : null;
        // Without one of its ends the prop follows its own stored frames.
        if (closed === null || released === null || opening === null || (moving && final === null)) {
          prior = undefined;
          continue;
        }
        prior = {
          group: figures.length + index,
          figure,
          bone,
          reflected: true,
          start,
          end,
          closed,
          released,
          local: opening,
          ...(final === null ? {} : { final }),
        };
        out.push(prior);
      }
    }
    return errors.length === 0 ? { success: true, value: out } : { success: false, value: out, errors };
  }
}
