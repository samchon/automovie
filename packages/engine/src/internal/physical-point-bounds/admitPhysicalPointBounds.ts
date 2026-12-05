import type {
  IAutoMoviePhysicalPointBound,
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalSegment,
  IAutoMoviePhysicalShape,
} from "@automovie/interface";

import { isPhysicalActuatorChain } from "../physical-contact-targets/isPhysicalActuatorChain";
import type { ITaggedPhysicalPointReference } from "./ITaggedPhysicalPointReference";
import { tagPhysicalPointReference } from "./tagPhysicalPointReference";

/** Admit ordered point bounds against their body, bone, collider and actuator chain. */
export function admitPhysicalPointBounds(
  profiles: Readonly<Record<string, IAutoMoviePhysicalProfile>>,
  body: string,
  bounds: readonly IAutoMoviePhysicalPointBound[],
  ids: string[],
): void {
  /*
   * Admit candidate-relative point intervals without inventing anatomy, axes or a
   * goal point.
   */
  if (bounds.length > 256) throw new Error("Invalid point relationship budget");
  const profile: IAutoMoviePhysicalProfile | undefined = Object.hasOwn(
    profiles,
    body,
  )
    ? profiles[body]
    : undefined;
  for (const bound of bounds) {
    const point: ITaggedPhysicalPointReference = tagPhysicalPointReference(
      bound.reference,
    );
    const reference: IAutoMoviePhysicalProfile | undefined = Object.hasOwn(
      profiles,
      point.body,
    )
      ? profiles[point.body]
      : undefined;
    if (
      !profile ||
      !bound.id.trim() ||
      ids.includes(bound.id) ||
      (point.type === "shape" &&
        !reference?.segments.some(
          (segment: IAutoMoviePhysicalSegment): boolean =>
            segment.bone === point.bone &&
            segment.shapes.some(
              (shape: IAutoMoviePhysicalShape): boolean =>
                shape.id === point.shape,
            ),
        )) ||
      !reference?.segments.some(
        (segment: IAutoMoviePhysicalSegment): boolean =>
          segment.bone === point.bone,
      ) ||
      !isPhysicalActuatorChain(profile, bound.chain, bound.source.bone) ||
      Math.abs(Math.hypot(bound.axis.x, bound.axis.y, bound.axis.z) - 1) >
        1e-6 ||
      (bound.minimum === undefined && bound.maximum === undefined) ||
      (bound.minimum ?? -Infinity) > (bound.maximum ?? Infinity) ||
      bound.iterations < 1 ||
      bound.iterations > 32 ||
      bound.tolerance <= 0
    )
      throw new Error("Invalid physical point relationship");
    ids.push(bound.id);
  }
}
