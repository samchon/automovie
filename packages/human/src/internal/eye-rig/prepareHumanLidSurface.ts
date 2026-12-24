import { AutoMovieGeometryHarmonicFieldOperations } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionRealization,
} from "@automovie/interface";

import { HUMAN_EYE_POCKET_OWNERS } from "../skin-rig/HUMAN_EYE_POCKET_OWNERS";
import { HUMAN_LID_LAW } from "./HUMAN_LID_LAW";
import type { IHumanLidLaw } from "./IHumanLidLaw";
import type { IHumanLidPoint } from "./IHumanLidPoint";
import type { IHumanLidRig } from "./IHumanLidRig";
import type { IHumanLidSample } from "./IHumanLidSample";
import type { IHumanLidShift } from "./IHumanLidShift";
import { humanFacialSkinOwner } from "./humanFacialSkinOwner";
import { meetHumanLidMargins } from "./meetHumanLidMargins";
import { prepareHumanLidChords } from "./prepareHumanLidChords";
import { prepareHumanLidExterior } from "./prepareHumanLidExterior";
import { prepareHumanLidSeam } from "./prepareHumanLidSeam";
import { prepareHumanLidTurn } from "./prepareHumanLidTurn";

/**
 * Bind the lining and the skin on either side of the lids' posterior edges.
 *
 * The angular displacement of the posterior edge extends harmonically
 * through the lining. This keeps a moving rim from leaving the next ring
 * behind. On the skin side a single displacement extends
 * from that edge to the carried face at the orbital boundary.
 * Both fields are harmonic (`prepareHarmonicField` of geometry).
 *
 * @param side Eye to bind.
 * @param mesh Rest skin and material charts.
 * @param coincident Canonical skin vertices.
 * @param indices Ordered incident triangles, including welded copies.
 * @returns Projection of one pose-space key or undefined without margins.
 */
