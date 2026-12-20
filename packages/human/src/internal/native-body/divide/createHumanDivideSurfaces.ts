import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { IHumanDivide } from "./IHumanDivide";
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
 */
export function createHumanDivideSurfaces(
  input: IHumanDivide.IInput,
  reaches: IHumanDivideReachParams,
): IHumanDivide.ISurface[] {
  if (
    !(reaches.rowMm > 0) ||
    !(reaches.webMm > 0) ||
    !(reaches.hipMm > 0) ||
    !(reaches.crotchMm > 0)
  ) {
    throw new Error("divide: every planar reach must be positive");
  }
  const parts: IHumanDivide.IInputParts = input.parts;

  function tubed(
    p: IHumanDivide.V,
    path: readonly IHumanDivide.V[],
  ): number {
    let least: number = Infinity;
    for (let i: number = 0; i + 1 < path.length; ++i) {
      const a: IHumanDivide.V = path[i]!;
      const e: IHumanDivide.V = AutoMovieGeometrySolidVector.sub(path[i + 1]!, a);
      const ee: number = AutoMovieGeometrySolidVector.dot(e, e);
      const t: number = Math.max(
        0,
        Math.min(
          i + 2 === path.length ? Infinity : 1,
          AutoMovieGeometrySolidVector.dot(
            AutoMovieGeometrySolidVector.sub(p, a),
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
    surface: IHumanDivide.ILandmarked,
  ): IHumanDivide.ISurface {
    return {
      name,
      group,
      near,
      far: [surface.part],
      side: surface.side,
      within: (p: IHumanDivide.V): boolean =>
        AutoMovieGeometrySolidVector.distance(p, surface.centre) <
          surface.reach || tubed(p, surface.path) < surface.tube,
      anchor: surface.centre,
      reach: surface.reach,
    };
  }

  const out: IHumanDivide.ISurface[] = [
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
        ...input.fingers.map((d: IHumanDivide.IDigit): string => d.part),
      ],
      input.thumb,
    ),
  );

  function row(
    digits: readonly IHumanDivide.IDigit[],
    parent: string,
    end: IHumanDivide.IEnd,
    up: IHumanDivide.V,
    label: string,
  ): void {
    const axes: IHumanDivide.V[] = digits.map(
      (d: IHumanDivide.IDigit): IHumanDivide.V =>
        unit(AutoMovieGeometrySolidVector.sub(d.second, d.first)),
    );
    out.push({
      name: "heads." + label,
      group: label,
      near: [parent],
      far: digits.map((d: IHumanDivide.IDigit): string => d.part),
      side: plane(end.point, end.normal),
      anchor: end.point,
      reach: reaches.rowMm,
    });
    for (let i: number = 0; i + 1 < digits.length; ++i) {
      const a: IHumanDivide.IDigit = digits[i]!;
      const b: IHumanDivide.IDigit = digits[i + 1]!;
      const centre: IHumanDivide.V = middle(a.first, b.first);
      out.push({
        name: `web.${a.part}.${b.part}`,
        group: label,
        near: [a.part],
        far: [b.part],
        side: plane(
          centre,
          toward(
            AutoMovieGeometrySolidVector.cross(
              unit(AutoMovieGeometrySolidVector.add(axes[i]!, axes[i + 1]!)),
              up,
            ),
            AutoMovieGeometrySolidVector.sub(b.first, a.first),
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
      AutoMovieGeometrySolidVector.cross(
        AutoMovieGeometrySolidVector.sub(input.fingers.at(-1)!.first, input.wrist),
        AutoMovieGeometrySolidVector.sub(input.fingers[0]!.first, input.wrist),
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

function unit(a: IHumanDivide.V): IHumanDivide.V {
  const u: IHumanDivide.V | null = AutoMovieGeometrySolidVector.unit(a);
  if (u === null) throw new Error("divide: a direction has no length");
  return u;
}

function middle(
  a: IHumanDivide.V,
  b: IHumanDivide.V,
): IHumanDivide.V {
  return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
}

function plane(
  point: IHumanDivide.V,
  normal: IHumanDivide.V,
): (p: IHumanDivide.V) => number {
  const n: IHumanDivide.V = unit(normal);
  return (p: IHumanDivide.V): number =>
    AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(p, point), n);
}

function toward(
  normal: IHumanDivide.V,
  direction: IHumanDivide.V,
): IHumanDivide.V {
  return AutoMovieGeometrySolidVector.dot(normal, direction) > 0
    ? normal
    : [-normal[0], -normal[1], -normal[2]];
}
