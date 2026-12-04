import { AutoMovieEngineLoftChain } from "@automovie/engine";
import type { IAutoMovieHumanSurfaceContext, IAutoMovieHumanSurfacePole, IAutoMovieLoftChain } from "@automovie/interface";
import { AutoMovieHumanLoftMesh } from "../../../lofting/AutoMovieHumanLoftMesh";
import "../../../generation/AutoMovieHumanBodySurfaceRead";
import { readHumanCapHeight, readHumanPoleEndHeight } from "../AutoMovieHumanBodySurfacePolesData";

import { DOME } from "./DOME";
import { DOME_MOST } from "./DOME_MOST";
import { DOME_TURN } from "./DOME_TURN";
import type { DomeNormals } from "./DomeNormals";

export function pole(
  context: IAutoMovieHumanSurfaceContext,
  target: IAutoMovieLoftChain,
  end: "top" | "bottom",
  ring: number[],
  domes: DomeNormals,
): void {
  const tip: number | null = readHumanCapHeight(
    target,
    end,
  );
  const y: number = tip ?? readHumanPoleEndHeight(target, end);
  const calibrated: IAutoMovieHumanSurfacePole | undefined =
    context.poles.get(target.name + ":" + end);
  const point: [number, number, number] =
    (target.pole?.end === end ? target.pole.point : undefined) ??
    (target.opposite?.end === end ? target.opposite.point : undefined) ??
    calibrated?.point ??
    AutoMovieEngineLoftChain.axis(target, y);

  AutoMovieHumanLoftMesh.group(
    context.mesh,
    target.name +
      "/" +
      (end === "top" ? target.layers.length - 2 : 0).toString(),
  );

  // A recovered critical point closes the chain with a rounded dome: each
  // ring vertex v runs to the apex p along the quarter ellipse
  // c + (v - c) cos(a) + (p - c) sin(a), a from 0 to pi/2, c the ring's
  // centroid. Its tangent at the ring points along c -> p, the chain's
  // own direction there, and at the apex it lies across it, so the tip is
  // round instead of the cone a direct fan draws (pointed fingertips and
  // toe tips). The ring is the dome base's (see domeBase), so the dome
  // replaces the fitted point rings. A provisional closure keeps the flat
  // fan.
  //
  // The profile x = r cos(a), y = h sin(a) turns its tangent by
  // r h / (r^2 sin^2 a + h^2 cos^2 a) per unit of a, at most max(r/h, h/r),
  // so the dome takes as many rings as keep each step's turn within
  // {@link DOME_TURN}, but no step shorter than the surface's chord
  // tolerance. Its points are not on the chain, so they carry the
  // dome's own normal, d/da x d/du of the quarter ellipse, rather than the
  // faceted mesh's.
  let last: number[] = ring;
  if (tip === null && calibrated?.critical === true) {
    const corners: [number, number, number][] = ring.map(
      (v: number): [number, number, number] =>
        AutoMovieHumanLoftMesh.position(context.mesh, v),
    );
    const c: [number, number, number] = [0, 1, 2].map(
      (k: number): number =>
        corners.reduce(
          (sum: number, q: [number, number, number]): number => sum + q[k]!,
          0,
        ) / corners.length,
    ) as [number, number, number];
    const radius: number =
      corners.reduce(
        (sum: number, q: [number, number, number]): number =>
          sum + Math.hypot(q[0] - c[0], q[1] - c[1], q[2] - c[2]),
        0,
      ) / corners.length;
    const height: number = Math.hypot(
      point[0] - c[0],
      point[1] - c[1],
      point[2] - c[2],
    );
    const steep: number =
      radius > 0 && height > 0
        ? Math.max(radius / height, height / radius)
        : 1;
    // A step shorter than the surface's own tolerance needs no splitting,
    // which keeps a flat crown or a sub-millimetre tip from taking dozens.
    const arc: number =
      (Math.PI / 2) * Math.sqrt((radius * radius + height * height) / 2);
    const count: number = Math.min(
      DOME_MOST,
      Math.max(
        DOME,
        Math.min(
          Math.ceil(((Math.PI / 2) * steep) / DOME_TURN),
          Math.ceil(arc / context.tolerance),
        ),
      ),
    );
    const n: number = corners.length;
    for (let i: number = 1; i < count; i++) {
      const a: number = (Math.PI / 2) * (i / count);
      for (let k: number = 0; k < ring.length; k++)
        context.coordinates.push(context.indices.get(target.name)!, y, Infinity);
      const next: number[] = AutoMovieHumanLoftMesh.vertices(
        context.mesh,
        corners.map(
          (q: [number, number, number]): [number, number, number] =>
            [0, 1, 2].map(
              (k: number): number =>
                c[k]! +
                (q[k]! - c[k]!) * Math.cos(a) +
                (point[k]! - c[k]!) * Math.sin(a),
            ) as [number, number, number],
        ),
      );
      next.forEach((v: number, k: number): void => {
        const q: [number, number, number] = corners[k]!;
        const before: [number, number, number] = corners[(k + n - 1) % n]!;
        const after: [number, number, number] = corners[(k + 1) % n]!;
        const da: number[] = [0, 1, 2].map(
          (j: number): number =>
            -(q[j]! - c[j]!) * Math.sin(a) +
            (point[j]! - c[j]!) * Math.cos(a),
        );
        const du: number[] = [0, 1, 2].map(
          (j: number): number => (after[j]! - before[j]!) * Math.cos(a),
        );
        const normal: [number, number, number] = [
          du[1]! * da[2]! - du[2]! * da[1]!,
          du[2]! * da[0]! - du[0]! * da[2]!,
          du[0]! * da[1]! - du[1]! * da[0]!,
        ];
        const length: number = Math.hypot(...normal);
        if (length > 1e-12)
          domes.set(v, [
            normal[0] / length,
            normal[1] / length,
            normal[2] / length,
          ]);
      });
      if (end === "top")
        AutoMovieHumanLoftMesh.band(context.mesh, last, next);
      else AutoMovieHumanLoftMesh.band(context.mesh, next, last);
      last = next;
    }
  }

  context.coordinates.push(context.indices.get(target.name)!, y, Infinity);
  const apex: number = AutoMovieHumanLoftMesh.vertices(context.mesh, [
    point,
  ])[0]!;
  AutoMovieHumanLoftMesh.cap(context.mesh, last, apex, end === "top");
}
