import type {
  IAutoMovieFilmView,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { AutoMovieKinematicsStagedNaming } from "../../services/AutoMovieKinematicsStagedNaming";
import { linkFrame } from "./linkFrame";

/** Lay the numbers of a staged sample out by the names of each rig. */
export function nameStagedBodies(
  { motion, sample }: IAutoMovieFilmView.IStaged,
): Record<string, AutoMovieKinematicsStagedNaming.IBody | null> {
  const result: Record<string, AutoMovieKinematicsStagedNaming.IBody | null> = {};
  for (const [body, { id, rig }] of motion.bodies.entries()) {
    const state = sample.bodies[body]!;
    if (state.type === "absent") {
      setName(result, id, null);
      continue;
    }
    const links: Record<string, IAutoMovieRigidTransform> = {};
    for (const [i, link] of rig.links.entries()) setName(links, link.id, linkFrame(state, i));
    const loose: Record<string, AutoMovieKinematicsStagedNaming.ILoose> = {};
    for (const [i, part] of (rig.rig.loose ?? []).entries())
      if (part.type !== "joints") setName(loose, part.id, enclose(state.loose[i]!));
    setName(result, id, {
      links,
      coordinates: rig.coordinates.map(({ of, axis, unit }, i) => ({ of, axis, unit, value: state.values[i]! })),
      loose,
    });
  }
  return result;
}

function setName<T>(record: Record<string, T>, name: string, value: T): void {
  if (name === "__proto__")
    Object.defineProperty(record, name, { value, enumerable: true, writable: true, configurable: true });
  else record[name] = value;
}

/** The box along the axes of the world around points of three numbers each. */
function enclose(points: Float32Array): AutoMovieKinematicsStagedNaming.ILoose {
  if (points.length < 3)
    return {
      points: 0,
      min: { x: 0, y: 0, z: 0 },
      max: { x: 0, y: 0, z: 0 },
    };
  const min = { x: Infinity, y: Infinity, z: Infinity };
  const max = { x: -Infinity, y: -Infinity, z: -Infinity };
  for (let at = 0; at + 2 < points.length; at += 3) {
    const x = points[at]!;
    const y = points[at + 1]!;
    const z = points[at + 2]!;
    if (x < min.x) min.x = x;
    if (y < min.y) min.y = y;
    if (z < min.z) min.z = z;
    if (x > max.x) max.x = x;
    if (y > max.y) max.y = y;
    if (z > max.z) max.z = z;
  }
  return { points: Math.floor(points.length / 3), min, max };
}
