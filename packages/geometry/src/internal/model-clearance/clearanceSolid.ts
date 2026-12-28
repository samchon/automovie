import type {
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IModelForm } from "../model-form/IModelForm";
import { compose, of } from "../rigid-transforms/transform";
import type { ISeparationCore } from "../shape-separation/ISeparationCore";
import { prepareSeparationCore } from "../shape-separation/prepareSeparationCore";
import type { IClearanceSolid } from "./IClearanceSolid";

export function clearanceSolid(
  name: string, placement: IAutoMovieTransform, form: Pick<IModelForm, "solid" | "frame">,
): IClearanceSolid {
  const { solid } = form;
  if (!solid)
    throw new RangeError(`Clearance requires a convex solid on ${name}`);
  const ps = placement.scale;
  const fs = form.frame.scale;
  if (
    ps.x !== 1 ||
    ps.y !== 1 ||
    ps.z !== 1 ||
    fs.x !== 1 ||
    fs.y !== 1 ||
    fs.z !== 1
  )
    throw new RangeError(`Clearance requires a rigid placement on ${name}`);
  const { translation: position, rotation }: IAutoMovieTransform = compose(
    compose(placement, form.frame),
    of(solid.transform.position, solid.transform.rotation),
  );
  const core: ISeparationCore = prepareSeparationCore({
    ...solid,
    transform: { position, rotation },
  });
  const { vertices, radius } = core;
  let minX: number = Infinity;
  let minY: number = Infinity;
  let minZ: number = Infinity;
  let maxX: number = -Infinity;
  let maxY: number = -Infinity;
  let maxZ: number = -Infinity;
  for (let at: number = 0; at < vertices.length; at += 3) {
    const vx: number = vertices[at]!;
    const vy: number = vertices[at + 1]!;
    const vz: number = vertices[at + 2]!;
    const lx: number = vx - radius;
    const ly: number = vy - radius;
    const lz: number = vz - radius;
    const hx: number = vx + radius;
    const hy: number = vy + radius;
    const hz: number = vz + radius;
    if (lx < minX) minX = lx;
    if (ly < minY) minY = ly;
    if (lz < minZ) minZ = lz;
    if (hx > maxX) maxX = hx;
    if (hy > maxY) maxY = hy;
    if (hz > maxZ) maxZ = hz;
  }
  const min: IAutoMovieVector3 = { x: minX, y: minY, z: minZ };
  const max: IAutoMovieVector3 = { x: maxX, y: maxY, z: maxZ };
  return { core, min, max };
}
