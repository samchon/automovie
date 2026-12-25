import type {
  IAutoMovieCompilerModelProvider,
  IAutoMovieModelPlace,
  IAutoMovieTransform,
} from "@automovie/interface";

import { admitRigidTransform } from "../articulated-rig/admitRigidTransform";
import { compose } from "../rigid-transforms/transform/compose";
import { facing } from "../rigid-transforms/transform/facing";
import { cross } from "../vectors/vector3";
import type { IModelMount } from "./IModelMount";

/** Resolve just the selected ancestry. Supplied affordance frames already include their carriers. */
export function mountFrame(
  { id, target, frame }: Pick<IModelMount.IPlan, "id" | "target" | "frame">,
  bones: readonly (({ bone: string } | { id: string }) & {
    parent: string | null; rest: IAutoMovieTransform;
  })[],
  sites: readonly IAutoMovieModelPlace[],
  surface?: IAutoMovieCompilerModelProvider.ISite,
): IAutoMovieTransform {
  const local = rigid(frame);
  if (target === "site" && !surface) {
    const matches = sites.filter((site) => site.id === id);
    if (matches.length !== 1)
      throw new RangeError(`Missing or ambiguous wearer site ${id}`);
    return rigid(compose(rigid(matches[0]!.frame), local));
  }
  const byName = new Map<string, { parent: string | null; rest: IAutoMovieTransform }>();
  for (const row of bones) {
    const name = "bone" in row ? row.bone : row.id;
    if (byName.has(name))
      throw new RangeError(`Duplicate wearer joint ${name}`);
    byName.set(name, row);
  }
  let result = surface
    ? compose(
        facing(
          surface.point,
          surface.normal,
          cross(surface.normal, surface.forward),
        ),
        local,
      )
    : local;
  let name: string | null = surface?.bone ?? id;
  while (name !== null) {
    const row = byName.get(name);
    if (!row) throw new RangeError(`Missing or cyclic wearer joint ${name}`);
    byName.delete(name);
    result = compose(rigid(row.rest), result);
    name = row.parent;
  }
  return rigid(result);

  function rigid(value: IAutoMovieTransform): IAutoMovieTransform {
    // Composed bone chain translations can overflow to Infinity.
    if (Math.abs(value.translation.x) === Infinity || Math.abs(value.translation.y) === Infinity ||
      Math.abs(value.translation.z) === Infinity || Math.abs(value.rotation.x) === Infinity ||
      Math.abs(value.rotation.y) === Infinity || Math.abs(value.rotation.z) === Infinity ||
      Math.abs(value.rotation.w) === Infinity)
      throw new RangeError("A rigid attachment needs finite coordinates");
    return admitRigidTransform(value);
  }
}
