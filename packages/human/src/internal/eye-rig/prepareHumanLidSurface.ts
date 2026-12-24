import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionRealization,
} from "@automovie/interface";

import { humanEyelidPortBand } from "../head/eyelid-port/humanEyelidPortBand";
import { humanEyelidRule } from "../head/eyelid/humanEyelidRule";
import type { IHumanHarmonicField } from "../skin-rig/IHumanHarmonicField";
import type { IHumanHarmonicProfile } from "../skin-rig/IHumanHarmonicProfile";
import type { IPrepareHumanSkinOptions } from "../skin-rig/IPrepareHumanSkinOptions";
import { prepareHumanHarmonicField } from "../skin-rig/prepareHumanHarmonicField";
import { HUMAN_LID_LAW } from "./HUMAN_LID_LAW";
import type { IHumanLidPoint } from "./IHumanLidPoint";
import type { IHumanLidRig } from "./IHumanLidRig";
import type { IHumanLidSample } from "./IHumanLidSample";
import type { IHumanLidShift } from "./IHumanLidShift";
import { humanFacialSkinOwner } from "./humanFacialSkinOwner";
import { meetHumanLidMargins } from "./meetHumanLidMargins";
import { prepareHumanLidChords } from "./prepareHumanLidChords";
import { prepareHumanLidExterior } from "./prepareHumanLidExterior";
import { prepareHumanLidSeam } from "./prepareHumanLidSeam";
import { prepareHumanLidShelf } from "./prepareHumanLidShelf";
import { prepareHumanLidTurn } from "./prepareHumanLidTurn";

/**
 * Bind each side of the eyelid shelf to its adjoining surface.
 *
 * The angular displacement of the posterior edge extends harmonically
 * through the lining. This keeps a moving rim from leaving the next ring
 * behind. On the skin side a single displacement extends
 * from the anterior edge to the carried face at the orbital boundary.
 * Both fields use the clamped cotangents of prepareHumanHarmonicField.
 *
 * @param side Eye to bind.
 * @param mesh Rest skin and material charts.
 * @param boundary Vertices on strip triangles, including their skin edge.
 * @param coincident Canonical skin vertices.
 * @param indices Ordered incident triangles, including welded copies.
 * @returns Projection of one pose-space key or undefined without a port.
 */
