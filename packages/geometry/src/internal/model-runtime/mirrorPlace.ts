import type {
  IAutoMovieModelPlace,
  IAutoMovieModelPlaceSurface,
  IAutoMovieVector3,
} from "@automovie/interface";

import { identity } from "../rigid-transforms/transform/identity";
import type { IModelImage } from "./IModelImage";
import { mirrorAxis } from "./mirrorAxis";
import { mirrorFrame } from "./mirrorFrame";
import { mirrorHolds } from "./mirrorHolds";

/** Carry a finished site, including offsets of its laid surface, into the other hand. */
export function mirrorPlace<T extends IAutoMovieModelPlace>(
  source: T, id: string, { mirror }: IModelImage,
): T {
  const axis = mirrorAxis(source.frame, mirror.normal);
  const flip = <P extends { x: number; z: number }>(p: P): P => ({
    ...p,
    [axis]: 0 - p[axis],
  });
  const origin = identity();
  const normal: IAutoMovieVector3 = { x: 0, y: 0, z: 0, [axis]: 1 };
  const contact = (name: string): string => mirror.contacts.get(name) ?? name;
  function reflect(
    surface: IAutoMovieModelPlaceSurface,
  ): IAutoMovieModelPlaceSurface {
    const local = surface.frame && mirrorFrame(
      { ...origin, translation: surface.frame.position, rotation: surface.frame.rotation },
      { point: origin.translation, normal }, axis,
    );
    const frame = local
      ? { frame: { position: local.translation, rotation: local.rotation } }
      : {};
    if (surface.type === "patch")
      return { ...surface, ...frame, outline: surface.outline.map(flip).reverse() };
    if (surface.type === "line")
      return { ...surface, ...frame, points: surface.points.map(flip) };
    return { ...surface, ...frame };
  }
  return {
    ...source,
    id,
    frame: mirrorFrame(source.frame, mirror, axis),
    extent: source.extent?.map(flip) ?? null,
    ...(source.outline && { outline: source.outline.map(flip).reverse() }),
    ...(source.surface && { surface: reflect(source.surface) }),
    ...(source.gate && { gate: contact(source.gate) }),
    ...(source.rides && { rides: contact(source.rides) }),
    ...(source.holds && { holds: mirrorHolds(source.holds, axis) }),
    ...(source.materialPart && { materialPart: mirror.parts.get(source.materialPart) ?? source.materialPart }),
  };
}
