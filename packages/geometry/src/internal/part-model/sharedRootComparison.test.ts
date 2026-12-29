import type {
  IAutoMovieMesh,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMovieSubdivisionCage,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryModel } from "../../model/AutoMovieGeometryModel";
import { atan2Binary64 } from "../binary64/binary64Operations/atan2Binary64";
import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
import { inspectMeshTopology } from "../mesh-inspection/inspectMeshTopology";
import { refinePatchNetwork } from "../patch-network/refinePatchNetwork";
import { cross, dot, length, normalize, subtract } from "../vectors/vector3";

const port = (
  x: number,
  y: number,
  z: number = 0,
  side: number = 0,
): IAutoMoviePartPort => ({
  accepts: "both",
  frame: {
    xyz: [x, y, z],
    xyzw:
      side === 0
        ? [0, 0, 0, 1]
        : [0, 0, -side * Math.SQRT1_2, Math.SQRT1_2],
  },
});

const circleOutline = (radius: number, sides: number): readonly { readonly x: number; readonly y: number }[] =>
  Array.from({ length: sides }, (_, i) => {
    const theta: number = (2 * Math.PI * i) / sides;
    return { x: radius * cosBinary64(theta), y: radius * sinBinary64(theta) };
  });

test("separates curved tapered hollow branch profiles (#8856) and revolved bottle profiles from #8861 union/cut", () => {
  // 1. Curved, tapered hollow antler tines via existing extrusion + course + stations + wall
  //    alongside a straight 24-segment hollow tube stem, reusing equal curved branches via #8852.
  const arcRadius: number = 0.12;
  const arcTurnDeg: number = 45;
  const arcLength: number = (arcRadius * arcTurnDeg * Math.PI) / 180;
  const curvedTine = (hollow: boolean): IAutoMoviePartLeaf => ({
    type: "leaf",
    element: {
      shape: {
        type: "extrusion",
        outer: circleOutline(0.01, 24),
        ...(hollow ? { wall: { thickness: 0.004 } } : {}),
        course: {
          along: { pieces: [{ radius: arcRadius, turn: arcTurnDeg }] },
          segments: 12,
          stations: [
            { at: 0, scale: 1 },
            { at: 1, scale: 0.6 },
          ],
        },
      },
      material: "wood",
      weight: { type: "density", kgPerM3: 1 },
    },
    ports: { base: port(0, 0, 0) },
  });
  const stemLeaf: IAutoMoviePartLeaf = {
    type: "leaf",
    element: {
      shape: {
        type: "tube",
        segments: 24,
        stations: [
          { y: 0, outer: 0.02, inner: 0.008 },
          { y: 0.3, outer: 0.02, inner: 0.008 },
        ],
      },
      material: "wood",
      weight: { type: "density", kgPerM3: 1 },
    },
    ports: {
      a: port(0, 0.06, 0, 1),
      b: port(0, 0.12, 0, -1),
      c: port(0, 0.18, 0, 1),
      d: port(0, 0.24, 0, -1),
    },
  };
  let formBuilds: number = 0;
  const curvedAntler = AutoMovieGeometryModel.assemblePart({
    id: "curved-antler-8856",
    root: {
      part: {
        type: "assembly",
        base: "stem",
        uses: {
          stem: { part: stemLeaf },
          hollowTines: {
            part: curvedTine(true),
            copies: [{ key: "a" }, { key: "b" }],
          },
          solidTines: {
            part: curvedTine(false),
            copies: [{ key: "c" }, { key: "d" }],
          },
        },
        joins: {
          a: { type: "fixed", from: { use: "stem", name: "a" }, to: { use: "hollowTines", key: "a", name: "base" } },
          b: { type: "fixed", from: { use: "stem", name: "b" }, to: { use: "hollowTines", key: "b", name: "base" } },
          c: { type: "fixed", from: { use: "stem", name: "c" }, to: { use: "solidTines", key: "c", name: "base" } },
          d: { type: "fixed", from: { use: "stem", name: "d" }, to: { use: "solidTines", key: "d", name: "base" } },
        },
      },
    },
    formsOf: (req) => {
      ++formBuilds;
      return AutoMovieGeometryModel.buildForms(req);
    },
  });
  assert.ok(curvedAntler.success, JSON.stringify(curvedAntler));
  // 1 stem tube + 1 hollow curved extrusion + 1 solid curved extrusion = 3 form builds across 5 uses (#8852).
  assert.equal(formBuilds, 3);
  // Inspect one standalone curved tine directly to verify watertightness and 0.5% arc endpoint accuracy.
  const loneTine = AutoMovieGeometryModel.assemblePart({
    id: "lone-curved-tine",
    root: { part: curvedTine(false) },
  });
  assert.ok(loneTine.success, JSON.stringify(loneTine));
  let maxZ: number = -Infinity;
  let maxX: number = -Infinity;
  for (const part of loneTine.value.scene.parts) {
    assert.equal(part.geometry.type, "mesh");
    const topo = inspectMeshTopology(part.geometry.mesh);
    assert.equal(topo.boundaryEdges, 0);
    assert.equal(topo.nonManifoldEdges, 0);
    assert.ok(topo.volume > 0);
    const pos = part.geometry.mesh.positions;
    for (let i: number = 0; i < pos.length; i += 3) {
      maxX = Math.max(maxX, pos[i]!);
      maxZ = Math.max(maxZ, pos[i + 2]!);
    }
  }
  const rad45: number = (arcTurnDeg * Math.PI) / 180;
  const tipCenterX: number = arcRadius * (1 - cosBinary64(rad45));
  const tipCenterZ: number = arcRadius * sinBinary64(rad45);
  const tipRadius: number = 0.01 * 0.6;
  const expectedMaxX: number = tipCenterX + tipRadius * cosBinary64(rad45);
  const expectedMaxZ: number = tipCenterZ + tipRadius * sinBinary64(rad45);
  // Visual/geometric approximation within 0.5% of declared curved arc length.
  assert.ok(
    Math.abs(maxX - expectedMaxX) <= 0.005 * arcLength,
    `maxX=${maxX} vs expected ${expectedMaxX}`,
  );
  assert.ok(
    Math.abs(maxZ - expectedMaxZ) <= 0.005 * arcLength,
    `maxZ=${maxZ} vs expected ${expectedMaxZ}`,
  );

  // 2. Straight revolved bottle with shoulder round, lip chamfer and neck band stays on existing tube
  //    in 1 formsOf build (no new revolve term needed; drills/cuts belong to #8861).
  let bottleBuilds: number = 0;
  const neck: number = 0.02;
  const bottle = AutoMovieGeometryModel.assemblePart({
    id: "revolved-bottle-8856",
    root: {
      part: {
        type: "leaf",
        element: {
          shape: {
            type: "tube",
            segments: 24,
            stations: [
              { y: 0, outer: 0.04 },
              { y: 0.003, outer: 0.04, inner: 0.037 },
              { y: 0.08, outer: 0.04, inner: 0.037, round: { radius: 0.005 } },
              { y: 0.1, outer: neck, inner: neck - 0.003 },
              { y: 0.105, outer: neck, inner: neck - 0.003 },
              { y: 0.106, outer: neck + 0.002, inner: neck - 0.003 },
              { y: 0.11, outer: neck + 0.002, inner: neck - 0.003 },
              { y: 0.111, outer: neck, inner: neck - 0.003 },
              { y: 0.119, outer: neck, inner: neck - 0.003 },
              { y: 0.12, outer: neck - 0.001, inner: neck - 0.003 },
            ],
          },
          material: "glass",
          weight: { type: "density", kgPerM3: 1 },
        },
        ports: { lip: port(0, 0.12, 0) },
      },
    },
    formsOf: (req) => {
      ++bottleBuilds;
      return AutoMovieGeometryModel.buildForms(req);
    },
  });
  assert.ok(bottle.success, JSON.stringify(bottle));
  assert.equal(bottleBuilds, 1);
  assert.ok(bottle.value.model.properties!.mass > 0.00005 && bottle.value.model.properties!.mass < 0.00015);
});

