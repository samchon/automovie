import { AutoMovieGeometryTransform } from "@automovie/geometry";
import type {
  IAutoMovieAffordance,
  IAutoMovieBody,
  IAutoMovieMotionPerformance,
  IAutoMoviePhysicalShape,
} from "@automovie/interface";

/** A measured rigid item with its colliders and contact frames on one link. */
export function rigidCaptureProp(
  placement: Omit<IAutoMovieMotionPerformance.IProp, "subject">,
  model: string,
  body: IAutoMovieBody,
  shapes: IAutoMoviePhysicalShape[],
  sites: readonly IAutoMovieAffordance[],
): IAutoMovieMotionPerformance.IProp {
  const link = placement.id;
  return {
    ...placement,
    subject: {
      type: "supplied-model", id: model, location: placement.location,
      source: {
        type: "rig",
        entity: {
          profile: null,
          rig: {
            id: model,
            bones: [{
              bone: link, parent: null, joint: { type: "fixed" },
              rest: AutoMovieGeometryTransform.identity(),
            }],
          },
          bodies: [{ link, parts: [], shapes, body }],
          sites: sites.map((affordance) => ({ id: affordance.id, link, affordance })),
          slots: [], effectors: [],
        },
      },
    },
  };
}
