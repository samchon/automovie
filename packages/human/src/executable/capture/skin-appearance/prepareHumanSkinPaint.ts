import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanPreparedSkinEye,
} from "@automovie/interface";
import type { IAutoMovieRenderModelInstance } from "@automovie/render";
import * as THREE from "three";

import type { IHumanIrisPaint } from "../../../internal/skin-appearance/IHumanIrisPaint";
import type { IHumanSkinPaint } from "../../../internal/skin-appearance/IHumanSkinPaint";
import { listHumanBodyPieces } from "../listHumanBodyPieces";
import type { IHumanSkinPainter } from "./IHumanSkinPainter";
import type { IHumanSkinPiece } from "./IHumanSkinPiece";
import type { IHumanSkinSurface } from "./IHumanSkinSurface";

/**
 * Paint a private capture template's skin and globes with one live instance.
 *
 * The body has no UVs. Three multiplies the material base by a per-vertex
 * linear RGB factor, so the base takes the skin albedo and listed vertices
 * take their factors in that attribute. Every drawn copy of a body vertex,
 * in the static body and its moving regions, takes the factor of its source
 * vertex. Each globe's factors replace its colour buffer. Shader hooks,
 * contact, skinning, morphs and positions keep operating unchanged.
 *
 * The template's arrays may be views of the prepared skin, so they are never
 * written. This layer replaces them with its own copies and rewrites those in
 * place. Do not share this template or change its skin material until disposal
 * restores the original arrays, colours and reflection.
 */
