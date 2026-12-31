import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { ILoftComposition } from "../loft-solid/ILoftComposition";
import type { ILoftMesh } from "../loft-solid/ILoftMesh";
import { leaveLoftFrame } from "../loft-solid/leaveLoftFrame";
import { prepareLoftOwners } from "../loft-solid/prepareLoftOwners";
import type { ILoftPlace } from "./ILoftPlace";
import type { ILoftSkinNet } from "./ILoftSkinNet";
import type { ILoftStand } from "./ILoftStand";
import { THIN_FACE } from "./THIN_FACE";
import { cellOnStand } from "./cellOnStand";
import { chainLoftRims } from "./chainLoftRims";
import { compileLoftWalks } from "./compileLoftWalks";
import { completeLoftRims } from "./completeLoftRims";
import { faceLoftRim } from "./faceLoftRim";
import { followLoftRim } from "./followLoftRim";
import { leaveLoftStand } from "./leaveLoftStand";
import { listLoftStandsFromParts } from "./listLoftStandsFromParts";
import { loftNeighbourReach } from "./loftNeighbourReach";
import { measureLoftRim } from "./measureLoftRim";
import { meetLoftStands } from "./meetLoftStands";
import { orderLoftRim } from "./orderLoftRim";
import { prepareLoftGraph } from "./prepareLoftGraph";
import { prepareLoftSlide } from "./prepareLoftSlide";
import { prepareLoftTreeIndex } from "./prepareLoftTreeIndex";
import { prepareStandSearch } from "./prepareStandSearch";
import { rateLoftFace } from "./rateLoftFace";
import { readLoftSkinValue } from "./readLoftSkinValue";
import { rescaleLoftStation } from "./rescaleLoftStation";
import { slopeLoftRim } from "./slopeLoftRim";
import { tellLoftLift } from "./tellLoftLift";
import { walkOnStand } from "./walkOnStand";
import { windLoftOwners } from "./windLoftOwners";

/**
 * Write a contoured mesh as places on the parts of its composition.
 *
 * Between vertices of different owners lies a crossing, whichever parts they are.
 * No part is named or treated apart.
 *
 * @param symmetric The mesh is one half and its reflection across x = 0, and only the half gets places.
 */