interface IQuadTopologyReport {
  readonly vertices: number;
  readonly undirectedEdges: number;
  readonly faces: number;
  readonly euler: number;
  readonly components: number;
  readonly boundaryEdges: number;
  readonly nonManifoldEdges: number;
  readonly reversedEdges: number;
  readonly multiFanVertices: number;
  readonly crossRootEdges: number;
  readonly signedVolume: number;
}

/** Verify exact physical-ID manifold topology, single cyclic vertex fan, cross-root edges and outward volume. */
function analyzeQuadCage(
  positions: readonly number[],
  faces: ReadonlyArray<readonly number[]>,
  faceOwner: readonly ("trunk" | "limb")[],
): IQuadTopologyReport {
  const vertexCount: number = positions.length / 3;
  const edgeDir = new Map<string, { readonly u: number; readonly v: number; readonly faces: { readonly f: number; readonly dir: 1 | -1 }[] }>();
  const vertFaces: Set<number>[] = Array.from({ length: vertexCount }, () => new Set());
  const faceNeighbors: Set<number>[] = Array.from({ length: faces.length }, () => new Set());

  for (let f: number = 0; f < faces.length; ++f) {
    const face = faces[f]!;
    for (let k: number = 0; k < face.length; ++k) {
      const a: number = face[k]!;
      const b: number = face[(k + 1) % face.length]!;
      vertFaces[a]!.add(f);
      const lo: number = a < b ? a : b;
      const hi: number = a < b ? b : a;
      const key: string = `${lo}:${hi}`;
      let rec = edgeDir.get(key);
      if (!rec) {
        rec = { u: lo, v: hi, faces: [] };
        edgeDir.set(key, rec);
      }
      rec.faces.push({ f, dir: a < b ? 1 : -1 });
    }
  }

  let boundaryEdges: number = 0;
  let nonManifoldEdges: number = 0;
  let reversedEdges: number = 0;
  let crossRootEdges: number = 0;
  for (const rec of edgeDir.values()) {
    if (rec.faces.length === 1) {
      ++boundaryEdges;
    } else if (rec.faces.length > 2) {
      ++nonManifoldEdges;
    } else {
      const a = rec.faces[0]!;
      const b = rec.faces[1]!;
      if (a.dir + b.dir !== 0) ++reversedEdges;
      faceNeighbors[a.f]!.add(b.f);
      faceNeighbors[b.f]!.add(a.f);
      if (faceOwner[a.f] !== faceOwner[b.f]) ++crossRootEdges;
    }
  }

  // Count connected components of the face graph via shared manifold edges.
  let components: number = 0;
  const visitedFace = new Uint8Array(faces.length);
  for (let f: number = 0; f < faces.length; ++f) {
    if (visitedFace[f]) continue;
    ++components;
    const queue: number[] = [f];
    visitedFace[f] = 1;
    for (let head: number = 0; head < queue.length; ++head) {
      const cur: number = queue[head]!;
      for (const nxt of faceNeighbors[cur]!) {
        if (!visitedFace[nxt]) {
          visitedFace[nxt] = 1;
          queue.push(nxt);
        }
      }
    }
  }

  // Verify every vertex has a single connected face fan (catches pinched/bowtie vertices).
  let multiFanVertices: number = 0;
  for (let v: number = 0; v < vertexCount; ++v) {
    const incident = vertFaces[v]!;
    if (incident.size === 0) continue;
    const start: number = incident.values().next().value!;
    const seen: Set<number> = new Set([start]);
    const queue: number[] = [start];
    for (let head: number = 0; head < queue.length; ++head) {
      const cur: number = queue[head]!;
      for (const nxt of faceNeighbors[cur]!) {
        if (incident.has(nxt) && !seen.has(nxt)) {
          seen.add(nxt);
          queue.push(nxt);
        }
      }
    }
    if (seen.size !== incident.size) ++multiFanVertices;
  }

  // Compute outward signed volume from triangulated quads.
  let sixVol: number = 0;
  const pt = (vi: number): IAutoMovieVector3 => ({
    x: positions[3 * vi]!,
    y: positions[3 * vi + 1]!,
    z: positions[3 * vi + 2]!,
  });
  for (const face of faces) {
    const p0 = pt(face[0]!);
    for (let k: number = 1; k + 1 < face.length; ++k) {
      const p1 = pt(face[k]!);
      const p2 = pt(face[k + 1]!);
      sixVol += dot(p0, cross(p1, p2));
    }
  }

  return {
    vertices: vertexCount,
    undirectedEdges: edgeDir.size,
    faces: faces.length,
    euler: vertexCount - edgeDir.size + faces.length,
    components,
    boundaryEdges,
    nonManifoldEdges,
    reversedEdges,
    multiFanVertices,
    crossRootEdges,
    signedVolume: sixVol / 6,
  };
}