export function prepareHumanSkinPaint(
  instance: IAutoMovieRenderModelInstance,
  prepared: Pick<IAutoMovieHumanPreparedSkin, "bodyMesh" | "eyeMeshes">,
): IHumanSkinPainter {
  const body: IHumanSkinPiece[] = [];
  const eyes: Map<string, IHumanSkinPiece> = new Map();
  const surfaces: IHumanSkinSurface[] = [];
  let collected: boolean = false;
  let count: number = 0;
  let active: IHumanSkinPaint | undefined;
  // Drawn slot and listed row pairs per body piece, for the list last written.
  let slots: Int32Array[] = [];
  let written: Uint32Array | undefined;
  let disposed: boolean = false;

  function piece(
    mesh: THREE.Mesh,
    vertices: number,
    source: unknown,
  ): IHumanSkinPiece {
    const attribute: THREE.BufferAttribute | THREE.InterleavedBufferAttribute =
      mesh.geometry.getAttribute("color");
    if (!(mesh.material instanceof
      THREE.MeshPhysicalMaterial) || !mesh.material.vertexColors ||
        !(attribute instanceof
          THREE.BufferAttribute) || attribute.itemSize !== 3 ||
        !(attribute.array instanceof Float32Array))
      throw new Error("Skin paint requires linear RGB vertex factors on a physical surface.");
    if (source !== undefined && !(source instanceof Int32Array))
      throw new Error("Unsupported body vertex mapping.");
    if (attribute.count !== (source?.length ?? vertices))
      throw new Error("The drawn surface does not match the prepared skin.");
    return { attribute, source, original: attribute.array };
  }

  function collect(): void {
    count =
      prepared.bodyMesh.positions.length / 3;
    const root: THREE.Object3D | undefined = instance.model.parts.get("body");
    if (!(root instanceof
      THREE.Mesh))
      throw new Error("Missing drawn body for skin paint.");
    const found: IHumanSkinPiece[] = [];
    const materials: IHumanSkinSurface[] = [];
    for (const mesh of listHumanBodyPieces(root)) {
      if (!(mesh instanceof
        THREE.Mesh))
        throw new Error("Unsupported drawn skin region.");
      found.push(
        piece(mesh, count, mesh.geometry.userData.automovieSourceVertices),
      );
      const material: THREE.MeshPhysicalMaterial = mesh.material as THREE.MeshPhysicalMaterial;
      if (
        !materials.some((entry: IHumanSkinSurface): boolean => entry.material === material)
      )
        materials.push({
          material, color: material.color.clone(), roughness: material.roughness,
          specularIntensity: material.specularIntensity, ior: material.ior,
        });
    }
    const globes: [string, IHumanSkinPiece][] = prepared.eyeMeshes.map(
      (eye: IAutoMovieHumanPreparedSkinEye): [string, IHumanSkinPiece] => {
        const mesh: THREE.Object3D | undefined = instance.model.parts.get(eye.name);
        if (!(mesh instanceof THREE.Mesh))
          throw new Error(`Missing drawn globe ${eye.name}.`);
        const vertices: number =
          eye.mesh.positions.length / 3;
        return [eye.name, piece(mesh, vertices, undefined)];
      },
    );
    body.push(...found);
    surfaces.push(...materials);
    for (const [name, globe] of globes) eyes.set(name, globe);
    collected = true;
  }

  function show(entry: IHumanSkinPiece, array: Float32Array): void {
    entry.attribute.array = array;
    entry.attribute.clearUpdateRanges();
    entry.attribute.needsUpdate = true;
  }

  function writeBody(paint: IHumanSkinPaint): void {
    // Map a new vertex list to drawn slots once; factor edits reuse them.
    if (written !== paint.vertices) {
      const rows: Int32Array = new Int32Array(count).fill(-1);
      paint.vertices.forEach((vertex: number, row: number): void => {
        if (vertex >= count || (row > 0 && vertex <= paint.vertices[row - 1]!))
          throw new RangeError("Invalid sparse skin vertex order.");
        rows[vertex] = row;
      });
      slots = body.map((entry: IHumanSkinPiece): Int32Array => {
        const found: number[] = [];
        const length: number = entry.original.length / 3;
        for (let local: number = 0; local < length; ++local) {
          const row: number = rows[entry.source === undefined ? local : entry.source[local]!]!;
          if (row >= 0) found.push(local, row);
        }
        return Int32Array.from(found);
      });
      for (const entry of body) {
        // A different vertex list leaves stale slots from the last one.
        if (entry.painted === undefined) entry.painted = entry.original.slice();
        else entry.painted.set(entry.original);
      }
      written = paint.vertices;
    }
    body.forEach((entry: IHumanSkinPiece, index: number): void => {
      const output: Float32Array = entry.painted!;
      const found: Int32Array = slots[index]!;
      for (let i: number = 0; i < found.length; i += 2) {
        const local: number = 3 * found[i]!;
        const row: number = 3 * found[i + 1]!;
        output[local] = paint.factors[row]!;
        output[local + 1] = paint.factors[row + 1]!;
        output[local + 2] = paint.factors[row + 2]!;
      }
      show(entry, output);
    });
  }

  function restore(entry: IHumanSkinPiece): void {
    if (entry.attribute.array !== entry.original) show(entry, entry.original);
  }

  function holder(entry: IHumanSkinPiece, shown: boolean): void {
    const expected: Float32Array = shown ? entry.painted! : entry.original;
    if (entry.attribute.array !== expected)
      throw new Error("Another paint layer holds the skin colours; dispose it before changing skin appearance.");
  }

  // Linear light cannot be negative. Conversion to Float32 can overflow.
  const factor = (value: number): boolean => value >= 0 && value !== Infinity;
  return {
    apply(paint: IHumanSkinPaint | undefined): void {
      if (disposed || instance.disposed)
        throw new Error("Skin paint is no longer active.");
      if (paint === active) return;
      if (paint !== undefined) {
        if (paint.bodyMesh !== prepared.bodyMesh)
          throw new RangeError("Skin paint belongs to a different skin.");
        // Arrays are immutable once issued, so only a new one is scanned.
        if (paint.factors.length !== 3 * paint.vertices.length ||
            (paint.factors !== active?.factors && !paint.factors.every(factor)))
          throw new RangeError("Missing or invalid skin factors.");
        if (
          paint.base !== null && !paint.base.every((value: number): boolean => value >= 0 && value <= 1)
        )
          throw new RangeError("Skin base outside linear albedo.");
        if (
          paint.roughness !== null && (paint.roughness < 0 || paint.roughness > 1)
        )
          throw new RangeError("Skin roughness outside the material contract.");
        if (
          paint.specularIntensity !== null && (paint.specularIntensity < 0 || paint.specularIntensity > 1)
        )
          throw new RangeError("Skin reflection outside the material contract.");
        if (paint.ior !== null && paint.ior < 1)
          throw new RangeError("Skin refraction outside the material contract.");
      }
      if (!collected) collect();
      for (
        const globe of
        paint?.eyes === active?.eyes ? [] : (paint?.eyes ?? [])
      ) {
        const entry: IHumanSkinPiece | undefined = eyes.get(globe.name);
        if (entry === undefined || globe.factors.length !== entry.original.length ||
            !globe.factors.every(factor))
          throw new RangeError(`Iris paint does not match the globe ${globe.name}.`);
      }
      const bodyShown: boolean = (active?.vertices.length ?? 0) > 0;
      const bodyNext: boolean = (paint?.vertices.length ?? 0) > 0;
      const bodyChanged: boolean = bodyShown !== bodyNext ||
        (bodyNext && (active!.vertices !== paint!.vertices || active!.factors !== paint!.factors));
      const baseChanged: boolean = (active?.base ?? null) !== (paint?.base ?? null);
      const eyesChanged: boolean = (active?.eyes ?? EMPTY) !== (paint?.eyes ?? EMPTY);
      // Another layer divides by the drawn base and copies these buffers.
      // Replacing either beneath it would leave its result stale.
      if (bodyChanged || baseChanged)
        for (const entry of body) holder(entry, bodyShown);
      if (eyesChanged)
        for (const [name, entry] of eyes)
          holder(entry, active?.eyes.some((globe: IHumanIrisPaint): boolean => globe.name === name) ?? false);
      if (bodyChanged) {
        if (bodyNext) writeBody(paint!);
        else for (const entry of body) restore(entry);
      }
      if (eyesChanged)
        for (const [name, entry] of eyes) {
          const globe: IHumanIrisPaint | undefined = paint?.eyes.find(
            (value: IHumanIrisPaint): boolean => value.name === name,
          );
          if (globe === undefined) restore(entry);
          else {
            entry.painted ??= new Float32Array(entry.original.length);
            const output: Float32Array = entry.painted;
            output.set(globe.factors);
            show(entry, output);
          }
        }
      for (const surface of surfaces) {
        const base: readonly [number, number, number] | null = paint?.base ?? null;
        if (base === null) surface.material.color.copy(surface.color);
        else surface.material.color.setRGB(base[0], base[1], base[2]);
        surface.material.roughness = paint?.roughness ?? surface.roughness;
        surface.material.specularIntensity = paint?.specularIntensity ?? surface.specularIntensity;
        surface.material.ior = paint?.ior ?? surface.ior;
      }
      active = paint;
    },
    dispose(): void {
      if (disposed) return;
      // Releasing a lower layer must leave the entire upper layer intact,
      // including pieces encountered before the first foreign buffer.
      function check(entry: IHumanSkinPiece): void {
        if (entry.attribute.array !== entry.original && entry.attribute.array !== entry.painted)
          throw new Error("Skin paint was disposed beneath another paint layer; dispose layers in reverse order.");
      }
      for (const entry of body) check(entry);
      for (const entry of eyes.values()) check(entry);
      disposed = true;
      for (const entry of body) restore(entry);
      for (const entry of eyes.values()) restore(entry);
      for (const surface of surfaces) {
        surface.material.color.copy(surface.color);
        surface.material.roughness = surface.roughness;
        surface.material.specularIntensity = surface.specularIntensity;
        surface.material.ior = surface.ior;
      }
      body.length = 0;
      eyes.clear();
      surfaces.length = 0;
      active = undefined;
      written = undefined;
      slots = [];
    },
  };
}

const EMPTY: readonly IHumanIrisPaint[] = [];
