import { AutoMovieGeometryConvexHullOperations } from "@automovie/geometry";
import type {
  IAutoMovieGarmentWearer,
  IAutoMoviePhysicalHullFaces,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Measure a posed skin triangle's local concavity depth `d_cleft >= 0` along
 * its outward normal against the taut-membrane convex envelope of the wearer's
 * own torso wall:
 *
 * - `d_horizontal`: 2D convex hull of the single connected closed horizontal
 *   (XZ) body contour containing the face (gluteal cleft, inguinal crease,
 *   intermammary cleft; never bridges across arms or inter-thigh gap).
 * - `d_anterior`: 2D single-wall upper convex hull `s_env(y, z)` of the
 *   bounded anterior torso wall (`[waist, upper-chest] x [-halfTorsoZ,
 *   +halfTorsoZ]`, strictly `nx > 0.35`, zero anterior/posterior mixing and
 *   zero arm/neck/chin bridging), capturing both the inframammary overhang and
 *   the diagonal 3D intermammary-inframammary sternum saddle spanned by a taut
 *   knit panel.
 * - `d_posterior`: 1D sagittal upper convex envelope of the posterior lumbar /
 *   gluteal wall (`[seat, waist]`, strictly `nx < -0.35`).
 *
 * Convex, cylindrical, spherical, ellipsoidal, flat, and open surfaces
 * identically yield `0`, keeping the declared standoff slab unchanged
 * everywhere outside genuine anatomical concavities.
 */
export function prepareWearerCleftDepth(
  skin: ArrayLike<number>,
  indices: ArrayLike<number>,
  joints: IAutoMovieGarmentWearer["joints"],
): (face: readonly number[]) => number {
  const binSize: number = 0.01;
  const hipL = joints.leftUpperLeg;
  const hipR = joints.rightUpperLeg;
  const shL = joints.leftUpperArm;
  const shR = joints.rightUpperArm;
  const hasTorsoBand: boolean =
    hipL !== undefined &&
      hipR !== undefined &&
      shL !== undefined &&
      shR !== undefined;
  const hipY: number = hasTorsoBand ? 0.5 * (hipL!.y + hipR!.y) : -Infinity;
  const shY: number = hasTorsoBand ? 0.5 * (shL!.y + shR!.y) : Infinity;
  const bandMinY: number = hasTorsoBand ? hipY - 0.3 : -Infinity;
  const bandMaxY: number = hasTorsoBand ? shY + 0.05 : Infinity;
  const torsoSpan: number = hasTorsoBand ? shY - hipY : 0;
  // Same-wall vertical limits strictly below neck/clavicle and inside shoulders.
  const antMinY: number = hasTorsoBand ? hipY + 0.35 * torsoSpan : -Infinity;
  const antMaxY: number = hasTorsoBand ? hipY + 0.85 * torsoSpan : Infinity;
  const postMinY: number = hasTorsoBand ? hipY - 0.1 : -Infinity;
  const postMaxY: number = hasTorsoBand ? hipY + 0.45 * torsoSpan : Infinity;
  const midZ: number = hasTorsoBand ? 0.5 * (shL!.z + shR!.z) : 0;
  const halfTorsoZ: number = hasTorsoBand
    ? 0.42 * Math.abs(shL!.z - shR!.z)
    : Infinity;

  // Bucket posed skin triangles by 1 cm vertical slabs once per coverage call.
  const bins: Map<number, number[]> = new Map();
  const zBins: Map<number, number[]> = new Map();
  for (let i: number = 0; i < indices.length; i += 3) {
    const i0: number = 3 * indices[i]!;
    const i1: number = 3 * indices[i + 1]!;
    const i2: number = 3 * indices[i + 2]!;
    const y0: number = skin[i0 + 1]!;
    const y1: number = skin[i1 + 1]!;
    const y2: number = skin[i2 + 1]!;
    const lo: number = Math.min(y0, y1, y2);
    const hi: number = Math.max(y0, y1, y2);
    if (hi < bandMinY || lo > bandMaxY || lo === hi) continue;
    const b0: number = Math.floor(lo / binSize);
    const b1: number = Math.floor(hi / binSize);
    for (let b: number = b0; b <= b1; ++b) {
      let list: number[] | undefined = bins.get(b);
      if (list === undefined) {
        list = [];
        bins.set(b, list);
      }
      list.push(i);
    }
    const z0: number = skin[i0 + 2]!;
    const z1: number = skin[i1 + 2]!;
    const z2: number = skin[i2 + 2]!;
    const zlo: number = Math.min(z0, z1, z2);
    const zhi: number = Math.max(z0, z1, z2);
    if (zhi < midZ - halfTorsoZ || zlo > midZ + halfTorsoZ || zlo === zhi)
      continue;
    const zb0: number = Math.floor(zlo / binSize);
    const zb1: number = Math.floor(zhi / binSize);
    for (let zb: number = zb0; zb <= zb1; ++zb) {
      let list: number[] | undefined = zBins.get(zb);
      if (list === undefined) {
        list = [];
        zBins.set(zb, list);
      }
      list.push(i);
    }
  }

  // Per-call local caches (no module state).
  const slices: Map<number, readonly IHullLoop[]> = new Map();
  const sagittalSlices: Map<string, readonly ISagittalPoint[]> = new Map();
  let anteriorWallHulls: readonly IWallHull[] | undefined;

  function getAnteriorWallHulls(): readonly IWallHull[] {
    if (anteriorWallHulls !== undefined) return anteriorWallHulls;
    // Group anterior-wall triangles into connected mesh components (union-find
    // on vertex indices) so disjoint parts (e.g. a separate arm cylinder when
    // joints are omitted) never merge into one convex hull.
    const parent: Map<number, number> = new Map();
    function findRoot(v: number): number {
      let r: number = v;
      while (parent.get(r) !== r) r = parent.get(r)!;
      let cur: number = v;
      while (cur !== r) {
        const next: number = parent.get(cur)!;
        parent.set(cur, r);
        cur = next;
      }
      return r;
    }
    function unite(a: number, b: number): void {
      if (!parent.has(a)) parent.set(a, a);
      if (!parent.has(b)) parent.set(b, b);
      const ra: number = findRoot(a);
      const rb: number = findRoot(b);
      if (ra !== rb) parent.set(ra, rb);
    }
    const antVerts: number[] = [];
    for (let i: number = 0; i < indices.length; i += 3) {
      const a: number = indices[i]!;
      const b: number = indices[i + 1]!;
      const c: number = indices[i + 2]!;
      const i0: number = 3 * a;
      const i1: number = 3 * b;
      const i2: number = 3 * c;
      const y0: number = skin[i0 + 1]!;
      const y1: number = skin[i1 + 1]!;
      const y2: number = skin[i2 + 1]!;
      if (Math.max(y0, y1, y2) < antMinY || Math.min(y0, y1, y2) > antMaxY)
        continue;
      const z0: number = skin[i0 + 2]!;
      const z1: number = skin[i1 + 2]!;
      const z2: number = skin[i2 + 2]!;
      if (
        Math.max(z0, z1, z2) < midZ - halfTorsoZ ||
        Math.min(z0, z1, z2) > midZ + halfTorsoZ
      )
        continue;
      const x0: number = skin[i0]!;
      const x1: number = skin[i1]!;
      const x2: number = skin[i2]!;
      const ux: number = x1 - x0;
      const uy: number = y1 - y0;
      const uz: number = z1 - z0;
      const vx: number = x2 - x0;
      const vy: number = y2 - y0;
      const vz: number = z2 - z0;
      const tnx: number = uy * vz - uz * vy;
      const tny: number = uz * vx - ux * vz;
      const tnz: number = ux * vy - uy * vx;
      const tLen: number = Math.hypot(tnx, tny, tnz);
      if (tLen <= 0 || tnx <= 0.35 * tLen) continue;
      unite(a, b);
      unite(b, c);
      antVerts.push(a, b, c);
    }
    const compCells: Map<number, Map<string, IAutoMovieVector3>> = new Map();
    const compBounds: Map<
      number,
      { minX: number; maxX: number; minY: number; maxY: number; minZ: number; maxZ: number }
    > = new Map();
    for (let k: number = 0; k < antVerts.length; ++k) {
      const v: number = antVerts[k]!;
      const vxCoord: number = skin[3 * v]!;
      const vyCoord: number = skin[3 * v + 1]!;
      const vzCoord: number = skin[3 * v + 2]!;
      if (
        vyCoord < antMinY ||
        vyCoord > antMaxY ||
        Math.abs(vzCoord - midZ) > halfTorsoZ
      )
        continue;
      const root: number = findRoot(v);
      let cells: Map<string, IAutoMovieVector3> | undefined = compCells.get(
        root,
      );
      if (cells === undefined) {
        cells = new Map();
        compCells.set(root, cells);
        compBounds.set(root, {
          minX: Infinity,
          maxX: -Infinity,
          minY: Infinity,
          maxY: -Infinity,
          minZ: Infinity,
          maxZ: -Infinity,
        });
      }
      const bnd = compBounds.get(root)!;
      if (vxCoord < bnd.minX) bnd.minX = vxCoord;
      if (vxCoord > bnd.maxX) bnd.maxX = vxCoord;
      if (vyCoord < bnd.minY) bnd.minY = vyCoord;
      if (vyCoord > bnd.maxY) bnd.maxY = vyCoord;
      if (vzCoord < bnd.minZ) bnd.minZ = vzCoord;
      if (vzCoord > bnd.maxZ) bnd.maxZ = vzCoord;
      // Keep exact unmodified mesh vertex maximizing +X per 4 mm (y, z) cell so
      // Conv(S) <= Conv(V) always holds (guaranteeing margin <= 0 on convex shapes).
      const key: string = `${Math.round(vyCoord * 250)},${Math.round(vzCoord * 250)}`;
      const prev: IAutoMovieVector3 | undefined = cells.get(key);
      if (prev === undefined || vxCoord > prev.x)
        cells.set(key, { x: vxCoord, y: vyCoord, z: vzCoord });
    }
    const builtList: IWallHull[] = [];
    for (const [root, cells] of compCells) {
      if (cells.size < 4) continue;
      const bnd = compBounds.get(root)!;
      const points: IAutoMovieVector3[] = [...cells.values()];
      // Close the back of the single-wall heightfield with its 2D (y, z) boundary
      // hull shifted strictly behind minX so flat-backed 2D saddles are never
      // clipped from behind while upper hull faces stay identical to s_env(y, z).
      const yzHull: IPoint2[] = convexHull2D(
        points.map((p: IAutoMovieVector3): IPoint2 => ({ x: p.y, z: p.z })),
      );
      const floorX: number = bnd.minX - 0.1;
      for (const p of yzHull) points.push({ x: floorX, y: p.x, z: p.z });
      const built: IAutoMoviePhysicalHullFaces.IHull =
        AutoMovieGeometryConvexHullOperations.buildPhysicalHullFaces(
          points,
          false,
        );
      if (built.faces.length >= 4)
        builtList.push({ faces: built.faces, ...bnd });
    }
    anteriorWallHulls = builtList;
    return anteriorWallHulls;
  }

  function sliceAt(yKey: number): readonly IHullLoop[] {
    const cached: readonly IHullLoop[] | undefined = slices.get(yKey);
    if (cached !== undefined) return cached;
    const y: number = yKey / 1000;
    const tris: number[] | undefined = bins.get(Math.floor(y / binSize));
    if (tris === undefined || tris.length < 3) {
      slices.set(yKey, []);
      return [];
    }

    // Collect undirected cut segments keyed by 0.01 mm welded XZ coordinates.
    const pointOfKey: Map<string, IPoint2> = new Map();
    const adj: Map<string, string[]> = new Map();
    const keyOf = (x: number, z: number): string =>
      `${Math.round(x * 1e5)},${Math.round(z * 1e5)}`;

    for (let t: number = 0; t < tris.length; ++t) {
      const base: number = tris[t]!;
      const i0: number = 3 * indices[base]!;
      const i1: number = 3 * indices[base + 1]!;
      const i2: number = 3 * indices[base + 2]!;
      const y0: number = skin[i0 + 1]!;
      const y1: number = skin[i1 + 1]!;
      const y2: number = skin[i2 + 1]!;
      const a0: boolean = y0 >= y;
      const a1: boolean = y1 >= y;
      const a2: boolean = y2 >= y;
      const above: number = (a0 ? 1 : 0) + (a1 ? 1 : 0) + (a2 ? 1 : 0);
      if (above === 0 || above === 3) continue;

      let solo: number;
      let pairA: number;
      let pairB: number;
      if ((a0 && above === 1) || (!a0 && above === 2)) {
        solo = i0;
        pairA = i1;
        pairB = i2;
      } else if ((a1 && above === 1) || (!a1 && above === 2)) {
        solo = i1;
        pairA = i2;
        pairB = i0;
      } else {
        solo = i2;
        pairA = i0;
        pairB = i1;
      }
      const ys: number = skin[solo + 1]!;
      const ya: number = skin[pairA + 1]!;
      const yb: number = skin[pairB + 1]!;
      const ta: number = (y - ys) / (ya - ys);
      const tb: number = (y - ys) / (yb - ys);
      const ax: number = skin[solo]! + ta * (skin[pairA]! - skin[solo]!);
      const az: number = skin[solo +
        2]! +
        ta * (skin[pairA +
        2]! -
        skin[solo +
        2]!);
      const bx: number = skin[solo]! + tb * (skin[pairB]! - skin[solo]!);
      const bz: number = skin[solo +
        2]! +
        tb * (skin[pairB +
        2]! -
        skin[solo +
        2]!);
      const ka: string = keyOf(ax, az);
      const kb: string = keyOf(bx, bz);
      if (ka === kb) continue;
      if (!pointOfKey.has(ka)) pointOfKey.set(ka, { x: ax, z: az });
      if (!pointOfKey.has(kb)) pointOfKey.set(kb, { x: bx, z: bz });
      let la: string[] | undefined = adj.get(ka);
      if (la === undefined) {
        la = [];
        adj.set(ka, la);
      }
      if (!la.includes(kb)) la.push(kb);
      let lb: string[] | undefined = adj.get(kb);
      if (lb === undefined) {
        lb = [];
        adj.set(kb, lb);
      }
      if (!lb.includes(ka)) lb.push(ka);
    }

    // Walk strictly closed degree-2 cycles and compute each cycle's 2D convex hull.
    const visited: Set<string> = new Set();
    const loops: IHullLoop[] = [];
    for (const start of adj.keys()) {
      if (visited.has(start)) continue;
      const cycle: IPoint2[] = [];
      let prev: string | undefined;
      let curr: string | undefined = start;
      let closed: boolean = false;
      while (curr !== undefined) {
        if (visited.has(curr)) {
          if (curr === start && cycle.length >= 3) closed = true;
          break;
        }
        visited.add(curr);
        const neighbours: string[] | undefined = adj.get(curr);
        if (neighbours === undefined || neighbours.length !== 2) break;
        cycle.push(pointOfKey.get(curr)!);
        const next: string = neighbours[0] === prev
          ? neighbours[1]!
          : neighbours[0]!;
        prev = curr;
        curr = next;
      }
      if (!closed || cycle.length < 3) continue;
      const hull: IPoint2[] = convexHull2D(cycle);
      if (hull.length < 3) continue;
      let minX: number = Infinity;
      let maxX: number = -Infinity;
      let minZ: number = Infinity;
      let maxZ: number = -Infinity;
      for (const p of hull) {
        if (p.x < minX) minX = p.x;
        if (p.x > maxX) maxX = p.x;
        if (p.z < minZ) minZ = p.z;
        if (p.z > maxZ) maxZ = p.z;
      }
      loops.push({ loop: cycle, hull, minX, maxX, minZ, maxZ });
    }
    slices.set(yKey, loops);
    return loops;
  }

  function sagittalAt(
    zKey: number,
    sign: 1 | -1,
    minY: number,
    maxY: number,
  ): readonly ISagittalPoint[] {
    const cacheKey: string = `${sign > 0 ? "a" : "p"}:${zKey}`;
    const cached: readonly ISagittalPoint[] | undefined =
      sagittalSlices.get(cacheKey);
    if (cached !== undefined) return cached;
    const z: number = zKey / 1000;
    const tris: number[] | undefined = zBins.get(Math.floor(z / binSize));
    if (tris === undefined || tris.length < 3) {
      sagittalSlices.set(cacheKey, []);
      return [];
    }
    const pts: ISagittalPoint[] = [];
    for (let t: number = 0; t < tris.length; ++t) {
      const base: number = tris[t]!;
      const i0: number = 3 * indices[base]!;
      const i1: number = 3 * indices[base + 1]!;
      const i2: number = 3 * indices[base + 2]!;
      const y0: number = skin[i0 + 1]!;
      const y1: number = skin[i1 + 1]!;
      const y2: number = skin[i2 + 1]!;
      if (Math.max(y0, y1, y2) < minY || Math.min(y0, y1, y2) > maxY) continue;
      const z0: number = skin[i0 + 2]!;
      const z1: number = skin[i1 + 2]!;
      const z2: number = skin[i2 + 2]!;
      const a0: boolean = z0 >= z;
      const a1: boolean = z1 >= z;
      const a2: boolean = z2 >= z;
      const above: number = (a0 ? 1 : 0) + (a1 ? 1 : 0) + (a2 ? 1 : 0);
      if (above === 0 || above === 3) continue;
      // Restrict strictly to the same torso wall (anterior nx > 0 or posterior nx < 0).
      const x0: number = skin[i0]!;
      const x1: number = skin[i1]!;
      const x2: number = skin[i2]!;
      const ux: number = x1 - x0;
      const uy: number = y1 - y0;
      const uz: number = z1 - z0;
      const vx: number = x2 - x0;
      const vy: number = y2 - y0;
      const vz: number = z2 - z0;
      const tnx: number = uy * vz - uz * vy;
      const tny: number = uz * vx - ux * vz;
      const tnz: number = ux * vy - uy * vx;
      const tLen: number = Math.hypot(tnx, tny, tnz);
      if (tLen <= 0 || sign * tnx <= 0.35 * tLen) continue;

      let solo: number;
      let pairA: number;
      let pairB: number;
      if ((a0 && above === 1) || (!a0 && above === 2)) {
        solo = i0;
        pairA = i1;
        pairB = i2;
      } else if ((a1 && above === 1) || (!a1 && above === 2)) {
        solo = i1;
        pairA = i2;
        pairB = i0;
      } else {
        solo = i2;
        pairA = i0;
        pairB = i1;
      }
      const zs: number = skin[solo + 2]!;
      const za: number = skin[pairA + 2]!;
      const zb: number = skin[pairB + 2]!;
      const ta: number = (z - zs) / (za - zs);
      const tb: number = (z - zs) / (zb - zs);
      const ay: number = skin[solo +
        1]! +
        ta * (skin[pairA +
        1]! -
        skin[solo +
        1]!);
      const ax: number = skin[solo]! + ta * (skin[pairA]! - skin[solo]!);
      const by: number = skin[solo +
        1]! +
        tb * (skin[pairB +
        1]! -
        skin[solo +
        1]!);
      const bx: number = skin[solo]! + tb * (skin[pairB]! - skin[solo]!);
      if (ay >= minY && ay <= maxY) pts.push({ y: ay, s: sign * ax });
      if (by >= minY && by <= maxY) pts.push({ y: by, s: sign * bx });
    }
    const envelope: readonly ISagittalPoint[] = upperEnvelope1D(pts);
    sagittalSlices.set(cacheKey, envelope);
    return envelope;
  }

  function horizontalDepth(
    cx: number,
    cy: number,
    cz: number,
    uxN: number,
    uyN: number,
    uzN: number,
  ): number {
    const nXZ: number = Math.hypot(uxN, uzN);
    if (nXZ < 1e-3) return 0;
    const yKey: number = Math.round(cy * 1000);
    const loops: readonly IHullLoop[] = sliceAt(yKey);
    if (loops.length === 0) return 0;

    // Project (cx, cz) onto the exact slice plane y = yKey / 1000 along the
    // triangle's tangent plane so sloped convex surfaces (spheres, cones,
    // breasts) never pick up false positive depth from 1 mm height rounding.
    const dx: number = uxN / nXZ;
    const dz: number = uzN / nXZ;
    const dySlice: number = yKey / 1000 - cy;
    const shift: number = -(uyN / nXZ) * dySlice;
    const px: number = cx + shift * dx;
    const pz: number = cz + shift * dz;

    // Select the unique closed contour loop closest to this skin triangle
    // (isolates torso from arms and separates left/right thighs below crotch).
    let chosen: IHullLoop | undefined;
    let bestDist2: number = 0.008 * 0.008;
    for (const item of loops) {
      if (
        px < item.minX - 0.008 ||
        px > item.maxX + 0.008 ||
        pz < item.minZ - 0.008 ||
        pz > item.maxZ + 0.008
      )
        continue;
      const d2: number = minDistSqToLoop(px, pz, item.loop);
      if (d2 < bestDist2) {
        bestDist2 = d2;
        chosen = item;
      }
    }
    if (chosen === undefined) return 0;

    // Shoot horizontal ray along outward normal (dx, dz) from projected point
    // to exit the CCW convex hull; convex/flat points lie on/outside the hull
    // and immediately yield 0.
    const hull: readonly IPoint2[] = chosen.hull;
    let tExit: number = Infinity;
    for (let k: number = 0; k < hull.length; ++k) {
      const a: IPoint2 = hull[k]!;
      const b: IPoint2 = hull[(k + 1) % hull.length]!;
      // For CCW hull in (x, z), outward normal of edge a->b is (b.z - a.z, -(b.x - a.x)).
      const enx: number = b.z - a.z;
      const enz: number = -(b.x - a.x);
      const margin: number = (a.x - px) * enx + (a.z - pz) * enz;
      if (margin <= 0) return 0;
      const denom: number = dx * enx + dz * enz;
      if (denom > 0) {
        const t: number = margin / denom;
        if (t < tExit) tExit = t;
      }
    }
    if (tExit <= 1e-4 || tExit === Infinity) return 0;
    return tExit / Math.max(nXZ, 0.5);
  }

  function anteriorWallDepth(
    cx: number,
    cy: number,
    cz: number,
    uxN: number,
    uyN: number,
    uzN: number,
  ): number {
    if (
      uxN <= 0.35 ||
      cy <= antMinY ||
      cy >= antMaxY ||
      Math.abs(cz - midZ) > halfTorsoZ
    )
      return 0;
    const hulls = getAnteriorWallHulls();
    if (hulls.length === 0) return 0;
    // Shoot exact 3D ray c + t*n against the single connected anterior wall
    // component containing c. Any point on or outside any face has margin <= 0
    // and immediately yields 0.
    let best: number = 0;
    for (let h: number = 0; h < hulls.length; ++h) {
      const item = hulls[h]!;
      if (
        cx < item.minX - 0.01 ||
        cx > item.maxX + 0.01 ||
        cy < item.minY - 0.01 ||
        cy > item.maxY + 0.01 ||
        cz < item.minZ - 0.01 ||
        cz > item.maxZ + 0.01
      )
        continue;
      const faces: readonly IAutoMoviePhysicalHullFaces.IFace[] = item.faces;
      let tExit: number = Infinity;
      let inside: boolean = true;
      for (let k: number = 0; k < faces.length; ++k) {
        const f: IAutoMoviePhysicalHullFaces.IFace = faces[k]!;
        const margin: number =
          f.offset - (f.normal.x * cx + f.normal.y * cy + f.normal.z * cz);
        if (margin <= 0) {
          inside = false;
          break;
        }
        const denom: number =
          f.normal.x * uxN + f.normal.y * uyN + f.normal.z * uzN;
        if (denom > 0) {
          const t: number = margin / denom;
          if (t < tExit) tExit = t;
        }
      }
      if (inside && tExit > 1e-4 && tExit < Infinity && tExit > best)
        best = tExit;
    }
    return best;
  }

  function posteriorVerticalDepth(
    cx: number,
    cy: number,
    cz: number,
    uxN: number,
    uyN: number,
    uzN: number,
  ): number {
    if (uxN >= -0.35 || Math.abs(cz - midZ) > halfTorsoZ) return 0;
    if (cy <= postMinY || cy >= postMaxY) return 0;
    const nXY: number = Math.hypot(uxN, uyN);
    if (nXY < 1e-3) return 0;
    const zKey: number = Math.round(cz * 1000);
    const hull: readonly ISagittalPoint[] = sagittalAt(
      zKey,
      -1,
      postMinY,
      postMaxY,
    );
    if (hull.length < 2) return 0;
    if (cy <= hull[0]!.y || cy >= hull[hull.length - 1]!.y) return 0;
    const dzSlice: number = zKey / 1000 - cz;
    const cs: number = -(cx - (uzN / uxN) * dzSlice);
    const ds: number = -uxN / nXY;
    const dy: number = uyN / nXY;
    if (ds <= 1e-3) return 0;

    let tExit: number = Infinity;
    for (let k: number = 0; k + 1 < hull.length; ++k) {
      const a: ISagittalPoint = hull[k]!;
      const b: ISagittalPoint = hull[k + 1]!;
      const eny: number = -(b.s - a.s);
      const ens: number = b.y - a.y;
      const margin: number = (a.y - cy) * eny + (a.s - cs) * ens;
      if (margin <= 0) return 0;
      const denom: number = dy * eny + ds * ens;
      if (denom > 0) {
        const t: number = margin / denom;
        if (t < tExit) tExit = t;
      }
    }
    if (tExit <= 1e-4 || tExit === Infinity) return 0;
    return tExit / Math.max(nXY, 0.5);
  }

  return function cleftDepth(face: readonly number[]): number {
    const ux: number = face[3]! - face[0]!;
    const uy: number = face[4]! - face[1]!;
    const uz: number = face[5]! - face[2]!;
    const vx: number = face[6]! - face[0]!;
    const vy: number = face[7]! - face[1]!;
    const vz: number = face[8]! - face[2]!;
    const nx: number = uy * vz - uz * vy;
    const ny: number = uz * vx - ux * vz;
    const nz: number = ux * vy - uy * vx;
    const nLen: number = Math.hypot(nx, ny, nz);
    if (nLen <= 0) return 0;
    const uxN: number = nx / nLen;
    const uyN: number = ny / nLen;
    const uzN: number = nz / nLen;
    // Evaluate over centroid and all 3 vertices of the face: on any convex
    // polyhedron every vertex lies on the supporting plane (margin <= 0, so
    // all 4 return 0 identically), while on a steep concave cleft wall the
    // deepest corner of a finite triangle is not clipped by the shallower
    // centroid value.
    const cx: number = (face[0]! + face[3]! + face[6]!) / 3;
    const cy: number = (face[1]! + face[4]! + face[7]!) / 3;
    const cz: number = (face[2]! + face[5]! + face[8]!) / 3;
    const sample = (px: number, py: number, pz: number): number =>
      Math.max(
        horizontalDepth(px, py, pz, uxN, uyN, uzN),
        anteriorWallDepth(px, py, pz, uxN, uyN, uzN),
        posteriorVerticalDepth(px, py, pz, uxN, uyN, uzN),
      );
    return Math.max(
      sample(cx, cy, cz),
      sample(face[0]!, face[1]!, face[2]!),
      sample(face[3]!, face[4]!, face[5]!),
      sample(face[6]!, face[7]!, face[8]!),
    );
  };
}

interface IPoint2 {
  readonly x: number;
  readonly z: number;
}

interface ISagittalPoint {
  readonly y: number;
  readonly s: number;
}

interface IHullLoop {
  readonly loop: readonly IPoint2[];
  readonly hull: readonly IPoint2[];
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
}

interface IWallHull {
  readonly faces: readonly IAutoMoviePhysicalHullFaces.IFace[];
  readonly minX: number;
  readonly maxX: number;
  readonly minY: number;
  readonly maxY: number;
  readonly minZ: number;
  readonly maxZ: number;
}

/** Upper convex envelope of 1D points `(y, s)` maximizing `s` over `y`. */
function upperEnvelope1D(points: readonly ISagittalPoint[]): ISagittalPoint[] {
  if (points.length < 2) return [];
  const sorted: ISagittalPoint[] = points
    .slice()
    .sort((a, b) => (a.y !== b.y ? a.y - b.y : b.s - a.s));
  const hull: ISagittalPoint[] = [];
  for (const p of sorted) {
    if (hull.length > 0 && Math.abs(p.y - hull[hull.length - 1]!.y) <= 1e-7) {
      if (p.s > hull[hull.length - 1]!.s) hull[hull.length - 1] = p;
      continue;
    }
    while (hull.length >= 2) {
      const o: ISagittalPoint = hull[hull.length - 2]!;
      const a: ISagittalPoint = hull[hull.length - 1]!;
      // Keep strict clockwise (concave-down) turn in (y, s): cross <= 0 pops a.
      if ((a.y - o.y) * (p.s - o.s) - (a.s - o.s) * (p.y - o.y) >= 0) {
        hull.pop();
      } else {
        break;
      }
    }
    hull.push(p);
  }
  return hull;
}

function convexHull2D(points: readonly IPoint2[]): IPoint2[] {
  const sorted: IPoint2[] = points.slice().sort((a, b) => (a.x !== b.x
    ? a.x - b.x
    : a.z - b.z));
  const cross = (o: IPoint2, a: IPoint2, b: IPoint2): number =>
    (a.x - o.x) * (b.z - o.z) - (a.z - o.z) * (b.x - o.x);
  const lower: IPoint2[] = [];
  for (const p of sorted) {
    while (
      lower.length >= 2 &&
      cross(lower[lower.length - 2]!, lower[lower.length - 1]!, p) <= 0
    )
      lower.pop();
    lower.push(p);
  }
  const upper: IPoint2[] = [];
  for (let i: number = sorted.length - 1; i >= 0; --i) {
    const p: IPoint2 = sorted[i]!;
    while (
      upper.length >= 2 &&
      cross(upper[upper.length - 2]!, upper[upper.length - 1]!, p) <= 0
    )
      upper.pop();
    upper.push(p);
  }
  lower.pop();
  upper.pop();
  return [...lower, ...upper];
}

function minDistSqToLoop(
  x: number,
  z: number,
  loop: readonly IPoint2[],
): number {
  let best: number = Infinity;
  for (let k: number = 0; k < loop.length; ++k) {
    const a: IPoint2 = loop[k]!;
    const b: IPoint2 = loop[(k + 1) % loop.length]!;
    const ex: number = b.x - a.x;
    const ez: number = b.z - a.z;
    const len2: number = ex * ex + ez * ez;
    const t: number = len2 > 0
      ? Math.max(0, Math.min(1, ((x - a.x) * ex + (z - a.z) * ez) / len2))
      : 0;
    const dx: number = a.x + t * ex - x;
    const dz: number = a.z + t * ez - z;
    const d2: number = dx * dx + dz * dz;
    if (d2 < best) best = d2;
  }
  return best;
}
