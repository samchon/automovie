import type {
  IAutoMovieFitSubdivisionDomain,
  IAutoMovieFitSubdivisionRegions,
  IAutoMovieSubdivisionCage,
  IAutoMovieSubdivisionLevel,
} from "@automovie/interface";

import { overflowsBinary64 } from "../binary64/overflowsBinary64";
import { admitSubdivisionCage } from "../subdivision-refinement/admitSubdivisionCage";
import { refineSubdivisionLevel } from "../subdivision-refinement/refineSubdivisionLevel";
import { fitSubdivisionDomain } from "./fitSubdivisionDomain";

/**
 * Fit disjoint source-face regions and compose their deltas on the joined
 * cage.
 *
 * The result has any whole number of levels, of which the fitted ones come
 * first. Each nonempty region names a disjoint set of source faces,
 * with finite samples and limit targets in cage-local metres. All constraint
 * vertices must belong to the region. An empty list uniformly refines the
 * original cage and returns zero fitting residual.
 *
 * Four edge-adjacent rings support each local solve. The support collar and
 * shared boundaries stay anchored. Globally refined topology, source-face
 * parameters and indexed UVs retain their identities. The result includes the
 * largest local equality residual. The caller checks the resulting shape,
 * intersections and poses.
 *
 * @throws Error for invalid depths, geometry or regions, or unrepresentable
 *   fitted coordinates and residuals.
 */
