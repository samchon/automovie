import {
  AutoMovieGeometryMeshInspectionOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanSkinInstance,
  IAutoMovieHumanSkinInstanceSnapshot,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieMesh,
  IAutoMovieMeshPhysicalVertices,
} from "@automovie/interface";

import type { IHumanSurfaceNet } from "../profile-loft/IHumanSurfaceNet";
import { checkHumanCutBoundary } from "../skin-net/checkHumanCutBoundary";
import { indexHumanEdgeIntervals } from "../skin-net/indexHumanEdgeIntervals";
import { indexHumanRims } from "../skin-net/indexHumanRims";
import { HUMAN_MOUTH_LINING_OWNERS } from "../skin-rig/HUMAN_MOUTH_LINING_OWNERS";
import { HUMAN_SKIN_ACCURACY } from "../skin-rig/HUMAN_SKIN_ACCURACY";
import { humanSkinPhysicalRows } from "../skin-rig/humanSkinPhysicalRows";
import { listLinkParents } from "../skin-rig/listLinkParents";
import type { IHumanContactInspection } from "./IHumanContactInspection";
import type { IHumanContactTrace } from "./IHumanContactTrace";
import type { IHumanSelfContact } from "./IHumanSelfContact";
import type { IHumanTissue } from "./IHumanTissue";
import type { IHumanTissuePlace } from "./IHumanTissuePlace";
import { carryHumanLinks } from "./carryHumanLinks";
import { humanContactClearance } from "./humanContactClearance";
import { humanRegionMembers } from "./humanRegionMembers";
import { inspectHumanContactNormals } from "./inspectHumanContactNormals";
import { placeHumanPress } from "./placeHumanPress";
import { prepareHumanTissue } from "./prepareHumanTissue";
import { readHumanSelfContactRegions } from "./readHumanSelfContactRegions";

/**
 * Prepare self-contact over a prepared Human skin: its body skin, then its eye
 * globes and its mouth parts, as one surface split into regions.
 *
 * The rest surface is read from a rest instance, where every part sits as the
 * viewer draws it. Measurement belongs to tests and captures; the render never
 * runs it.
 */
