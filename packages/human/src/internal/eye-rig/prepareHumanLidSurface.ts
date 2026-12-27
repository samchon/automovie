import {
  AutoMovieGeometryHarmonicFieldOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionRealization,
} from "@automovie/interface";

import { HUMAN_FACE_MOTIONS } from "../face-motion/HUMAN_FACE_MOTIONS";
import type { IHumanFaceMotion } from "../face-motion/IHumanFaceMotion";
import { HUMAN_EYE_POCKET_OWNERS } from "../skin-rig/HUMAN_EYE_POCKET_OWNERS";
import type { IHumanLidPoint } from "./IHumanLidPoint";
import type { IHumanLidRig } from "./IHumanLidRig";
import type { IHumanLidSample } from "./IHumanLidSample";
import type { IHumanLidShift } from "./IHumanLidShift";
import { humanFacialSkinOwner } from "./humanFacialSkinOwner";
import { prepareHumanLidChords } from "./prepareHumanLidChords";
import { prepareHumanLidExterior } from "./prepareHumanLidExterior";
import { prepareHumanLidMarginMatcher } from "./prepareHumanLidMarginMatcher";
import { prepareHumanLidSeam } from "./prepareHumanLidSeam";
import { prepareHumanLidTurn } from "./prepareHumanLidTurn";
import { turnHumanLidRay } from "./turnHumanLidRay";

/**
 * Bind the lining and the skin on either side of the lids' posterior edges.
 *
 * The angular displacement of the posterior edge extends harmonically
 * through the lining. This keeps a moving rim from leaving the next ring
 * behind. Every sample goes its share of its own turn, the shortest way over the globe. On the skin side a single displacement extends
 * from that edge to the carried face at the orbital boundary.
 * Both fields are harmonic (`prepareHarmonicField` of geometry).
 *
 * @param side Eye to bind.
 * @param mesh Rest skin and material charts.
 * @param indices Ordered incident triangles.
 * @returns Projection of one pose-space key or undefined without margins.
 */