export function prepareHumanLidSurface(
  side: IHumanLidRig.ISide,
  mesh: Pick<IAutoMovieConstructionRealization.IMesh,
    "positions" | "indices" | "coordinates" | "owners">,
  boundary: ReadonlyMap<number, number>,
  coincident: Int32Array,
  harmonicProfile?: IHumanHarmonicProfile,
  indices: readonly number[] = mesh.indices,
  stations?: IPrepareHumanSkinOptions["lidMargins"],
): IHumanLidRig.ISide["surface"] {
  const margins: IHumanLidRig.ISide["margins"] = side.margins;
  if (margins === undefined || mesh.indices.length === 0) return undefined;
  const { positions, coordinates, owners }: typeof mesh = mesh;
  const points: Map<number, IHumanLidPoint> = new Map();
  const host: Set<number> = new Set();
  const columns: Map<number, number[]> = new Map();
  const lining: Set<number> = new Set();
  const liningMask: Uint8Array = new Uint8Array(coincident.length);
  const face: Map<number, AutoMovieVector3Tuple> = new Map();
  const outside: Map<number, IHumanLidPoint> = new Map();
  const skin: Uint8Array = new Uint8Array(coincident.length);
  const strip: Set<string> = new Set([
    humanEyelidPortBand("eye.pocket"),
    humanEyelidPortBand("eye.pocket.mirror"),
  ]);
  const facialOwners: readonly boolean[] = owners.map(humanFacialSkinOwner);
  const rim = new Set([...margins[0], ...margins[1]]);
  side.vertices.forEach((v: number, i: number): void => {
    const owner: string = owners[coordinates[3 * v]!]!;
    const gap: number = side.gaps[i]!;
    // The generated chart is continuous. The exposed strip and its two
    // boundary cycles were identified before entering the weight solve.
    const continuous: boolean = owner === "eye.left" || owner === "eye.right";
    const facial: boolean = facialOwners[coordinates[3 * v]!]!;
    if (owner === "eye.pocket" || owner === "eye.pocket.mirror" ||
        (continuous && (rim.has(v) || !boundary.has(v)))) {
      lining.add(v);
      liningMask[v] = 1;
    } else if (continuous || strip.has(owner)) {
      const phase: number = coordinates[3 * v + 2]!;
      const row: number[] = columns.get(phase) ?? [];
      row.push(v);
      columns.set(phase, row);
    } else if (boundary.has(v)) host.add(v);
    else if (!facial) return;
    const x: number = positions[3 * v]! - side.centre[0];
    const y: number = positions[3 * v + 1]! - side.centre[1];
    const z: number = positions[3 * v + 2]! - side.centre[2];
    const latitude: number = Math.atan2(z, Math.hypot(x, y));
    const elevation: number = Math.atan2(y, x);
    const point: IHumanLidPoint = {
      rest: [x, y, z], gap, latitude, elevation,
      spread: 0, turn: 0, roll: 0, lift: 0,
    };
    if (facial) outside.set(v, point);
    if (facial && !host.has(v)) {
      face.set(v, [latitude, elevation, gap]);
      skin[coincident[v]!] = 1;
    } else points.set(v, point);
  });
  const matched: Map<number, number> = new Map();
  const splits: [number, number, number, number][] = [];
  const opening: Map<number, number> = new Map();
  // A blink moves a complementary fraction of each local opening.
  // Remove its contribution at the pupil from the common rotation.
  const blink: number = HUMAN_LID_LAW.channels.blink.upper.flexion /
    HUMAN_LID_LAW.contact;
  const owner = owners[coordinates[3 * margins[0][0]!]!]!;
  const margin = stations?.[owner];
  const generated: boolean = margin !== undefined;
  const separate = !generated && columns.size > 0;
  const shelf = generated || separate;
  prepareHumanLidSeam(margins, points, blink, matched, splits, opening, shelf);
  const width: number = side.contact * Math.PI / 180;
  const blinkPitch: number = (blink - 0.5) * width;
  const stripCarry: [vertex: number, start: number, weight: number][] = [];
  prepareHumanLidShelf(
    points,
    columns,
    coordinates,
    opening,
    width,
    host,
    margin?.anterior,
    stripCarry,
  );
  const carryStarts: number[] = [...new Set(stripCarry.map(([, s]) => s))];
  // The first return row of the generated lining runs straight back
  // from each contact. Preserve that correspondence through closure.
  const returns: [number, number][] = [];
  const liningBand: [number, number, number, number][] = [];
  if (margin !== undefined) {
    const contacts = new Map<number, number>();
    for (const v of opening.keys()) contacts.set(coordinates[3 * v + 2]!, v);
    let station: number = Infinity;
    for (const v of lining)
      if (!rim.has(v)) station = Math.min(station, coordinates[3 * v + 1]!);
    for (const v of lining) {
      if (rim.has(v)) continue;
      const row = coordinates[3 * v + 1]!;
      const depth = row - margin.posterior;
      if (depth >= humanEyelidRule.band) continue;
      const contact = contacts.get(coordinates[3 * v + 2]!);
      if (contact === undefined)
        throw new Error("Missing eyelid return contact");
      if (row === station) returns.push([v, contact]);
      else liningBand.push([v, contact, depth / 1000, (1 - depth / humanEyelidRule.band) ** 2]);
    }
  }
  const free: Uint8Array = new Uint8Array(coincident.length);
  for (const v of lining) free[coincident[v]!] = 1;
  const fixed: Map<number, number> = new Map();
  for (const v of opening.keys()) {
    const node: number = coincident[v]!;
    free[node] = 0;
    fixed.set(node, v);
  }
  for (const v of host) {
    const node: number = coincident[v]!;
    skin[node] = 0;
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
  const field: IHumanHarmonicField | null = prepareHumanHarmonicField(
    positions,
    inner,
    coincident,
    free,
    fixed,
    harmonicProfile,
  );
  if (field !== null)
    for (const key of ["spread", "turn"] as const) {
      // Latitude must stop at either pole. Extend the differential of
      // asinh(tan(latitude)) and convert back at each lining sample.
      // Its inverse derivative cos(latitude) vanishes at both poles.
      const scaled: boolean = generated && key === "spread";
      const rhs: Float64Array = new Float64Array(field.nodes.length);
      field.boundary((i: number, v: number, weight: number): void => {
        const point = points.get(v)!;
        rhs[i]! += weight * point[key] / (scaled ? Math.cos(point.latitude) : 1);
      });
      const values: Float64Array = field.solve(rhs);
      for (const v of lining) {
        const i: number = field.unknown[coincident[v]!]!;
        if (i < 0) continue;
        const point = points.get(v)!;
        // The separate pocket lies between the stationary globe and
        // moving strip. Equal weighting minimizes the sum of squared
        // angular deviations from those two supports, and a larger weight
        // drives the pocket through the strip in a full blink. This fit
        // excludes the continuous chart and the prescribed margin itself.
        // See nativeCapture.test.ts.
        point[key] =
          values[i]! * (scaled ? Math.cos(point.latitude) : separate ? 0.5 : 1);
      }
    }
  const cheek: IHumanHarmonicField | null = prepareHumanHarmonicField(
    positions,
    exterior,
    coincident,
    skin,
    fixed,
    harmonicProfile,
  );
  for (const v of face.keys())
    if (cheek === null || cheek.unknown[coincident[v]!]! < 0) face.delete(v);
  const outer: ReturnType<typeof prepareHumanLidExterior> | null = cheek === null
    ? null
    : prepareHumanLidExterior(side, positions, points, face, coincident, cheek);
  const pierced: Set<number> = new Set();
  const chords: ReturnType<typeof prepareHumanLidChords> =
    prepareHumanLidChords(points, inner, opening, side.radius, pierced);
  const first: IHumanLidPoint = points.get(margins[0][0]!)!;
  const last: IHumanLidPoint = points.get(margins[0].at(-1)!)!;
  const turn: ReturnType<typeof prepareHumanLidTurn> = prepareHumanLidTurn(
    first,
    last,
  );
  // PBRT 4e §6.8. Estimate the interval from the two affine row
  // products and one inverse linear product in the skin round trip.
  const nu: number = (4 + 3 + 4) * Number.EPSILON / 2;
  const error: number = (Math.hypot(...side.centre) +
    side.equator) * nu /
    (1 -
    nu);
  // Keep one tear film between the two shelf margin paths. Each
  // face carries half its thickness, the same as the return-row inset.
  const inset: number = shelf ? humanEyelidRule.gap / 2000 : error;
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
        point.elevation + closure * point.turn + close * point.roll -
          common * turn(p[2]);
      const cos: number = Math.cos(latitude);
      p[0] = cos * Math.cos(elevation);
      p[1] = cos * Math.sin(elevation);
      const distance: number =
        radius(p[0], p[1], p[2]) + point.gap + close * point.lift;
      p[0] *= distance;
      p[1] *= distance;
      p[2] *= distance;
    }
    if (generated && close > 0 && closure !== 1)
      for (const [v, width] of opening)
        samples.get(v)!.point[1] += Math.sign(width) * inset * close;
    if (closure === 1) {
      // Record analytic pre-contact positions for separate-strip posterior
      // anchors so the tear-film inset and chord splits carry smoothly off
      // the posterior edge without folding the first strip row behind the pocket.
      const preContact: Map<number, AutoMovieVector3Tuple> = new Map();
      for (const v of carryStarts) {
        const point: IHumanLidPoint = points.get(v)!;
        const latitude: number = point.latitude + close * point.spread;
        const pz: number = Math.sin(latitude);
        const elevation: number =
          point.elevation + closure * point.turn + close * point.roll -
            common * turn(pz);
        const cos: number = Math.cos(latitude);
        const px: number = cos * Math.cos(elevation);
        const py: number = cos * Math.sin(elevation);
        const distance: number =
          radius(px, py, pz) + point.gap + close * point.lift;
        preContact.set(v, [px * distance, py * distance, pz * distance]);
      }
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
      for (const [v, start, weight] of stripCarry) {
        const before: AutoMovieVector3Tuple = preContact.get(start)!;
        const after: AutoMovieVector3Tuple = samples.get(start)!.point;
        const p: AutoMovieVector3Tuple = samples.get(v)!.point;
        p[0] += weight * (after[0] - before[0]);
        p[1] += weight * (after[1] - before[1]);
        p[2] += weight * (after[2] - before[2]);
      }
    }
    if (closure !== 0 || pitch !== 0)
      for (const [v, contact] of returns) {
        const a = samples.get(contact)!.point;
        const p = samples.get(v)!.point;
        p[0] = a[0] - inset;
        p[1] = a[1];
        p[2] = a[2];
      }
    // ESTIMATE. Carry the lining behind its own contact across the
    // same band as the outer lid. Spend at most half the available
    // radial clearance beyond the tear film, reserving the rest for
    // polygon chords. Fade to the harmonic pocket with zero end slope.
    if (close > 0)
      for (const [v, contact, depth, weight] of liningBand) {
        const point = points.get(contact)!;
        const free = Math.max(0, point.gap + close * point.lift - 2 * inset);
        const a = samples.get(contact)!.point;
        const p = samples.get(v)!.point;
        const scale = 1 - Math.min(depth, free / 2) / Math.hypot(...a);
        for (let k = 0; k < 3; ++k)
          p[k]! += close * weight * (scale * a[k]! -
          p[k]!);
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