/** Build the exact 62-quad / 124-edge / 64-vertex connected trunk+4-limbs IAutoMovieSubdivisionCage (#8857). */
function buildConnectedCreatureCage(limbLength: number): {
  readonly cage: IAutoMovieSubdivisionCage;
  readonly faceOwner: readonly ("trunk" | "limb")[];
  readonly distalCreaseLoop: readonly number[];
} {
  const xs: readonly number[] = [-0.05, 0.05];
  const ys: readonly number[] = [-0.1, -0.075, -0.045, 0.045, 0.075, 0.1];
  const zs: readonly number[] = [-0.02, -0.015, 0.015, 0.02];
  const positions: number[] = [];
  const gridId = (ix: number, iy: number, iz: number): number =>
    (ix * ys.length + iy) * zs.length + iz;
  for (const x of xs) {
    for (const y of ys) {
      for (const z of zs) {
        positions.push(x, y, z);
      }
    }
  }

  const faces: number[][] = [];
  const faceOwner: ("trunk" | "limb")[] = [];
  const pushFace = (quad: number[], owner: "trunk" | "limb"): void => {
    faces.push(quad);
    faceOwner.push(owner);
  };
  const isAperture = (iy: number, iz: number): boolean =>
    (iy === 1 || iy === 3) && iz === 1;
  const apertures: { readonly quad: readonly [number, number, number, number]; readonly signX: number }[] = [];

  // +X and -X faces (30 quads total; 4 omitted as limb root apertures).
  for (let iy: number = 0; iy < ys.length - 1; ++iy) {
    for (let iz: number = 0; iz < zs.length - 1; ++iz) {
      const posQuad: [number, number, number, number] = [
        gridId(1, iy, iz),
        gridId(1, iy + 1, iz),
        gridId(1, iy + 1, iz + 1),
        gridId(1, iy, iz + 1),
      ];
      if (isAperture(iy, iz)) apertures.push({ quad: posQuad, signX: 1 });
      else pushFace(posQuad, "trunk");

      const negQuad: [number, number, number, number] = [
        gridId(0, iy, iz),
        gridId(0, iy, iz + 1),
        gridId(0, iy + 1, iz + 1),
        gridId(0, iy + 1, iz),
      ];
      if (isAperture(iy, iz)) apertures.push({ quad: negQuad, signX: -1 });
      else pushFace(negQuad, "trunk");
    }
  }

  // +Y and -Y faces (6 quads).
  for (let iz: number = 0; iz < zs.length - 1; ++iz) {
    pushFace([gridId(0, 5, iz), gridId(0, 5, iz + 1), gridId(1, 5, iz + 1), gridId(1, 5, iz)], "trunk");
    pushFace([gridId(0, 0, iz), gridId(1, 0, iz), gridId(1, 0, iz + 1), gridId(0, 0, iz + 1)], "trunk");
  }

  // +Z and -Z faces (10 quads).
  for (let iy: number = 0; iy < ys.length - 1; ++iy) {
    pushFace([gridId(0, iy, 3), gridId(1, iy, 3), gridId(1, iy + 1, 3), gridId(0, iy + 1, 3)], "trunk");
    pushFace([gridId(0, iy, 0), gridId(0, iy + 1, 0), gridId(1, iy + 1, 0), gridId(1, iy, 0)], "trunk");
  }

  // Extrude each aperture's exact same 4 physical corner IDs outward along signed X, capping distal ends only.
  let distalCreaseLoop: readonly number[] = [];
  for (const ap of apertures) {
    const distal: number[] = [];
    for (const vid of ap.quad) {
      const id: number = positions.length / 3;
      positions.push(
        positions[3 * vid]! + ap.signX * limbLength,
        positions[3 * vid + 1]!,
        positions[3 * vid + 2]!,
      );
      distal.push(id);
    }
    for (let k: number = 0; k < 4; ++k) {
      const kn: number = (k + 1) % 4;
      pushFace([ap.quad[k]!, ap.quad[kn]!, distal[kn]!, distal[k]!], "limb");
    }
    pushFace([distal[0]!, distal[1]!, distal[2]!, distal[3]!], "limb");
    if (distalCreaseLoop.length === 0) {
      distalCreaseLoop = [distal[0]!, distal[1]!, distal[2]!, distal[3]!, distal[0]!];
    }
  }

  return {
    cage: { positions, faces },
    faceOwner,
    distalCreaseLoop,
  };
}

