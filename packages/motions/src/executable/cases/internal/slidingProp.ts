import { AutoMovieGeometryTransform } from "@automovie/geometry";
import type {
  IAutoMovieAffordance,
  IAutoMovieBody,
  IAutoMovieMotionPerformance,
  IAutoMoviePhysicalShape,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Each moving link carries both its collider and its contact sites. */
export function slidingProp(
  placement: Omit<IAutoMovieMotionPerformance.IProp, "subject" | "travels">,
  affordances: readonly IAutoMovieAffordance[],
  links: readonly {
    id: string;
    axis: IAutoMovieVector3;
    travel: number;
    start: number;
    body: IAutoMovieBody;
    shape: IAutoMoviePhysicalShape;
  }[],
  base?: { body: IAutoMovieBody; shapes: IAutoMoviePhysicalShape[] },
): IAutoMovieMotionPerformance.IProp {
  const { id, location } = placement;
  const rest = AutoMovieGeometryTransform.identity();
  return {
    ...placement,
    travels: Object.fromEntries(links.map((link) => [link.id, link.start])),
    subject: {
      type: "supplied-model", id, location,
      source: {
        type: "rig",
        entity: {
          profile: null,
          rig: {
            id,
            bones: [
              { bone: id, parent: null, rest, joint: { type: "fixed" } },
              ...links.map(({ id: bone, axis, travel }) => ({
                bone, parent: id, rest,
                joint: { type: "prismatic" as const, axis, limit: { type: "range" as const, min: 0, max: travel } },
              })),
            ],
          },
          bodies: [
            ...(base ? [{ link: id, ...base, parts: [] }] : []),
            ...links.map(({ id: link, body, shape }) => ({ link, body, shapes: [shape], parts: [] })),
          ],
          sites: affordances.map((affordance) => ({
            id: affordance.id, link: affordance.rides ?? id, affordance,
          })),
          slots: [], effectors: [],
        },
      },
    },
  };
}
