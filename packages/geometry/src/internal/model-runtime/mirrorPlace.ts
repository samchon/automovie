import type { IAutoMovieModelPlace } from "@automovie/interface";

import type { IModelImage } from "./IModelImage";
import { mirrorAxis } from "./mirrorAxis";
import { mirrorFrame } from "./mirrorFrame";
import { mirrorHolds } from "./mirrorHolds";
import { mirrorPlaceSurface } from "./mirrorPlaceSurface";

/** Carry a finished site, including offsets of its laid surface, into the other hand. */
export function mirrorPlace<T extends IAutoMovieModelPlace>(
  source: T, id: string, { mirror }: IModelImage,
): T {
  const axis = mirrorAxis(source.frame, mirror.normal);
  const flip = <P extends { x: number; z: number }>(p: P): P => ({
    ...p,
    [axis]: 0 - p[axis],
  });
  const contact = (name: string): string => mirror.contacts.get(name) ?? name;
  return {
    ...source,
    id,
    frame: mirrorFrame(source.frame, mirror, axis),
    extent: source.extent?.map(flip) ?? null,
    ...(source.outline && { outline: source.outline.map(flip).reverse() }),
    ...(source.surface && { surface: mirrorPlaceSurface(source.surface, axis) }),
    ...(source.gate && { gate: contact(source.gate) }),
    ...(source.rides && { rides: contact(source.rides) }),
    ...(source.holds && { holds: mirrorHolds(source.holds, axis) }),
    ...(source.materialPart && { materialPart: mirror.parts.get(source.materialPart) ?? source.materialPart }),
  };
}