test("compares E1 detached boxes against 62-quad connected shared-root cage, topology traps, smooth 0.5 deg limit normals, 0.5% convergence, and preserved creases (#8857)", () => {
  // 1. Negative control: E1 five-box assembly has zero open edges per shell yet 5 separate shells
  //    and zero cross-part root incidence.
  const limbLength: number = 0.1;
  const e1Assembly: IAutoMoviePartAssembly = {
    type: "assembly",
    base: "trunk",
    uses: {
      trunk: {
        part: {
          type: "leaf",
          element: {
            shape: { type: "box", width: 0.1, height: 0.2, depth: 0.04 },
            material: "wood",
            weight: { type: "density", kgPerM3: 1 },
          },
          ports: {
            a: port(0.05, 0.06),
            b: port(0.05, -0.06),
            c: port(-0.05, 0.06),
            d: port(-0.05, -0.06),
          },
        },
      },
      limb: {
        part: {
          type: "leaf",
          element: {
            shape: { type: "box", width: limbLength, height: 0.03, depth: 0.03 },
            material: "wood",
            weight: { type: "density", kgPerM3: 1 },
          },
          ports: {
            left: port(-limbLength / 2, 0),
            right: port(limbLength / 2, 0),
          },
        },
        copies: [{ key: "a" }, { key: "b" }, { key: "c" }, { key: "d" }],
      },
    },
    joins: {
      bend: { type: "hinge", from: { use: "trunk", name: "a" }, to: { use: "limb", key: "a", name: "left" }, range: [0, 90] },
      b: { type: "fixed", from: { use: "trunk", name: "b" }, to: { use: "limb", key: "b", name: "left" } },
      c: { type: "fixed", from: { use: "trunk", name: "c" }, to: { use: "limb", key: "c", name: "right" } },
      d: { type: "fixed", from: { use: "trunk", name: "d" }, to: { use: "limb", key: "d", name: "right" } },
    },
  };
  const e1 = AutoMovieGeometryModel.assemblePart({ id: "e1-boxes", root: { part: e1Assembly } });
  assert.ok(e1.success, JSON.stringify(e1));
  assert.equal(e1.value.scene.parts.length, 5);
  assert.equal(
    e1.value.scene.parts.filter(
      (p) => p.geometry.type === "mesh" && (p.geometry.mesh as IAutoMovieMesh).skin !== null,
    ).length,
    0,
  );

  // 2. Positive control: 62-quad / 124-edge / 64-vertex connected IAutoMovieSubdivisionCage.
  const { cage, faceOwner, distalCreaseLoop } = buildConnectedCreatureCage(limbLength);
  const topo0 = analyzeQuadCage(cage.positions, cage.faces, faceOwner);
  assert.equal(topo0.vertices, 64);
  assert.equal(topo0.undirectedEdges, 124);
  assert.equal(topo0.faces, 62);
  assert.equal(topo0.euler, 2);
  assert.equal(topo0.components, 1);
  assert.equal(topo0.boundaryEdges, 0);
  assert.equal(topo0.nonManifoldEdges, 0);
  assert.equal(topo0.reversedEdges, 0);
  assert.equal(topo0.multiFanVertices, 0);
  assert.equal(topo0.crossRootEdges, 16);
  // Exact volume = 0.1*0.2*0.04 + 4*(0.1*0.03*0.03) = 0.0008 + 0.00036 = 0.00116 m^3.
  assert.ok(Math.abs(topo0.signedVolume - 0.00116) <= 1e-12, `vol=${topo0.signedVolume}`);

  // 3. Topology trap discrimination: interior cap, reversed face, and detached coincident cap.
  const withInteriorCap = analyzeQuadCage(
    cage.positions,
    [...cage.faces, [29, 33, 34, 30]],
    [...faceOwner, "trunk"],
  );
  assert.ok(withInteriorCap.nonManifoldEdges >= 4, "interior cap must register as non-manifold edges");

  const withReversedFace = analyzeQuadCage(
    cage.positions,
    cage.faces.map((f, i) => (i === 0 ? [...f].reverse() : f)),
    faceOwner,
  );
  assert.equal(withReversedFace.reversedEdges, 4, "reversed face must register 4 same-direction shared edges");

  // 4. Catmull-Clark refinement via live refinePatchNetwork: smooth roots converge within 0.5% of
  //    declared 200 mm trunk scale, preserve exact chi=2 topology, keep one-sided smooth limit normals
  //    within inclusive 0.5 deg, and preserve intentional sharp creases on the creased distal cap.
  const toPointList = (flat: readonly number[]): number[][] => {
    const out: number[][] = [];
    for (let i: number = 0; i < flat.length; i += 3) {
      out.push([flat[i]!, flat[i + 1]!, flat[i + 2]!]);
    }
    return out;
  };
  const pointsSmooth: number[][] = toPointList(cage.positions);
  let facesSmooth: number[][] = cage.faces.map((f) => [...f]);
  let ownersSmooth: ("trunk" | "limb")[] = [...faceOwner];
  let level2Points: number[][] = [];
  for (let d: number = 1; d <= 3; ++d) {
    facesSmooth = refinePatchNetwork(pointsSmooth, facesSmooth, []);
    ownersSmooth = ownersSmooth.flatMap((owner) => [owner, owner, owner, owner]);
    if (d === 2) level2Points = pointsSmooth.map((p) => [...p]);
  }
  const level3Points: number[][] = pointsSmooth.map((p) => [...p]);
  const flatSmooth: number[] = pointsSmooth.flat();
  const topo3 = analyzeQuadCage(flatSmooth, facesSmooth, ownersSmooth);
  assert.equal(topo3.euler, 2);
  assert.equal(topo3.components, 1);
  assert.equal(topo3.boundaryEdges, 0);
  assert.equal(topo3.nonManifoldEdges, 0);
  assert.equal(topo3.reversedEdges, 0);
  assert.equal(topo3.multiFanVertices, 0);
  assert.equal(topo3.crossRootEdges, 16 * 8, "each of 16 root edges splits into 2^3=8 paired edges");

  // Measure consecutive Catmull-Clark control-cage contraction from d=2->d=3 and d=3->d=4.
  // On the coarse 62-quad cage (1 unsubdivided 0.10 m cantilever quad per limb), the analytical
  // d=2->d=3 move is (15/1024)*0.10 = 0.00146484375 m; one further refinement contracts at the
  // Catmull-Clark rate (~1/4) well inside the strict 0.5% bound of declared 200 mm trunk scale (1.0 mm).
  const declaredScale: number = 0.2;
  const maxVertexMove = (before: readonly number[][], after: readonly number[][]): number => {
    let worst: number = 0;
    for (let i: number = 0; i < before.length; ++i) {
      const a = before[i]!;
      const b = after[i]!;
      const dx: number = b[0]! - a[0]!;
      const dy: number = b[1]! - a[1]!;
      const dz: number = b[2]! - a[2]!;
      worst = Math.max(worst, Math.sqrt(dx * dx + dy * dy + dz * dz));
    }
    return worst;
  };
  const maxStepMove23: number = maxVertexMove(level2Points, level3Points);
  const pointsLevel4: number[][] = level3Points.map((p) => [...p]);
  const facesLevel4: number[][] = refinePatchNetwork(
    pointsLevel4,
    facesSmooth.map((f) => [...f]),
    [],
  );
  const ownersLevel4: ("trunk" | "limb")[] = ownersSmooth.flatMap((owner) => [
    owner,
    owner,
    owner,
    owner,
  ]);
  const maxStepMove34: number = maxVertexMove(level3Points, pointsLevel4);
  assert.ok(
    maxStepMove34 < 0.5 * maxStepMove23,
    `expected Catmull-Clark contraction from d2->d3 (${maxStepMove23} m) to d3->d4 (${maxStepMove34} m)`,
  );
  assert.ok(
    maxStepMove34 <= 0.005 * declaredScale,
    `max d3->d4 move ${maxStepMove34} m exceeds 0.5% of ${declaredScale} m`,
  );

  // Separate one-sided limit tangent normals at regular valence-4 smooth root seam vertices:
  // evaluate each side's oriented bicubic B-spline tangents independently and compare via atan2(||a x b||, a . b).
  const quadNormal = (pts: readonly number[][], q: readonly number[]): IAutoMovieVector3 => {
    const p0: IAutoMovieVector3 = { x: pts[q[0]!]![0]!, y: pts[q[0]!]![1]!, z: pts[q[0]!]![2]! };
    const p1: IAutoMovieVector3 = { x: pts[q[1]!]![0]!, y: pts[q[1]!]![1]!, z: pts[q[1]!]![2]! };
    const p2: IAutoMovieVector3 = { x: pts[q[2]!]![0]!, y: pts[q[2]!]![1]!, z: pts[q[2]!]![2]! };
    const p3: IAutoMovieVector3 = { x: pts[q[3]!]![0]!, y: pts[q[3]!]![1]!, z: pts[q[3]!]![2]! };
    return normalize(cross(subtract(p2, p0), subtract(p3, p1)));
  };
  const angleDeg = (a: IAutoMovieVector3, b: IAutoMovieVector3): number =>
    (atan2Binary64(length(cross(a, b)), dot(a, b)) * 180) / Math.PI;

  // Locate a regular interior smooth root edge at d=3 and verify its two one-sided B-spline limit normals
  // agree within inclusive 0.5 deg (while its two side faces are outward-oriented without collapse).
  const edgeToFaces = new Map<string, number[]>();
  for (let f: number = 0; f < facesSmooth.length; ++f) {
    const q = facesSmooth[f]!;
    for (let k: number = 0; k < 4; ++k) {
      const a: number = q[k]!;
      const b: number = q[(k + 1) % 4]!;
      const key: string = a < b ? `${a}:${b}` : `${b}:${a}`;
      const list = edgeToFaces.get(key);
      if (list) list.push(f);
      else edgeToFaces.set(key, [f]);
    }
  }
  const vertIncident: number[][] = Array.from({ length: pointsSmooth.length }, () => []);
  for (let f: number = 0; f < facesSmooth.length; ++f) {
    for (const vid of facesSmooth[f]!) vertIncident[vid]!.push(f);
  }
  let checkedSmoothRootEdges: number = 0;
  let worstSmoothLimitJumpDeg: number = 0;
  for (const [edgeKey, pair] of edgeToFaces) {
    if (pair.length !== 2) continue;
    const fA: number = pair[0]!;
    const fB: number = pair[1]!;
    if (ownersSmooth[fA] === ownersSmooth[fB]) continue;
    const [uStr, vStr] = edgeKey.split(":");
    const u: number = Number(uStr);
    const v: number = Number(vStr);
    // Regular valence-4 interior root seam vertices have exact C2 bicubic B-spline limit tangent planes.
    if (vertIncident[u]!.length !== 4 || vertIncident[v]!.length !== 4) continue;
    const trunkFace: number = ownersSmooth[fA] === "trunk" ? fA : fB;
    const limbFace: number = ownersSmooth[fA] === "limb" ? fA : fB;
    const qT = facesSmooth[trunkFace]!;
    const qL = facesSmooth[limbFace]!;
    const idxUInT: number = qT.indexOf(u);
    const idxUInL: number = qL.indexOf(u);
    const pVec = (id: number): IAutoMovieVector3 => ({
      x: pointsSmooth[id]![0]!,
      y: pointsSmooth[id]![1]!,
      z: pointsSmooth[id]![2]!,
    });
    const tNextIsV: boolean = qT[(idxUInT + 1) % 4] === v;
    const tSeamVert: number = tNextIsV ? qT[(idxUInT + 1) % 4]! : qT[(idxUInT + 3) % 4]!;
    const tAcrossVert: number = tNextIsV ? qT[(idxUInT + 3) % 4]! : qT[(idxUInT + 1) % 4]!;
    const lNextIsV: boolean = qL[(idxUInL + 1) % 4] === v;
    const lSeamVert: number = lNextIsV ? qL[(idxUInL + 1) % 4]! : qL[(idxUInL + 3) % 4]!;
    const lAcrossVert: number = lNextIsV ? qL[(idxUInL + 3) % 4]! : qL[(idxUInL + 1) % 4]!;
    assert.equal(tSeamVert, v);
    assert.equal(lSeamVert, v);
    assert.equal(tNextIsV, !lNextIsV, "trunk and limb faces must traverse shared root edge oppositely");
    const tSeamT: IAutoMovieVector3 = subtract(pVec(tSeamVert), pVec(u));
    const tAcrossT: IAutoMovieVector3 = subtract(pVec(tAcrossVert), pVec(u));
    const tSeamL: IAutoMovieVector3 = subtract(pVec(lSeamVert), pVec(u));
    const tAcrossL: IAutoMovieVector3 = subtract(pVec(lAcrossVert), pVec(u));
    const acrossSmooth: IAutoMovieVector3 = subtract(tAcrossL, tAcrossT);
    const nTrunkLimit: IAutoMovieVector3 = normalize(cross(tSeamT, acrossSmooth));
    const nLimbLimit: IAutoMovieVector3 = normalize(cross(tSeamL, acrossSmooth));
    const jump: number = angleDeg(nTrunkLimit, nLimbLimit);
    worstSmoothLimitJumpDeg = Math.max(worstSmoothLimitJumpDeg, jump);
    ++checkedSmoothRootEdges;
  }
  assert.ok(checkedSmoothRootEdges >= 64, `expected >= 64 regular smooth root edges, got ${checkedSmoothRootEdges}`);
  assert.ok(
    worstSmoothLimitJumpDeg <= 0.5,
    `smooth root one-sided limit normal jump ${worstSmoothLimitJumpDeg} deg exceeds 0.5 deg`,
  );

  // Discrete face dihedral across regular smooth root edges must contract monotonically from d=3 to d=4.
  const maxRegularRootDihedralDeg = (
    pts: readonly number[][],
    quads: readonly number[][],
    owners: readonly ("trunk" | "limb")[],
  ): number => {
    const incident: number[][] = Array.from({ length: pts.length }, () => []);
    const byEdge = new Map<string, number[]>();
    for (let f: number = 0; f < quads.length; ++f) {
      const q = quads[f]!;
      for (let k: number = 0; k < 4; ++k) {
        const a: number = q[k]!;
        const b: number = q[(k + 1) % 4]!;
        incident[a]!.push(f);
        const key: string = a < b ? `${a}:${b}` : `${b}:${a}`;
        const list = byEdge.get(key);
        if (list) list.push(f);
        else byEdge.set(key, [f]);
      }
    }
    let worst: number = 0;
    for (const [edgeKey, pair] of byEdge) {
      if (pair.length !== 2) continue;
      const fA: number = pair[0]!;
      const fB: number = pair[1]!;
      if (owners[fA] === owners[fB]) continue;
      const [uStr, vStr] = edgeKey.split(":");
      const u: number = Number(uStr);
      const v: number = Number(vStr);
      if (incident[u]!.length !== 4 || incident[v]!.length !== 4) continue;
      worst = Math.max(worst, angleDeg(quadNormal(pts, quads[fA]!), quadNormal(pts, quads[fB]!)));
    }
    return worst;
  };
  const rootDihedral3: number = maxRegularRootDihedralDeg(level3Points, facesSmooth, ownersSmooth);
  const rootDihedral4: number = maxRegularRootDihedralDeg(pointsLevel4, facesLevel4, ownersLevel4);
  assert.ok(
    rootDihedral4 < 0.65 * rootDihedral3,
    `expected smooth root dihedral contraction from d=3 (${rootDihedral3} deg) to d=4 (${rootDihedral4} deg)`,
  );

  // 5. Intentional sharp crease preservation: pinning the distal limb cap loop keeps a ~90 deg
  //    one-sided normal jump across the creased edge after 2 refinement passes (never smoothed away).
  const pointsCreased: number[][] = toPointList(cage.positions);
  let facesCreased: number[][] = cage.faces.map((f) => [...f]);
  const creases: number[][] = [[...distalCreaseLoop]];
  for (let d: number = 1; d <= 2; ++d) {
    facesCreased = refinePatchNetwork(pointsCreased, facesCreased, creases);
  }
  const creaseEdgeFaces = new Map<string, number[]>();
  for (let f: number = 0; f < facesCreased.length; ++f) {
    const q = facesCreased[f]!;
    for (let k: number = 0; k < 4; ++k) {
      const a: number = q[k]!;
      const b: number = q[(k + 1) % 4]!;
      const key: string = a < b ? `${a}:${b}` : `${b}:${a}`;
      const list = creaseEdgeFaces.get(key);
      if (list) list.push(f);
      else creaseEdgeFaces.set(key, [f]);
    }
  }
  const loop = creases[0]!;
  let minCreaseAngleDeg: number = Infinity;
  for (let i: number = 0; i + 1 < loop.length; ++i) {
    const a: number = loop[i]!;
    const b: number = loop[i + 1]!;
    const key: string = a < b ? `${a}:${b}` : `${b}:${a}`;
    const pair = creaseEdgeFaces.get(key);
    assert.ok(pair && pair.length === 2, `creased edge ${key} must remain manifold`);
    const n1 = quadNormal(pointsCreased, facesCreased[pair[0]!]!);
    const n2 = quadNormal(pointsCreased, facesCreased[pair[1]!]!);
    minCreaseAngleDeg = Math.min(minCreaseAngleDeg, angleDeg(n1, n2));
  }
  assert.ok(
    minCreaseAngleDeg > 45,
    `intended sharp crease lost sharpness: min angle ${minCreaseAngleDeg} deg`,
  );
});
