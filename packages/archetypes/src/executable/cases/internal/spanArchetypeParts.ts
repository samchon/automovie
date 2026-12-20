import {
  AutoMovieGeometryPhysics,
  AutoMovieGeometryTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieMesh,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetype } from "../../../models/core/AutoMovieArchetype";
import { meshArchetypePart } from "./meshArchetypePart";
import { selectArchetypeParts } from "./selectArchetypeParts";

/**
 * The interval some parts cover along a direction.
 *
 * A solid part is measured by its collider, which keeps a round part round, and
 * a drawn one by its vertices.
 *
 * @param parts The parts measured together, or `null` for the whole model.
 * @param along A unit direction.
 * @returns The lowest and highest projections, metres.
 */
export function spanArchetypeParts(
  model: AutoMovieArchetype,
  parts: readonly string[] | null,
  along: IAutoMovieVector3,
): readonly [number, number] {
  const identity: IAutoMovieTransform = AutoMovieGeometryTransform.identity();
  const origin: IAutoMovieRigidTransform = {
    position: identity.translation,
    rotation: identity.rotation,
  };
  const shapes: IAutoMoviePhysicalShape[] = model.shapes();
  let low: number = Infinity;
  let high: number = -Infinity;
  function cover(from: number, to: number): void {
    low = Math.min(low, from);
    high = Math.max(high, to);
  }
  for (const part of selectArchetypeParts(model, parts)) {
    const own: IAutoMoviePhysicalShape[] = shapes.filter(
      (shape: IAutoMoviePhysicalShape): boolean => shape.id === part.id,
    );
    for (const shape of own)
      cover(
        ...AutoMovieGeometryPhysics.preparePhysicalShapeSpan(shape)(origin, along),
      );
    if (own.length !== 0) continue;
    const { positions }: IAutoMovieMesh = meshArchetypePart(part);
    for (let i: number = 0; i < positions.length; i += 3) {
      const reach: number = AutoMovieGeometryVector3.dot(along, {
        x: positions[i]!,
        y: positions[i + 1]!,
        z: positions[i + 2]!,
      });
      cover(reach, reach);
    }
  }
  return [low, high];
}
