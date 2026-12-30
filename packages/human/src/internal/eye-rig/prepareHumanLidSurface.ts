import {
  AutoMovieGeometryMath,
  AutoMovieGeometryHarmonicFieldOperations,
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
  const matchMargins: ReturnType<typeof prepareHumanLidMarginMatcher> | null =
    outside.size > 0
      ? prepareHumanLidMarginMatcher(mesh, indices, outside)
      : null;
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
        matchMargins?.moved,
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
  const { cos, hypot, sin } = AutoMovieGeometryMath;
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

  // Every margin fit uses the same full blink before pitch and gaze.
  // Keep its raw directions so division still follows the pitch rotation.
  const blinkRays = matchMargins ? new Float64Array(5 * points.size) : undefined;
  if (blinkRays) {
    let cursor = 0;
    for (const [v, point] of points) {
      if (shared.has(v)) continue;
      const [x, y, z] = turnHumanLidRay(point.rest, ...point.turn);
      const size = hypot(x, y, z);
      blinkRays[cursor++] = x;
      blinkRays[cursor++] = y;
      blinkRays[cursor++] = z;
      blinkRays[cursor++] = size;
      blinkRays[cursor++] = turn(z / size);
    }
  }

  const meeting: Map<number, AutoMovieVector3Tuple> = new Map();
  if (matchMargins !== null) {
    const samples: Map<number, IHumanLidSample> = new Map([...points.keys(), ...outside.keys()].map(
      (v: number): [number, IHumanLidSample] => {
        const point: AutoMovieVector3Tuple = [0, 1, 2].map((k) => positions[3 * v + k]! - side.centre[k]!) as AutoMovieVector3Tuple;
        return [v, { posed: point, point: [...point], gap: 0, upper: 0, lower: 0, conform: 0 }];
      }));
    poseCore(samples, side.radius, 1, blinkPitch, new Map(), true);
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
    marginOnly: boolean = false,
  ): void {
    const close: number = Math.max(0, closure);
    const common: number = pitch - closure * blinkPitch;
    const rays = closure === 1 ? blinkRays : undefined;
    let cursor = 0;
    for (const [v, point] of points) {
      if (closure === 1 && shared.has(v)) continue;
      const p: AutoMovieVector3Tuple = samples.get(v)!.point;
      let x: number, y: number, z: number, size: number, share: number;
      if (rays) {
        x = rays[cursor++]!;
        y = rays[cursor++]!;
        z = rays[cursor++]!;
        size = rays[cursor++]!;
        share = rays[cursor++]!;
      } else {
        [x, y, z] = turnHumanLidRay(
          point.rest,
          closure * point.turn[0],
          closure * point.turn[1],
          closure * point.turn[2],
        );
        size = hypot(x, y, z);
        share = turn(z / size);
      }
      const angle: number = -common * share;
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
    outer?.project(samples, radius, carried, marginOnly);
  }
  // Keep the closed-seam scratch separate from the actual pose. All
  // lining rows are overwritten by poseCore, including paired rows and
  // splits. Exterior rows are read only at the boundary or the margin.
  const posedOutside: Map<number, IHumanLidPoint> = new Map();
  const posedClosed: Map<number, AutoMovieVector3Tuple> = new Map();
  const closedSamples: Map<number, IHumanLidSample> = new Map();
  const turnsOf: Map<number, number> = new Map();
  const boundary: number[] = [];
  if (matchMargins) {
    for (const v of outside.keys()) if (!face.has(v)) boundary.push(v);
    const sources = new Set(matchMargins.sources);
    for (const v of boundary) sources.add(v);
    for (const v of sources) {
      const point: IHumanLidPoint = outside.get(v)!;
      posedOutside.set(v, { ...point, rest: [...point.rest] });
      const [x, y, z] = point.rest;
      const size: number = hypot(x, y, z);
      turnsOf.set(v, size > 0 ? turn(z / size) : 0);
    }
    for (const [v, point] of [...points, ...outside])
      closedSamples.set(v, {
        posed: [...point.rest],
        point: [...point.rest],
        gap: point.gap,
        upper: 0,
        lower: 0,
        conform: 0,
      });
  }
  let lastMatchCommon: number | undefined;
  let lastMatchRadius: ((x: number, y: number, z: number) => number) | undefined;
  let lastMatchShifts: ReadonlyMap<number, AutoMovieVector3Tuple> | undefined;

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
        if (
          carried.size === 0 &&
          lastMatchShifts !== undefined &&
          common === lastMatchCommon &&
          radius === lastMatchRadius
        ) {
          shifts = lastMatchShifts;
        } else {
          for (const [v, point] of posedOutside) {
            const [rx, ry, rz] = outside.get(v)!.rest;
            const angle: number = -common * turnsOf.get(v)!;
            const [c, s]: [number, number] = [cos(angle), sin(angle)];
            const carriedShift: AutoMovieVector3Tuple | undefined = carried.get(
              v,
            )?.position;
            const dst = point.rest;
            dst[0] = c * rx - s * ry + (carriedShift?.[0] ?? 0);
            dst[1] = s * rx + c * ry + (carriedShift?.[1] ?? 0);
            dst[2] = rz + (carriedShift?.[2] ?? 0);
          }
          if (closure !== 1) {
            for (const v of boundary) {
              const source: AutoMovieVector3Tuple =
                samples.get(v)?.point ?? posedOutside.get(v)!.rest;
              const dst: AutoMovieVector3Tuple = closedSamples.get(v)!.point;
              dst[0] = source[0];
              dst[1] = source[1];
              dst[2] = source[2];
            }
            poseCore(closedSamples, radius, 1, blinkPitch + common, carried, true);
          }
          const closed = closure === 1 ? samples : closedSamples;
          for (const v of matchMargins.moved)
            posedClosed.set(v, closed.get(v)?.point ?? posedOutside.get(v)!.rest);
          shifts = matchMargins(posedOutside, posedClosed, radius, blink);
          if (carried.size === 0) {
            lastMatchCommon = common;
            lastMatchRadius = radius;
            lastMatchShifts = shifts;
          }
        }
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