export function prepareLoftSkinNet(
  mesh: ILoftMesh,
  tree: ILoftComposition,
  symmetric: boolean = false,
): ILoftSkinNet {
  const { positions, normals, indices, owners, charts, parts } = mesh;
  const count: number = owners.length / (symmetric ? 2 : 1);
  const treeIndex = prepareLoftTreeIndex(tree);
  const stands: readonly ILoftStand[] = listLoftStandsFromParts(treeIndex.parts);
  const unit: number = stands.reduce(
    (least, { part }) => Math.min(least, part.solid.detail),
    Infinity,
  );
  /** A station on the scale that the part has at all of its sizes. */
  const along = (part: number, station: number): number => rescaleLoftStation(
    stands[part]!.part.solid,
    station,
    false,
  );
  const searches = stands.map(prepareStandSearch);
  const standBoxes: Float64Array = new Float64Array(6 * stands.length);
  const standRises: Float64Array = new Float64Array(stands.length);
  const sizes: number[] = new Array<number>(stands.length);
  let largest = 0;
  for (let i: number = 0; i < stands.length; ++i) {
    const { part } = stands[i]!;
    const { bounds, rise } = part.solid;
    largest = Math.max(largest, part.solid.detail);
    sizes[i] = hypotBinary64(
      bounds[3]! - bounds[0]!,
      bounds[4]! - bounds[1]!,
      bounds[5]! - bounds[2]!,
    );
    standRises[i] = rise;
    let lx: number = Infinity;
    let ly: number = Infinity;
    let lz: number = Infinity;
    let hx: number = -Infinity;
    let hy: number = -Infinity;
    let hz: number = -Infinity;
    for (let k: number = 0; k < 8; ++k) {
      const [wx, wy, wz] = leaveLoftFrame(
        part.frame,
        bounds[k & 1 ? 3 : 0]!,
        bounds[k & 2 ? 4 : 1]!,
        bounds[k & 4 ? 5 : 2]!,
      );
      if (wx < lx) lx = wx;
      if (wy < ly) ly = wy;
      if (wz < lz) lz = wz;
      if (wx > hx) hx = wx;
      if (wy > hy) hy = wy;
      if (wz > hz) hz = wz;
    }
    const base: number = 6 * i;
    standBoxes[base] = lx;
    standBoxes[base + 1] = ly;
    standBoxes[base + 2] = lz;
    standBoxes[base + 3] = hx;
    standBoxes[base + 4] = hy;
    standBoxes[base + 5] = hz;
  }
  // The width and the larger detail are symmetric and constant for this
  // net. Only pairs reached by a vertex or a crossing need an entry.
  const reaches: Map<number, number>[] = [];
  function reachOf(one: number, other: number): number {
    const first: number = Math.min(one, other);
    const last: number = Math.max(one, other);
    let row: Map<number, number> | undefined = reaches[first];
    if (row === undefined) {
      row = new Map<number, number>();
      reaches[first] = row;
    }
    const saved: number | undefined = row.get(last);
    if (saved !== undefined) return saved;
    const reach: number = loftNeighbourReach(
      treeIndex.joinWidth(first, last),
      Math.max(stands[first]!.part.solid.detail, stands[last]!.part.solid.detail),
    );
    row.set(last, reach);
    return reach;
  }
  // Bound a whole range before asking for the exact join. The reach is
  // monotone in both arguments. Add each stand's rise in the same order
  // as the exact check so even a rounded boundary point remains eligible.
  const widest = treeIndex.radii.reduce((a, b) => Math.max(a, b), 0);
  const maximum = loftNeighbourReach(widest, largest);
  // With at most one other stand there is no group to exclude.
  const nodes = stands.length > 2 && count > 0 ? 2 * stands.length - 1 : 0;
  const ranges = new Float64Array(6 * nodes);
  const spans = new Int32Array(nodes);
  // Preorder makes every span of k stands occupy 2k-1 consecutive
  // nodes. Skipping it keeps the original order without a candidate sort.
  function enclose(node: number, first: number, size: number): void {
    const at = 6 * node;
    spans[node] = size;
    if (size === 1) {
      const pad = maximum + standRises[first]!;
      for (let a = 0; a < 3; ++a) {
        ranges[at + a] = standBoxes[6 * first + a]! - pad;
        ranges[at + 3 + a] = standBoxes[6 * first + 3 + a]! + pad;
      }
      return;
    }
    const half = size >>> 1;
    const left = node + 1;
    const right = node + 2 * half;
    enclose(left, first, half);
    enclose(right, first + half, size - half);
    for (let a = 0; a < 3; ++a) {
      ranges[at + a] = Math.min(ranges[6 * left + a]!, ranges[6 * right + a]!);
      ranges[at + 3 + a] = Math.max(ranges[6 * left + 3 + a]!, ranges[6 * right + 3 + a]!);
    }
  }
  if (nodes) enclose(0, 0, stands.length);

  const heights: Float64Array = new Float64Array(count);
  const starts: Uint32Array = new Uint32Array(count + 1);
  const near: number[] = [];
  const places: number[] = [];
  const add = (part: number, place: ILoftPlace): void => {
    const { holds, folds } = stands[part]!.part;
    near.push(part);
    places.push(
      along(part, place.station),
      place.turn,
      readLoftSkinValue(holds, place, 1),
      readLoftSkinValue(folds, place, 0),
    );
  };
  for (let id: number = 0; id < count; ++id) {
    const [x, y, z] = [
      positions[3 * id]!,
      positions[3 * id + 1]!,
      positions[3 * id + 2]!,
    ];
    const owner: number = owners[id]!;
    const start: number = cellOnStand(
      stands[owner]!,
      along(owner, charts[2 * id]!),
      charts[2 * id + 1]!,
    );
    const own: ILoftPlace = walkOnStand(stands[owner]!, start, x, y, z);
    heights[id] = own.distance;
    add(owner, own);
    let next = 0;
    for (let node = 0; next < searches.length;) {
      if (nodes) {
        const at = 6 * node;
        const size = spans[node]!;
        if (
          x < ranges[at]! || x > ranges[at + 3]! ||
          y < ranges[at + 1]! || y > ranges[at + 4]! ||
          z < ranges[at + 2]! || z > ranges[at + 5]!
        ) {
          node += 2 * size - 1;
          next += size;
          continue;
        }
        ++node;
        if (size > 1) continue;
      }
      const other = next++;
      if (other === owner) continue;
      const reach: number = reachOf(owner, other);
      const pad: number = reach + standRises[other]!;
      const box: number = 6 * other;
      if (
        x < standBoxes[box]! - pad || x > standBoxes[box + 3]! + pad ||
        y < standBoxes[box + 1]! - pad || y > standBoxes[box + 4]! + pad ||
        z < standBoxes[box + 2]! - pad || z > standBoxes[box + 5]! + pad
      ) continue;
      const beside: ILoftPlace | null = searches[other]!(x, y, z, reach);
      if (beside) add(other, beside);
    }
    starts[id + 1] = near.length;
  }

  const crossings: ILoftSkinNet.ICrossing[] = [];
  /** Where each crossing stands. */
  const stood: (readonly [number, number, number])[] = [];
  const feet: (readonly ILoftPlace[])[] = [];
  const winds: Int32Array = windLoftOwners(indices, owners, charts);
  const slides = stands.map(prepareLoftSlide);
  const cross = (vertices: readonly number[]): void => {
    const from = [0, 1, 2].map((a) =>
      vertices.reduce(
        (sum, id) => sum + positions[3 * id + a]! / vertices.length,
        0,
      ),
    ) as [number, number, number];
    const on: number[] = vertices.map((id) => owners[id]!).sort(
      (a, b) => sizes[a]! - sizes[b]! || a - b,
    );
    const closest: ILoftPlace[] = on.map((part) => searches[part]!(...from)!);
    const within: number = Math.max(
      ...on.slice(1).map((other) => reachOf(on[0]!, other)),
    );
    const isNear = (
      met: { readonly at: readonly [number, number, number] } | null,
    ): boolean => met !== null &&
      hypotBinary64(met.at[0] - from[0], met.at[1] - from[1], met.at[2] - from[2]) <= within;
    // The smaller part comes first where each comes out of the other, as two stacked ones do.
    let comes: ILoftSkinNet.IComing | null = null;
    let met: { readonly at: readonly [number, number, number]; readonly places: readonly ILoftPlace[] } | null = null;
    for (const which of vertices.length > 2 ? [] : [0, 1] as const) {
      const [part, other]: [number, number] = [on[which]!, on[1 - which]!];
      const wind: number = winds[vertices.find((id) => owners[id] === part)!]!;
      if (comes || Math.abs(wind) !== 1) continue;
      const coming: ILoftSkinNet.IComing = {
        which,
        side: treeIndex.side(part, other),
        ahead: wind * slides[part]!.hand as 1 | -1,
      };
      const { station, turn } = closest[which]!;
      const out = leaveLoftStand({
        slide: slides[part]!,
        own: stands[part]!,
        other: stands[other]!,
        from: { along: along(part, station), turn, length: 0, share: 0 },
        cell: closest[1 - which]!.cell,
        coming,
        near: LANDED * unit,
      });
      if (isNear(out))
        [comes, met] = [coming, { at: out!.at, places: which === 0 ? out!.places : [out!.places[1], out!.places[0]] }];
    }
    const joined = (one: number, other: number): boolean => treeIndex.side(on[one]!, on[other]!) === 1 &&
      treeIndex.side(on[other]!, on[one]!) === 1;
    met ??=
      meetLoftStands({ stands: on.map((part) => stands[part]!), joined, cells: closest.map((
      { cell },
    ) => cell), from });
    const meets: boolean = isNear(met);
    const found: readonly ILoftPlace[] = meets
      ? met!.places
      : closest.map((place, i) => (i === 0
          ? place
          : walkOnStand(stands[on[i]!]!, place.cell, ...closest[0]!.at)));
    stood.push(meets ? met!.at : from);
    feet.push(found);
    crossings.push({
      vertices, meets, comes, lift: meets ? tellLoftLift(found, comes) : 0,
      ...(meets && on.some((part) => stands[part]!.part.holds)
        ? { holds: found.map((place, i) => readLoftSkinValue(stands[on[i]!]!.part.holds, place, 1)) } : {}),
      on: found.map(({ station, turn }, i) => ({ part: on[i]!, station: along(on[i]!, station), turn })),
    });
  };
  for (let f: number = 0; f < indices.length; f += 3) {
    const a: number = indices[f]!;
    const b: number = indices[f + 1]!;
    const c: number = indices[f + 2]!;
    if (a >= count && b >= count && c >= count) continue;
    const oa: number = owners[a]!;
    const ob: number = owners[b]!;
    const oc: number = owners[c]!;
    if (oa === ob && ob === oc) continue;
    if (oa !== ob && ob !== oc && oc !== oa) cross([a, b, c]);
    // A closed mesh passes every edge once in each direction.
    if (a < b && a < count && oa !== ob) cross([a, b]);
    if (b < c && b < count && ob !== oc) cross([b, c]);
    if (c < a && c < count && oc !== oa) cross([c, a]);
  }
  const rims: readonly ILoftSkinNet.IRim[] = chainLoftRims(indices, owners, crossings).flatMap(
    ({ order: chain, closed }) => {
      // The crossing still belongs to its original mesh edge. Only
      // the path that carries offsets needs the measured arc order.
      const line = (i: number) => {
        const crossing = crossings[i]!;
        return crossing.on[crossing.comes!.which]!;
      };
      let order = closed && !stands[line(chain[0]!).part]!.part.solid.period
        ? orderLoftRim(chain, (i) => line(i).turn, stood, LANDED * unit, (i) => {
            const { part, station } = line(i);
            return -slides[part]!.range(station)[0];
          })
        : chain;
      const { on, comes } = crossings[order.find((i) => crossings[i]!.comes)!]!;
      const { which, ahead, side } = comes!;
      const [part, other]: [number, number] = [on[which]!.part, on[1 - which]!.part];
      const measure = (between?: Parameters<typeof measureLoftRim>[0]["between"]) => measureLoftRim({
        closed,
        between,
        far: unit,
        lines: order.map((i) => {
          const crossing = crossings[i]!;
          const [here, there] = [part, other].map((one) =>
            crossing.on.findIndex((place) => place.part === one)) as [number, number];
          const { station, turn } = crossing.on[here]!;
          const places = [feet[i]![here]!, feet[i]![there]!] as const;
          return {
            along: station, turn, cell: places[1].cell, met: { at: stood[i]!, places },
            holds: crossing.holds && [crossing.holds[here]!, crossing.holds[there]!] as const,
          };
        }),
        leave: (station, turn, cell, holds, beside) => leaveLoftStand({
          beside, slide: slides[part]!, own: stands[part]!, other: stands[other]!,
          from: { along: station, turn, length: 0, share: 0 },
          cell, holds, coming: { ahead, side }, near: LANDED * unit,
        }),
      });
      let measured = measure();
      if (!measured && closed) {
        // A folded rim has several exits at a bearing. Keep mesh edge order and
        // trace the intersection between the actual meetings of adjacent edges.
        order = chain;
        measured = measure((from, to, holds, share) =>
          followLoftRim([stands[part]!, stands[other]!], side === 1 && treeIndex.side(other, part) === 1, unit, from, to, holds, share),
        );
      }
      if (!measured) return [];
      const { looked, reached, marks } = measured;
      const samples: readonly ILoftSkinNet.IRimSample[] = looked.map(({ met: { places } }, i) => {
        const footOn = (one: number, j: 0 | 1): ILoftSkinNet.IRimFoot => ({
          station: along(one, places[j].station), turn: places[j].turn,
          slope: slopeLoftRim(slides[one]!, j, places),
        });
        return { way: reached[i]!, on: [footOn(part, 0), footOn(other, 1)] };
      });
      return [{
        order, closed, samples,
        ways: marks.map((i) => reached[i]!),
        facing: faceLoftRim(looked.map(({ met }) => met), samples, [slides[part]!, slides[other]!]),
      }];
    },
  );
  const forms: readonly number[] = Array.from(
    { length: indices.length / 3 },
    (_, face) => rateLoftFace(indices, positions, normals, 3 * face),
  );
  const thin: readonly number[] = Array.from(forms.keys()).filter(
    (face) => forms[face]! < THIN_FACE,
  );
  const neighbors = Int32Array.from(near);
  const opposite = charts.slice(2 * count);
  for (let v = count; v < owners.length; ++v)
    opposite[2 * (v - count)] = along(owners[v]!, charts[2 * v]!);
  const placed: ILoftComposition.IPart[] = stands.map(({ part }) => part);
  return {
    placements: Int32Array.from(placed, prepareLoftOwners(placed)),
    graph: prepareLoftGraph(indices, owners, count),
    walks: compileLoftWalks(tree, starts, neighbors, treeIndex),
    opposite,
    indices,
    parts,
    count,
    owners,
    heights,
    starts,
    crossings,
    rims: completeLoftRims(rims, crossings),
    near: neighbors,
    places: Float64Array.from(places),
    thin: {
      faces: Uint32Array.from(thin),
      forms: Float64Array.from(thin, (face) => forms[face]!),
    },
  };
}

/** Share of the finer cell within which a line comes out of a part, as in `carryLoftSkinNet.ts`. */
const LANDED: number = 0.01;