export function prepareHumanLidSurface(
  side: IHumanLidRig.ISide,
  mesh: Pick<IAutoMovieConstructionRealization.IMesh,
    "positions" | "indices" | "coordinates" | "owners">,
  indices: readonly number[] = mesh.indices,
): IHumanLidRig.ISide["surface"] {
  const margins: IHumanLidRig.ISide["margins"] = side.margins;
  if (margins === undefined || mesh.indices.length === 0) return undefined;
  const { positions, coordinates, owners }: typeof mesh = mesh;
  const count: number = positions.length / 3;
  const points: Map<number, IHumanLidPoint> = new Map();
  const liningMask: Uint8Array = new Uint8Array(count);
  const face: Set<number> = new Set();
  const outside: Map<number, IHumanLidPoint> = new Map();
  const skin: Uint8Array = new Uint8Array(count);
  const pocket: readonly boolean[] = owners.map((owner: string): boolean =>
    HUMAN_EYE_POCKET_OWNERS.has(owner),
  );
  const facial: readonly boolean[] = owners.map(humanFacialSkinOwner);
  const rim: ReadonlySet<number> = new Set([...margins[0], ...margins[1]]);
  side.vertices.forEach((v: number, i: number): void => {
    const owner: number = coordinates[3 * v]!;
    const lined: boolean = pocket[owner]!;
    if (!lined && !facial[owner]) return;
    const gap: number = side.gaps[i]!;
    const x: number = positions[3 * v]! - side.centre[0];
    const y: number = positions[3 * v + 1]! - side.centre[1];
    const z: number = positions[3 * v + 2]! - side.centre[2];
    const point: IHumanLidPoint = {
      rest: [x, y, z],
      gap,
      turn: [0, 0, 0],
      lift: 0,
    };
    if (lined) {
      points.set(v, point);
      liningMask[v] = 1;
      return;
    }
    outside.set(v, point);
    face.add(v);
    skin[v] = 1;
  });
  const matched: Map<number, number> = new Map();
  const splits: [number, number, number, number][] = [];
  // A blink moves a complementary fraction of each local opening.
  // Remove its contribution at the pupil from the common rotation.
  const closing: IHumanFaceMotion.ILids = HUMAN_FACE_MOTIONS.eyeBlink!.lids!;
  const blink: number = closing.upper / (closing.upper + closing.lower);
  prepareHumanLidSeam(margins, points, blink, matched, splits);
  const width: number = side.contact * Math.PI / 180;
  const blinkPitch: number = (blink - 0.5) * width;
  const free: Uint8Array = new Uint8Array(count);
  for (const v of points.keys()) free[v] = 1;
  for (const v of rim) free[v] = 0;
  const inner: number[] = [];
  const exterior: number[] = [];
  for (let k: number = 0; k < indices.length; k += 3) {
    const a: number = indices[k]!;
    const b: number = indices[k + 1]!;
    const c: number = indices[k + 2]!;
    if (liningMask[a] === 1 && liningMask[b] === 1 && liningMask[c] === 1)
      inner.push(a, b, c);
    else if (skin[a] || skin[b] || skin[c]) exterior.push(a, b, c);
  }
  const shared: Set<number> = new Set(matched.keys());
  for (const [v] of splits) shared.add(v);
  const field: AutoMovieGeometryHarmonicFieldOperations.IHarmonicField =
    AutoMovieGeometryHarmonicFieldOperations.prepareHarmonicField({
      positions,
      indices: inner,
      free,
    });
  const load: Float64Array = new Float64Array(3 * field.vertices.length);
  field.boundary.row.forEach((i: number, e: number): void => {
    const point: IHumanLidPoint = points.get(field.boundary.vertex[e]!)!;
    const weight: number = field.boundary.weight[e]!;
    for (let k: number = 0; k < 3; ++k)
      load[3 * i + k]! += weight * point.turn[k]!;
  });
  const turns: Float64Array = field.solve(load, 3);
  for (const [v, point] of points) {
    const i: number = field.row[v]!;
    if (i < 0) continue;
    point.turn = [turns[3 * i]!, turns[3 * i + 1]!, turns[3 * i + 2]!];
  }
  const cheek: AutoMovieGeometryHarmonicFieldOperations.IHarmonicField =
    AutoMovieGeometryHarmonicFieldOperations.prepareHarmonicField({
      positions,
      indices: exterior,
      free: skin,
    });
  for (const v of face) if (cheek.row[v]! < 0) face.delete(v);
  const outer: ReturnType<typeof prepareHumanLidExterior> | null = cheek.vertices.length === 0
    ? null
    : prepareHumanLidExterior(
        side,
        positions,
        points,
        new Map(
          [...face].map((v: number): [number, IHumanLidPoint] => [
            v,
            outside.get(v)!,
          ]),
        ),
        cheek,
      );
  const pierced: Set<number> = new Set();
  const chords: ReturnType<typeof prepareHumanLidChords> =
    prepareHumanLidChords(points, inner, rim, side.radius, pierced);
  const first: IHumanLidPoint = points.get(margins[0][0]!)!;
  const last: IHumanLidPoint = points.get(margins[0].at(-1)!)!;
  const turn: ReturnType<typeof prepareHumanLidTurn> = prepareHumanLidTurn(
    first,
    last,
  );
  const { cos, hypot, sin }: typeof AutoMovieGeometryMath = AutoMovieGeometryMath;
  // PBRT 4e §6.8. Estimate the interval from the two affine row
  // products and one inverse linear product in the skin round trip.
  // The two margins of a closed eye stay that far apart.
  const nu: number = (4 + 3 + 4) * Number.EPSILON / 2;
  const inset: number = (hypot(side.centre[0], side.centre[1], side.centre[2]) +
    side.equator) * nu /
    (1 -
    nu);
  // The blink brings the back edges together. The margins' skin before them
  // then takes what it still lacks to meet that of the other lid.
  const matchMargins: ReturnType<typeof prepareHumanLidMarginMatcher> | null =
    outside.size > 0
      ? prepareHumanLidMarginMatcher(mesh, indices, outside)
      : null;
  const meeting: Map<number, AutoMovieVector3Tuple> = new Map();
  if (matchMargins !== null) {
    const samples: Map<number, IHumanLidSample> = new Map([...points.keys(), ...outside.keys()].map(
      (v: number): [number, IHumanLidSample] => {
        const point: AutoMovieVector3Tuple = [0, 1, 2].map((k) => positions[3 * v + k]! - side.centre[k]!) as AutoMovieVector3Tuple;
        return [v, { posed: point, point: [...point], gap: 0, upper: 0, lower: 0, conform: 0 }];
      }));
    poseCore(samples, side.radius, 1, blinkPitch, new Map());
    const closed: Map<number, AutoMovieVector3Tuple> = new Map(
      [...samples].map(([v, { point }]): [number, AutoMovieVector3Tuple] => [
        v,
        point,
      ]),
    );
    for (
      const [v, shift] of
      matchMargins(outside, closed, side.radius, blink)
    )
      if (face.has(v)) meeting.set(v, shift);
  }
  function poseCore(
    samples: ReadonlyMap<number, IHumanLidSample>,
    radius: (x: number, y: number, z: number) => number,
    closure: number,
    pitch: number,
    carried: ReadonlyMap<number, IHumanLidShift>,
  ): void {
    const close: number = Math.max(0, closure);
    const common: number = pitch - closure * blinkPitch;
    for (const [v, point] of points) {
      if (closure === 1 && shared.has(v)) continue;
      const p: AutoMovieVector3Tuple = samples.get(v)!.point;
      const [x, y, z]: AutoMovieVector3Tuple =
        turnHumanLidRay(
          point.rest,
          closure * point.turn[0],
          closure * point.turn[1],
          closure * point.turn[2],
        );
      const size: number = hypot(x, y, z);
      const angle: number = -common * turn(z / size);
      const [c, s]: [number, number] = [cos(angle) / size, sin(angle) / size];
      p[0] = c * x - s * y;
      p[1] = s * x + c * y;
      p[2] = z / size;
      const distance: number =
        radius(p[0], p[1], p[2]) + point.gap + close * point.lift;
      p[0] *= distance;
      p[1] *= distance;
      p[2] *= distance;
    }
    if (closure === 1) {
      // Offset both sides of the contact equally. Leave each shared
      // canthus untouched and split chords afterwards.
      for (const [v, source] of matched) {
        const upper: AutoMovieVector3Tuple = samples.get(source)!.point;
        const lower: AutoMovieVector3Tuple = samples.get(v)!.point;
        lower[0] = upper[0];
        lower[1] = upper[1] - inset;
        lower[2] = upper[2];
        upper[1] += inset;
      }
      for (const [v, a, b, f] of splits) {
        const p: AutoMovieVector3Tuple = samples.get(v)!.point;
        const x: AutoMovieVector3Tuple = samples.get(a)!.point;
        const y: AutoMovieVector3Tuple = samples.get(b)!.point;
        for (let i: number = 0; i < 3; ++i) p[i] = x[i]! + f * (y[i]! - x[i]!);
      }
    }
    chords(samples, radius);
    outer?.project(samples, radius, carried);
  }
  function project(
    samples: ReadonlyMap<number, IHumanLidSample>,
    radius: (x: number, y: number, z: number) => number,
    closure: number,
    pitch: number,
    carried: ReadonlyMap<number, IHumanLidShift>,
  ): void {
    const close: number = Math.max(0, closure);
    const common: number = pitch - closure * blinkPitch;
    poseCore(samples, radius, closure, pitch, carried);
    // Lids that are still apart press nothing, so the shift comes late.
    // When gaze or carried cheek/squint shifts move the closed seam away from
    // the rest-blink line, meet the margins at the posed fully-closed seam
    // (closure = 1) instead of pulling back toward the un-squinted blink line.
    if (close > 0 && matchMargins !== null) {
      let shifts: ReadonlyMap<number, AutoMovieVector3Tuple> = meeting;
      if (Math.abs(common) > 1e-6 || carried.size > 0) {
        const posedOutside: Map<number, IHumanLidPoint> = new Map();
        for (const [v, point] of outside) {
          const [rx, ry, rz] = point.rest;
          const rSize: number = hypot(rx, ry, rz);
          const angle: number = rSize > 0 ? -common * turn(rz / rSize) : 0;
          const [c, s]: [number, number] = [cos(angle), sin(angle)];
          const carriedShift: AutoMovieVector3Tuple | undefined = carried.get(
            v,
          )?.position;
          const sx: number = c * rx - s * ry + (carriedShift?.[0] ?? 0);
          const sy: number = s * rx + c * ry + (carriedShift?.[1] ?? 0);
          const sz: number = rz + (carriedShift?.[2] ?? 0);
          posedOutside.set(v, { ...point, rest: [sx, sy, sz] });
        }
        const posedClosed: Map<number, AutoMovieVector3Tuple> = new Map();
        if (closure === 1) {
          for (const [v, point] of posedOutside) {
            const sp: IHumanLidSample | undefined = samples.get(v);
            posedClosed.set(v, sp !== undefined ? sp.point : point.rest);
          }
        } else {
          const closedSamples: Map<number, IHumanLidSample> = new Map();
          for (const [v, sample] of samples) {
            closedSamples.set(v, { ...sample, point: [...sample.point] });
          }
          for (const [v, point] of points) {
            if (!closedSamples.has(v)) {
              closedSamples.set(v, {
                posed: [...point.rest],
                point: [...point.rest],
                gap: point.gap,
                upper: 0,
                lower: 0,
                conform: 0,
              });
            }
          }
          for (const [v, point] of posedOutside) {
            if (!closedSamples.has(v)) {
              closedSamples.set(v, {
                posed: [...point.rest],
                point: [...point.rest],
                gap: point.gap,
                upper: 0,
                lower: 0,
                conform: 0,
              });
            }
          }
          poseCore(closedSamples, radius, 1, blinkPitch + common, carried);
          for (const [v, point] of posedOutside) {
            const sp: IHumanLidSample | undefined = closedSamples.get(v);
            posedClosed.set(v, sp !== undefined ? sp.point : point.rest);
          }
        }
        shifts = matchMargins(posedOutside, posedClosed, radius, blink);
      }
      for (const [v, shift] of shifts) {
        if (!face.has(v)) continue;
        const p: AutoMovieVector3Tuple = samples.get(v)!.point;
        for (let k: number = 0; k < 3; ++k) p[k]! += close * close * shift[k]!;
      }
    }
  }
  function extend(
    carried: ReadonlyMap<number, AutoMovieVector3Tuple>,
  ): Map<number, AutoMovieVector3Tuple> {
    return outer?.extend(carried) ?? new Map();
  }
  return {
    vertices: new Set([...points.keys(), ...face.keys()]),
    pierced,
    project,
    extend,
  };
}