export function fitSubdivisionRegions(
  props: IAutoMovieFitSubdivisionRegions.IProps,
): IAutoMovieFitSubdivisionRegions.IResult {
  const { fitLevels, levels: requested }: typeof props = props;
  if (fitLevels < 1 || requested < fitLevels)
    throw new Error("fitted subdivision needs at least one fitted level and no fewer levels in all");
  const source: IAutoMovieSubdivisionLevel = admitSubdivisionCage(props.cage);
  const levels: IAutoMovieSubdivisionLevel[] = [source];
  for (let step: number = 0; step < fitLevels; step++)
    levels.push(refineSubdivisionLevel(levels[step]!));
  let output: IAutoMovieSubdivisionLevel = {
    ...levels[fitLevels]!,
    positions: [...levels[fitLevels]!.positions],
  };
  const faceCount: number = props.cage.faces.length;
  const adjacency: Array<Set<number>> = Array.from(
    { length: faceCount },
    (): Set<number> => new Set(),
  );
  for (let e: number = 0; e < source.topology.edgeSharpness.length; e++) {
    const left: number = source.topology.edgeCorners[2 * e]!;
    const right: number = source.topology.edgeCorners[2 * e + 1]!;
    if (right === -1) continue;
    const a: number = source.topology.cornerFaces[left]!;
    const b: number = source.topology.cornerFaces[right]!;
    adjacency[a]!.add(b);
    adjacency[b]!.add(a);
  }
  const owned: Set<number> = new Set();
  let maximumEqualityError: number = 0;
  let converged: boolean = true;
  for (const region of props.regions) {
    const inside: Set<number> = new Set();
    for (const f of region.faces) {
      if (f < 0 || f >= faceCount || owned.has(f))
        throw new Error(
          "fitting regions must name disjoint valid source faces",
        );
      owned.add(f);
      for (const vertex of props.cage.faces[f]!) inside.add(vertex);
    }
    if (!region.faces.size)
      throw new Error("fitting region must contain a face");
    for (const vertex of [
      ...region.samples.keys(),
      ...region.limitTargets.keys(),
      ...region.anchors,
    ])
      if (!inside.has(vertex))
        throw new Error(
          "fitting region constraint is outside its source vertices",
        );
    const selected: Set<number> = new Set(region.faces);
    let front: number[] = [...region.faces];
    // A Catmull-Clark control reaches two rings of faces however often it is
    // refined, and the limit of a fixed exterior vertex reads two rings more.
    for (let ring: number = 0; ring < 4; ring++) {
      const next: number[] = [];
      for (const f of front)
        for (const other of adjacency[f]!) {
          if (selected.has(other)) continue;
          selected.add(other);
          next.push(other);
        }
      front = next;
    }
    const globalFaces: number[] = [...selected].sort(
      (a: number, b: number): number => a - b,
    );
    const globalVertices: number[] = [];
    const localVertex: Map<number, number> = new Map();
    function index(v: number): number {
      let found: number | undefined = localVertex.get(v);
      if (found === undefined) {
        found = globalVertices.length;
        globalVertices.push(v);
        localVertex.set(v, found);
      }
      return found;
    }
    const faces: number[][] = globalFaces.map((f: number): number[] =>
      props.cage.faces[f]!.map(index),
    );
    const cropEdges: Set<string> = new Set();
    for (const face of faces)
      face.forEach((a: number, k: number): void => {
        const b: number = face[(k + 1) % 4]!;
        cropEdges.add(`${Math.min(a, b)},${Math.max(a, b)}`);
      });
    const creases: NonNullable<IAutoMovieSubdivisionCage["creases"]>[number][] =
      [];
    for (const crease of props.cage.creases ?? []) {
      const a: number | undefined = localVertex.get(crease.from);
      const b: number | undefined = localVertex.get(crease.to);
      if (
        a !== undefined &&
        b !== undefined &&
        cropEdges.has(`${Math.min(a, b)},${Math.max(a, b)}`)
      )
        creases.push({ from: a, to: b, sharpness: crease.sharpness });
    }
    const controls: number[] = globalVertices.flatMap((v: number): number[] =>
      props.cage.positions.slice(3 * v, 3 * v + 3),
    );
    const samples: number[] = globalVertices.flatMap((v: number): number[] => [
      ...(region.samples.get(v) ??
        props.cage.positions.slice(3 * v, 3 * v + 3)),
    ]);
    const anchors: boolean[] = globalVertices.map(
      (v: number): boolean => !inside.has(v) || region.anchors.has(v),
    );
    globalFaces.forEach((f: number, local: number): void => {
      if (!region.faces.has(f))
        for (const v of faces[local]!) anchors[v] = true;
    });
    const regionFaces: Set<number> = new Set(
      globalFaces.flatMap((f: number, i: number): number[] =>
        region.faces.has(f) ? [i] : [],
      ),
    );
    const fitted: IAutoMovieFitSubdivisionDomain.IResult = fitSubdivisionDomain(
      {
        cage: { positions: samples, faces, creases },
        refinements: fitLevels,
        controlPositions: controls,
        anchors,
        limitTargets: globalVertices.map(
          (v: number): readonly [number, number, number] | null =>
            region.limitTargets.get(v) ?? null,
        ),
        regionFaces,
      },
    );
    maximumEqualityError = Math.max(
      maximumEqualityError,
      fitted.maximumEqualityError,
    );
    converged &&= fitted.converged;
    let crop: IAutoMovieSubdivisionLevel = admitSubdivisionCage({
      positions: controls,
      faces,
      creases,
    });
    let vertexMap: number[] = globalVertices;
    let faceMap: number[] = globalFaces;
    for (let step: number = 0; step < fitLevels; step++) {
      const whole: IAutoMovieSubdivisionLevel = levels[step]!;
      const nextVertices: number[] = [...vertexMap];
      const nextFaces: number[] = [];
      faceMap.forEach((f: number, local: number): void => {
        for (let k: number = 0; k < 4; k++) {
          const lc: number = crop.topology.faceOffsets[local]! + k;
          const gc: number = whole.topology.faceOffsets[f]! + k;
          nextVertices[
            crop.topology.vertexCount + crop.topology.cornerEdges[lc]!
          ] = whole.topology.vertexCount + whole.topology.cornerEdges[gc]!;
          nextFaces[4 * local + k] = gc;
        }
        nextVertices[
          crop.topology.vertexCount + crop.topology.edgeSharpness.length + local
        ] =
          whole.topology.vertexCount + whole.topology.edgeSharpness.length + f;
      });
      crop = refineSubdivisionLevel(crop);
      vertexMap = nextVertices;
      faceMap = nextFaces;
    }
    vertexMap.forEach((global: number, local: number): void => {
      for (let axis: number = 0; axis < 3; axis++) {
        const delta: number =
          fitted.level.positions[3 * local + axis]! -
          crop.positions[3 * local + axis]!;
        output.positions[3 * global + axis]! += delta;
        // Detects overflow of this code's own delta composition, not an
        // invalid input, before an opposite infinity can meet it.
        if (
          overflowsBinary64(delta) ||
          overflowsBinary64(
            output.positions[3 * global + axis]!,
          )
        )
          throw new Error("Fitted subdivision arithmetic must remain finite");
      }
    });
  }
  for (let step: number = fitLevels; step < requested; step++)
    output = refineSubdivisionLevel(output);
  // Detects overflow of this code's own fit and refinement, not an invalid
  // input.
  if (
    maximumEqualityError === Infinity ||
    output.positions.some(overflowsBinary64) ||
    output.uvs?.some(overflowsBinary64)
  )
    throw new Error("Fitted subdivision arithmetic must remain finite");
  return { level: output, maximumEqualityError, converged };
}