export function prepareHumanSelfContact(
  prepared: IAutoMovieHumanPreparedSkin & { readonly surfaceNet?: IHumanSurfaceNet },
): IHumanSelfContact {
  const body: IAutoMovieMesh = prepared.bodyMesh;
  let addresses: ReturnType<typeof indexHumanRims> | undefined;
  let intervals: ReturnType<typeof indexHumanEdgeIntervals> | undefined;
  const cutEdges = new Map<number, IHumanContactTrace["corners"][number]["cut"]>();
  if (body.skin === null || body.skin === undefined)
    throw new Error("Self-contact needs the prepared body's skin.");
  const parts: { name: string; mesh: IAutoMovieMesh }[] = [
    ...prepared.eyeMeshes,
    ...prepared.mouthMeshes,
  ].map((part) => ({ name: part.name, mesh: part.mesh }));
  const meshPositionsLength = (mesh: IAutoMovieMesh): number =>
    mesh.positions.length;
  const bodyLength: number = meshPositionsLength(body);
  const bodyCount: number = bodyLength / 3;
  const net = prepared.surfaceNet;
  if (net?.cuts?.length && net.splits.length) intervals = indexHumanEdgeIntervals(net);
  for (const claim of net?.cuts ?? []) {
    checkHumanCutBoundary(claim, bodyCount, prepared.owners.length);
    const { owner, occurrence, edges } = claim;
    const name = prepared.owners[owner]!;
    for (let i = 0; i < edges.length; i += 2) {
      const a = edges[i]!, b = edges[i + 1]!;
      if (intervals?.(a, b) === null)
        throw new Error("Superseded or ambiguous physical cut edge in self-contact.");
      if (cutEdges.has(a * bodyCount + b))
        throw new Error("Multiply owned physical cut edge in self-contact.");
      cutEdges.set(a * bodyCount + b, { owner: name, occurrence, forward: true });
      cutEdges.set(b * bodyCount + a, { owner: name, occurrence, forward: false });
    }
  }
  if (prepared.coordinates.length !== bodyLength)
    throw new Error("Self-contact requires the prepared material coordinates.");
  const partNames: readonly string[] = parts.map(
    (part: { name: string; mesh: IAutoMovieMesh }): string => part.name,
  );
  const paths: string[] = ["body", ...partNames];
  if (new Set(paths).size !== paths.length)
    throw new Error("Ambiguous prepared part name.");
  const partLengths: Int32Array = Int32Array.from(
    parts,
    (part: { name: string; mesh: IAutoMovieMesh }): number =>
      meshPositionsLength(part.mesh),
  );
  let vertexCount: number = bodyCount;
  for (let i: number = 0; i < partLengths.length; ++i)
    vertexCount += partLengths[i]! / 3;

  const place = (instance: IAutoMovieHumanSkinInstance): Float64Array => {
    if (instance.prepared !== prepared)
      throw new Error("A different prepared skin has no bound correspondence.");
    const positions: Float64Array = new Float64Array(3 * vertexCount);
    positions.set(instance.positions(), 0);
    let at: number = bodyLength;
    for (let i: number = 0; i < partNames.length; ++i) {
      positions.set(instance.partPositions(partNames[i]!), at);
      at += partLengths[i]!;
    }
    return positions;
  };

  const rest: IAutoMovieHumanSkinInstance = prepared.instantiate();
  let positions: Float64Array;
  try {
    positions = place(rest);
  } finally {
    rest.dispose();
  }
  // A mesh without indices lists its triangles as consecutive vertex triples.
  const triangles = (mesh: IAutoMovieMesh): ArrayLike<number> =>
    mesh.indices ??
    Int32Array.from(
      { length: meshPositionsLength(mesh) / 3 },
      (_, v: number): number => v,
    );
  const pieces: ArrayLike<number>[] = [
    body,
    ...parts.map((part) => part.mesh),
  ].map(triangles);
  const indices: Int32Array = new Int32Array(
    pieces.reduce(
      (sum: number, piece: ArrayLike<number>): number => sum + piece.length,
      0,
    ),
  );
  let triangleAt: number = 0;
  let vertexAt: number = 0;
  pieces.forEach((piece: ArrayLike<number>, at: number): void => {
    const count: number = (at === 0 ? bodyLength : partLengths[at - 1]!) / 3;
    if (piece.length % 3 !== 0)
      throw new Error("Incomplete prepared triangle.");
    for (let k: number = 0; k < piece.length; ++k) {
      const vertex: number = piece[k]!;
      if (!Number.isSafeInteger(vertex) || vertex < 0 || vertex >= count)
        throw new Error("Triangle outside the prepared part.");
      indices[triangleAt++] = vertex + vertexAt;
    }
    vertexAt += count;
  });
  // Geometry interns (domain, id) across parts. Only the references into
  // the concatenated source table change, including for rigid eye pieces.
  const physicalVertices: IAutoMovieMeshPhysicalVertices = {
    sources: [],
    vertices: [],
  };
  let offset: number = 0;
  humanSkinPhysicalRows(prepared, (_mesh, rows, count): void => {
    if (count > Number.MAX_SAFE_INTEGER - offset)
      throw new Error("Too many physical sources for the joined skin.");
    for (const source of rows.sources) physicalVertices.sources.push(source);
    for (const row of rows.vertices)
      physicalVertices.vertices.push(offset + row!);
    offset += count;
  });
  const { regions, vertexRegions } = readHumanSelfContactRegions({
    skin: body.skin,
    carriers: carryHumanLinks(listLinkParents(prepared.model.rig!.rig)),
    owners: prepared.owners,
    coordinates: prepared.coordinates,
    lining: HUMAN_MOUTH_LINING_OWNERS,
    parts: parts.map((part) => ({
      name: part.name,
      vertexCount: meshPositionsLength(part.mesh) / 3,
    })),
  });
  const surface: AutoMovieGeometryMeshInspectionOperations.IMeshRegionContact = AutoMovieGeometryMeshInspectionOperations.prepareMeshRegionContact(
    {
      positions,
      indices,
      physicalVertices,
      regions,
      vertexRegions,
    },
    // Each side stops at the clearance, so two of them lie between faces that touch.
    2 * (body.contact?.clearance ?? humanContactClearance(HUMAN_SKIN_ACCURACY)),
  );
  const members = humanRegionMembers(vertexRegions);
  const tissueOf: (region: string, vertex: number) => IHumanTissue | null =
    prepareHumanTissue(prepared, positions, regions, vertexRegions, members);
  return {
    ...surface,
    parts: partNames,
    place,
    tissue(
      pair: AutoMovieGeometryMeshInspectionOperations.IRegionContactPair,
      posed: ArrayLike<number>,
    ): readonly [IHumanTissuePlace, IHumanTissuePlace] | null {
      const vertices: readonly [number, number] | null = placeHumanPress(
        pair, posed, surface, vertexRegions, members,
      );
      if (vertices === null) return null;
      const [first, second] = vertices;
      return [
        { vertex: first, tissue: tissueOf(pair.regions[0], first) },
        { vertex: second, tissue: tissueOf(pair.regions[1], second) },
      ];
    },
    inspect(
      instance: IAutoMovieHumanSkinInstance,
      observe?: Parameters<IHumanSelfContact["inspect"]>[1],
    ): IHumanContactInspection | { readonly kind: "unknown" } {
      if (instance.prepared !== prepared) return { kind: "unknown" };
      observe?.("placing");
      const posed: Float64Array = place(instance);
      observe?.("placed");
      const snapshot: IAutoMovieHumanSkinInstanceSnapshot = instance.snapshot();
      observe?.("measuring");
      const measurement: AutoMovieGeometryMeshInspectionOperations.IRegionContactMeasurement = surface.measure(posed);
      observe?.("measured");
      return {
        kind: "placed",
        positions: posed,
        measurement,
        model: {
          pose: JSON.stringify(snapshot.pose),
          parts: paths.map((
            path: string,
          ): IAutoMovieInspectionDiagnostics.IPart => ({
            path,
            inputs: {
              revision: prepared.revision || null,
              producer: null,
              topology: null,
            },
          })),
        },
        trace(
          triangle: number,
          bodyNormals?: ArrayLike<number>,
        ): IHumanContactTrace {
          const topology: IHumanContactTrace["topology"] = measurement.inspect(triangle);
          let part: number = 0;
          let local: number = triangle;
          let first: number = 0;
          while (local >= pieces[part]!.length / 3) {
            local -= pieces[part]!.length / 3;
            first += (part === 0 ? bodyLength : partLengths[part - 1]!) / 3;
            ++part;
          }
          const vertices: number[] = [
            surface.indices[3 * triangle]!,
            surface.indices[3 * triangle + 1]!,
            surface.indices[3 * triangle + 2]!,
          ];
          return {
            part: paths[part]!,
            triangle: local,
            region: surface.regions[surface.triangleRegions[triangle]!]!,
            topology,
            corners: vertices.map((
              vertex: number,
              corner: number,
            ): IHumanContactTrace["corners"][number] => {
              const i: number = 3 * vertex;
              const rims = part === 0 && prepared.surfaceNet
                ? (addresses ??= indexHumanRims(prepared.surfaceNet, bodyLength / 3)).get(vertex)
                : undefined;
              const end = vertices[(corner + 1) % 3]!;
              const cut = part === 0 ? cutEdges.get(vertex * bodyCount + end) : undefined;
              const interval = part === 0 && prepared.surfaceNet
                ? (intervals ??= indexHumanEdgeIntervals(prepared.surfaceNet))(vertex, end)
                : undefined;
              return {
                ...(rims && { rims }),
                ...(cut && { cut }),
                ...(interval !== undefined && { interval }),
                vertex: vertex - first,
                rest: [positions[i]!, positions[i + 1]!, positions[i + 2]!],
                posed: [posed[i]!, posed[i + 1]!, posed[i + 2]!],
                material: part === 0 ? prepared.coordinate(vertex) : null,
              };
            }),
            normalOnly: part === 0 && bodyNormals !== undefined
              ? inspectHumanContactNormals(vertices, positions, posed,
                  body.normals, bodyNormals)
              : null,
          };
        },
      };
    },
  };
}
