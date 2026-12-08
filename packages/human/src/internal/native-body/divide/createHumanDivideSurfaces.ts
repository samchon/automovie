import { AutoMovieEngineSolidVector } from "@automovie/engine";

import type { AutoMovieHumanF1Divide } from "../../../generation/AutoMovieHumanF1Divide";
import type { IHumanDivideReachParams } from "./IHumanDivideReachParams";

/**
 * Construct every anatomical dividing surface for one bilateral side of a
 * figure from joint centres, landmarked port surfaces, and injectable reach
 * distances.
 *
 * Mathematical / geometric basis (`Derived` from planar half-spaces and
 * capsule-tube membership):
 * - Landmarked ports (`armscye`, `mammary`, `ear.root`, `thumb.root`) partition
 *   points inside the union of a joint-centred ball (`distance(p, centre) < reach`)
 *   and a piecewise-linear ray-extended capsule around the child's path
 *   (`polylineDistance(p, path) < tube`).
 * - Joint planes (`wrist`, `heads.<row>`, `web.<a>.<b>`, `hip`, `crotch`) are
 *   oriented Euclidean half-spaces `dot(p - anchor, unit(normal))` bounded to
 *   their caller-supplied anatomical reach radii (`IHumanDivideReachParams`).
 *
 * @param input Joint centres, part labels, end planes, and landmarked surfaces.
 * @param reaches Injectable reach radii (mm) for planar partitions.
 * @returns Ordered list of dividing surfaces for the supplied side.
 * @evidence contracts/development/implementation.md#principled-implementation Each plane is an oriented half-space from joint centres and each landmarked divider uses ball-plus-capsule membership; reach radii are injected rather than hardcoded.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure One flat surface list built with shared planar and row-web helpers.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts No specimen-specific reach constant is embedded; zero-length normals or non-positive reaches are refused.
 * @evidence contracts/development/implementation.md#efficient-algorithms Constant work per dividing surface and linear in path segments for capsule distance.
 * @evidence contracts/development/implementation.md#reuse-equivalent-work Landmarked port surfaces are reused directly from the caller without recomputation.
 * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Each surface closure retains only its anchor, unit normal, or borrowed landmarked descriptor.
 * @evidence contracts/development/common.md#meaningful-documentation Documents the geometric half-space and capsule-tube partition rules and parameter basis.
 */
