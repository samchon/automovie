import { AutoMovieGeometrySolidVector as Vector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanHairCranium } from "../hair-surface/IHumanHairCranium";
import type { IHumanHairHelix } from "./IHumanHairHelix";
import { clearHumanHairStep } from "./clearHumanHairStep";
import { transportHumanHairSide } from "./transportHumanHairSide";

/**
 * Wind one combed guide into the helix of its curl class.
 *
 * Ported from the curl of `generate_procedural_groom`
 * (src/charbaby/hair/procedural_corpus.py at 047e164d, MIT, Copyright (c) 2026
 * charbaby contributors): the helix turns in the plane across each segment,
 * from a zero root displacement that eases in over the first quarter, and every
 * wound point inside the head's shell moves out along its ray from the centre.
 * A segment that would still cross the skin, as at an ear, turns outside it.
 *
 * The source sets the plane by the last segment and picks its first axis from a
 * fixed direction, or from another where the two nearly align. The helix jumps
 * at that switch and where the hair lands on the head, which folded 1,016 times
 * over the 1,601 wavy guides of a 100 mm crop. Here the plane follows the mean
 * of the two directions at each point, as `make_sections` in any-hair's
 * native/src/card_geometry.cpp at 9279ff132f (Apache-2.0, Copyright 2026 DSH
 * Studio) does, and the smallest turn carries the first axis along the hair.
 *
 * @param cranium Head the guide stays outside.
 * @param points Combed axis, three numbers per point, metres.
 * @param helix Class helix.
 * @param phase Turn at the root, radians.
 * @param total Length of axis whose first quarter eases the helix in, metres.
 * @returns Wound points from root to tip, three numbers each.
 */
export function curlHumanHair(
  cranium: IHumanHairCranium,
  points: readonly number[],
  helix: IHumanHairHelix,
  phase: number,
  total: number,
): number[] {
  const gap: number = 0.025 * cranium.breadth;
  function at(index: number): AutoMovieVector3Tuple {
    return [points[3 * index]!, points[3 * index + 1]!, points[3 * index + 2]!];
  }
  const result: number[] = [...at(0)];
  let last: AutoMovieVector3Tuple = at(0);
  let arc: number = 0;
  let heading: AutoMovieVector3Tuple | undefined;
  let across: AutoMovieVector3Tuple = [0, 0, 0];
  for (let k: number = 1; k < points.length / 3; ++k) {
    const point: AutoMovieVector3Tuple = at(k);
    const segment: AutoMovieVector3Tuple = Vector.sub(point, at(k - 1));
    const coming: AutoMovieVector3Tuple | null = Vector.unit(segment);
    if (coming === null) throw new Error("A combed guide repeats a point.");
    const going: AutoMovieVector3Tuple | null = 3 * (k + 1) < points.length
      ? Vector.unit(Vector.sub(at(k + 1), point))
      : coming;
    const axis: AutoMovieVector3Tuple | null = going === null
      ? null
      : Vector.unit(Vector.combine([[1, coming], [1, going]]));
    if (axis === null) throw new Error("A combed guide has no direction.");
    const carried: AutoMovieVector3Tuple | null = heading === undefined
      ? Vector.unit(Vector.cross(axis, Math.abs(axis[0]) > 0.85 ? [0, 0, 1] : [1, 0, 0]))
      : transportHumanHairSide(across, heading, axis);
    if (carried === null) throw new Error("A combed guide turns straight back.");
    across = carried;
    heading = axis;
    arc += Vector.norm(segment);
    const rise: number = Math.min(1, 4 * arc / total);
    const radius: number = helix.radius * rise * rise * (3 - 2 * rise);
    const angle: number = 2 * Math.PI * arc / helix.pitch + phase;
    const wound: AutoMovieVector3Tuple = lift(Vector.combine([
      [1, point],
      [radius * Math.cos(angle), across],
      [radius * Math.sin(angle), Vector.cross(axis, across)],
    ]));
    last = clearHumanHairStep(
      cranium,
      last,
      wound,
      Vector.distance(last, wound),
      gap,
      0,
    );
    result.push(...last);
  }
  return result;

  /** Move a point inside the shell out along its ray from the head's centre. */
  function lift(point: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
    const ray: AutoMovieVector3Tuple = Vector.sub(point, cranium.centre);
    const outward: AutoMovieVector3Tuple | null = Vector.unit(ray);
    const skin: number | null = outward === null ? null : cranium.radius(outward);
    return outward === null || skin === null || Vector.norm(ray) >= skin + gap
      ? point
      : Vector.combine([[1, cranium.centre], [skin + gap, outward]]);
  }
}