export function prepareHumanLidSurface(
  side: IHumanLidRig.ISide,
  mesh: Pick<IAutoMovieConstructionRealization.IMesh,
    "positions" | "indices" | "coordinates" | "owners">,
  coincident: Int32Array,
  indices: readonly number[] = mesh.indices,
): IHumanLidRig.ISide["surface"] {
  const margins: IHumanLidRig.ISide["margins"] = side.margins;
  if (margins === undefined || mesh.indices.length === 0) return undefined;
  const { positions, coordinates, owners }: typeof mesh = mesh;
  const points: Map<number, IHumanLidPoint> = new Map();
  const liningMask: Uint8Array = new Uint8Array(coincident.length);
  const face: Map<number, AutoMovieVector3Tuple> = new Map();
  const outside: Map<number, IHumanLidPoint> = new Map();
  const skin: Uint8Array = new Uint8Array(coincident.length);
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
    const latitude: number = Math.atan2(z, Math.hypot(x, y));
    const elevation: number = Math.atan2(y, x);
    const point: IHumanLidPoint = {
      rest: [x, y, z], gap, latitude, elevation,
      spread: 0, turn: 0, lift: 0,
    };
    if (lined) {
      points.set(v, point);
      liningMask[v] = 1;
      return;
    }
    outside.set(v, point);
    face.set(v, [latitude, elevation, gap]);
    skin[coincident[v]!] = 1;
  });
  const matched: Map<number, number> = new Map();
  const splits: [number, number, number, number][] = [];
  // A blink moves a complementary fraction of each local opening.
  // Remove its contribution at the pupil from the common rotation.
  const closing: IHumanLidLaw.IShares = HUMAN_LID_LAW.channels.eyeBlink;
  const blink: number = closing.upper / (closing.upper + closing.lower);
  prepareHumanLidSeam(margins, points, blink, matched, splits);
  const width: number = side.contact * Math.PI / 180;
  const blinkPitch: number = (blink - 0.5) * width;
  const free: Uint8Array = new Uint8Array(coincident.length);
  for (const v of points.keys()) free[coincident[v]!] = 1;
  const fixed: Map<number, number> = new Map();
  for (const v of rim) {
    const node: number = coincident[v]!;
    free[node] = 0;
    fixed.set(node, v);
  }
  const inner: number[] = [];
  const exterior: number[] = [];
  for (let k: number = 0; k < indices.length; k += 3) {
    const a: number = indices[k]!;
    const b: number = indices[k + 1]!;
    const c: number = indices[k + 2]!;
    if (liningMask[a] === 1 && liningMask[b] === 1 && liningMask[c] === 1)
      inner.push(a, b, c);
    else if (
      skin[coincident[a]!] ||
      skin[coincident[b]!] ||
      skin[coincident[c]!]
    )
      exterior.push(a, b, c);
  }
  const shared: Set<number> = new Set(matched.keys());
  for (const [v] of splits) shared.add(v);
  const field: AutoMovieGeometryHarmonicFieldOperations.IHarmonicField =
    AutoMovieGeometryHarmonicFieldOperations.prepareHarmonicField({
      positions,
      indices: inner,
      coincident,
      free,
      carrier: fixed,
    });
  const load: Float64Array = new Float64Array(2 * field.vertices.length);
  field.boundary.row.forEach((i: number, e: number): void => {
    const point: IHumanLidPoint = points.get(field.boundary.vertex[e]!)!;
    const weight: number = field.boundary.weight[e]!;
    load[2 * i]! += weight * point.spread;
    load[2 * i + 1]! += weight * point.turn;
  });
  const angles: Float64Array = field.solve(load, 2);
  for (const [v, point] of points) {
    const i: number = field.row[coincident[v]!]!;
    if (i < 0) continue;
    point.spread = angles[2 * i]!;
    point.turn = angles[2 * i + 1]!;
  }
  const cheek: AutoMovieGeometryHarmonicFieldOperations.IHarmonicField =
    AutoMovieGeometryHarmonicFieldOperations.prepareHarmonicField({
      positions,
      indices: exterior,
      coincident,
      free: skin,
      carrier: fixed,
    });
  for (const v of face.keys())
    if (cheek.row[coincident[v]!]! < 0) face.delete(v);
  const outer: ReturnType<typeof prepareHumanLidExterior> | null = cheek.vertices.length === 0
    ? null
    : prepareHumanLidExterior(side, positions, points, face, coincident, cheek);
  const pierced: Set<number> = new Set();
  const chords: ReturnType<typeof prepareHumanLidChords> =
    prepareHumanLidChords(points, inner, rim, side.radius, pierced);
  const first: IHumanLidPoint = points.get(margins[0][0]!)!;
  const last: IHumanLidPoint = points.get(margins[0].at(-1)!)!;
  const turn: ReturnType<typeof prepareHumanLidTurn> = prepareHumanLidTurn(
    first,
    last,
  );
  // PBRT 4e §6.8. Estimate the interval from the two affine row
  // products and one inverse linear product in the skin round trip.
  // The two margins of a closed eye stay that far apart.
  const nu: number = (4 + 3 + 4) * Number.EPSILON / 2;
  const inset: number = (Math.hypot(...side.centre) +
    side.equator) * nu /
    (1 -
    nu);
  // The blink brings the back edges together. The margins' skin before them
  // then takes what it still lacks to meet that of the other lid.
  const meeting: Map<number, AutoMovieVector3Tuple> = new Map();
  if (outside.size > 0) {
    const samples: Map<number, IHumanLidSample> = new Map([...points.keys(), ...outside.keys()].map(
      (v: number): [number, IHumanLidSample] => {
        const point: AutoMovieVector3Tuple = [0, 1, 2].map((k) => positions[3 * v + k]! - side.centre[k]!) as AutoMovieVector3Tuple;
        return [v, { posed: point, point: [...point], gap: 0, upper: 0, lower: 0, conform: 0 }];
      }));
    project(samples, side.radius, 1, blinkPitch, new Map());
    const closed: Map<number, AutoMovieVector3Tuple> = new Map(
      [...samples].map(([v, { point }]): [number, AutoMovieVector3Tuple] => [
        v,
        point,
      ]),
    );
    const nodes: Map<number, AutoMovieVector3Tuple> = new Map();
    for (
      const [v, shift] of
      meetHumanLidMargins(mesh, indices, outside, closed, side.radius, blink)
    )
      nodes.set(coincident[v]!, shift);
    for (const v of face.keys()) {
      const shift: AutoMovieVector3Tuple | undefined = nodes.get(
        coincident[v]!,
      );
      if (shift !== undefined) meeting.set(v, shift);
    }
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
    for (const [v, point] of points) {
      if (closure === 1 && shared.has(v)) continue;
      const p: AutoMovieVector3Tuple = samples.get(v)!.point;
      const latitude: number = point.latitude + close * point.spread;
      p[2] = Math.sin(latitude);
      const elevation: number =
        point.elevation + closure * point.turn - common * turn(p[2]);
      const cos: number = Math.cos(latitude);
      p[0] = cos * Math.cos(elevation);
      p[1] = cos * Math.sin(elevation);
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
    // Lids that are still apart press nothing, so the shift comes late.
    if (close > 0)
      for (const [v, shift] of meeting) {
        const p: AutoMovieVector3Tuple = samples.get(v)!.point;
        for (let k: number = 0; k < 3; ++k) p[k]! += close * close * shift[k]!;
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