export function createHumanDivideSurfaces(
  input: AutoMovieHumanF1Divide.IInput,
  reaches: IHumanDivideReachParams,
): AutoMovieHumanF1Divide.ISurface[] {
  if (
    !(reaches.rowMm > 0) ||
    !(reaches.webMm > 0) ||
    !(reaches.hipMm > 0) ||
    !(reaches.crotchMm > 0)
  ) {
    throw new Error("divide: every planar reach must be positive");
  }
  const parts: AutoMovieHumanF1Divide.IInputParts = input.parts;

  function tubed(
    p: AutoMovieHumanF1Divide.V,
    path: readonly AutoMovieHumanF1Divide.V[],
  ): number {
    let least: number = Infinity;
    for (let i: number = 0; i + 1 < path.length; ++i) {
      const a: AutoMovieHumanF1Divide.V = path[i]!;
      const e: AutoMovieHumanF1Divide.V = AutoMovieEngineSolidVector.sub(
        path[i + 1]!,
        a,
      );
      const ee: number = AutoMovieEngineSolidVector.dot(e, e);
      const t: number = Math.max(
        0,
        Math.min(
          i + 2 === path.length ? Infinity : 1,
          AutoMovieEngineSolidVector.dot(
            AutoMovieEngineSolidVector.sub(p, a),
            e,
          ) / (ee || 1),
        ),
      );
      least = Math.min(
        least,
        Math.hypot(
          p[0] - a[0] - t * e[0],
          p[1] - a[1] - t * e[1],
          p[2] - a[2] - t * e[2],
        ),
      );
    }
    return least;
  }

  function landmarked(
    name: string,
    group: string,
    near: string[],
    surface: AutoMovieHumanF1Divide.ILandmarked,
  ): AutoMovieHumanF1Divide.ISurface {
    return {
      name,
      group,
      near,
      far: [surface.part],
      side: surface.side,
      within: (p: AutoMovieHumanF1Divide.V): boolean =>
        AutoMovieEngineSolidVector.distance(p, surface.centre) <
          surface.reach || tubed(p, surface.path) < surface.tube,
      anchor: surface.centre,
      reach: surface.reach,
    };
  }

  const out: AutoMovieHumanF1Divide.ISurface[] = [
    landmarked("armscye", "shoulder", [parts.trunk], input.armscye),
  ];
  if (input.mammary !== undefined) {
    out.push(landmarked("mammary", "chest", [parts.trunk], input.mammary));
  }
  if (input.ear !== undefined) {
    out.push(landmarked("ear.root", "ear", [parts.trunk], input.ear));
  }

  out.push({
    name: "wrist",
    group: "hand",
    near: [parts.arm],
    far: [parts.hand],
    side: plane(input.ends.wrist.point, input.ends.wrist.normal),
    anchor: input.ends.wrist.point,
    reach: reaches.rowMm,
  });
  out.push(
    landmarked(
      "thumb.root",
      "hand",
      [
        parts.hand,
        ...input.fingers.map((d: AutoMovieHumanF1Divide.IDigit): string => d.part),
      ],
      input.thumb,
    ),
  );

  function row(
    digits: readonly AutoMovieHumanF1Divide.IDigit[],
    parent: string,
    end: AutoMovieHumanF1Divide.IEnd,
    up: AutoMovieHumanF1Divide.V,
    label: string,
  ): void {
    const axes: AutoMovieHumanF1Divide.V[] = digits.map(
      (d: AutoMovieHumanF1Divide.IDigit): AutoMovieHumanF1Divide.V =>
        unit(AutoMovieEngineSolidVector.sub(d.second, d.first)),
    );
    out.push({
      name: "heads." + label,
      group: label,
      near: [parent],
      far: digits.map((d: AutoMovieHumanF1Divide.IDigit): string => d.part),
      side: plane(end.point, end.normal),
      anchor: end.point,
      reach: reaches.rowMm,
    });
    for (let i: number = 0; i + 1 < digits.length; ++i) {
      const a: AutoMovieHumanF1Divide.IDigit = digits[i]!;
      const b: AutoMovieHumanF1Divide.IDigit = digits[i + 1]!;
      const centre: AutoMovieHumanF1Divide.V = middle(a.first, b.first);
      out.push({
        name: `web.${a.part}.${b.part}`,
        group: label,
        near: [a.part],
        far: [b.part],
        side: plane(
          centre,
          toward(
            AutoMovieEngineSolidVector.cross(
              unit(AutoMovieEngineSolidVector.add(axes[i]!, axes[i + 1]!)),
              up,
            ),
            AutoMovieEngineSolidVector.sub(b.first, a.first),
          ),
        ),
        anchor: centre,
        reach: reaches.webMm,
      });
    }
  }

  row(
    input.fingers,
    parts.hand,
    input.ends.hand,
    unit(
      AutoMovieEngineSolidVector.cross(
        AutoMovieEngineSolidVector.sub(input.fingers.at(-1)!.first, input.wrist),
        AutoMovieEngineSolidVector.sub(input.fingers[0]!.first, input.wrist),
      ),
    ),
    "hand",
  );
  row(input.toes, parts.leg, input.ends.foot, input.sole, "foot");

  const level: number = (input.hip[1] + input.foot) / 2;
  out.push({
    name: "hip",
    group: "hip",
    near: [parts.trunk],
    far: [parts.leg],
    side: plane([0, level, 0], [0, -1, 0]),
    anchor: [0, level, input.hip[2]],
    reach: reaches.hipMm,
  });
  out.push({
    name: "crotch",
    group: "hip",
    near: [parts.twin],
    far: [parts.leg],
    side: plane([0, 0, 0], [0, 0, 1]),
    anchor: [0, input.foot, 0],
    reach: reaches.crotchMm,
  });
  return out;
}

function unit(a: AutoMovieHumanF1Divide.V): AutoMovieHumanF1Divide.V {
  const u: AutoMovieHumanF1Divide.V | null = AutoMovieEngineSolidVector.unit(a);
  if (u === null) throw new Error("divide: a direction has no length");
  return u;
}

function middle(
  a: AutoMovieHumanF1Divide.V,
  b: AutoMovieHumanF1Divide.V,
): AutoMovieHumanF1Divide.V {
  return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
}

function plane(
  point: AutoMovieHumanF1Divide.V,
  normal: AutoMovieHumanF1Divide.V,
): (p: AutoMovieHumanF1Divide.V) => number {
  const n: AutoMovieHumanF1Divide.V = unit(normal);
  return (p: AutoMovieHumanF1Divide.V): number =>
    AutoMovieEngineSolidVector.dot(
      AutoMovieEngineSolidVector.sub(p, point),
      n,
    );
}

function toward(
  normal: AutoMovieHumanF1Divide.V,
  direction: AutoMovieHumanF1Divide.V,
): AutoMovieHumanF1Divide.V {
  return AutoMovieEngineSolidVector.dot(normal, direction) > 0
    ? normal
    : [-normal[0], -normal[1], -normal[2]];
}
