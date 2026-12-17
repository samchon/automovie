import type {
  IAutoMovieColor,
  IAutoMovieHumanPreparedSkin,
} from "@automovie/interface";
import type { IAutoMovieRenderModelInstance } from "@automovie/render";
import * as THREE from "three";

import type { IHumanBrowPaint } from "../../../internal/brow-appearance/IHumanBrowPaint";
import { humanHairTint } from "../../../internal/hair-material/humanHairTint";
import { readPreparedMeshBuffers } from "../../../internal/skin-rig/archive/readPreparedMeshBuffers";
import { prepareHumanDrawSource } from "../prepareHumanDrawSource";
import type { IHumanBrowBinding } from "./IHumanBrowBinding";
import type { IHumanBrowPainter } from "./IHumanBrowPainter";
import type { IHumanBrowPiece } from "./IHumanBrowPiece";

/**
 * Paint a private capture template with one live instance and a fixed rest shape.
 *
 * Three multiplies the body's base colour by a per-vertex
 * linear RGB factor. Store the covered/uncovered mixture divided by the
 * base in that same attribute. Original shader hooks, contact, skinning and
 * regional morphs keep operating on the same vertices. Duplicate seam
 * vertices take their factor from the same source index. This interpolates
 * coverage at mesh resolution and cannot resolve sub-triangle hairs.
 *
 * Borrow immutable, disjoint support arrays. Changing only tint revisits the
 * affected sparse slots. Do not share this template, replace its shape or
 * change its skin material until disposal restores the original arrays.
 */
export function prepareHumanBrowPaint(
  instance: IAutoMovieRenderModelInstance,
  prepared: Pick<IAutoMovieHumanPreparedSkin, "bodyMesh">,
  readSource = prepareHumanDrawSource(),
): IHumanBrowPainter {
  let count: number | undefined;
  const pieces: IHumanBrowPiece[] = [];
  let active: IHumanBrowBinding[] = [];
  let disposed: boolean = false;

  function collect(): void {
    const body: THREE.Object3D | undefined = instance.model.parts.get("body");
    if (!(body instanceof
      THREE.Mesh))
      throw new Error("Missing drawn body for brow paint.");
    const found: IHumanBrowPiece[] = [];
    for (const mesh of [body, ...body.children]) {
      if (mesh !== body && mesh.userData.automovieMorphRegion !== true)
        continue;
      if (
        !(mesh instanceof
        THREE.Mesh) ||
        !(mesh.material instanceof
        THREE.MeshStandardMaterial)
      )
        throw new Error("Brow paint requires a single physical skin surface.");
      const base: THREE.Color = mesh.material.color;
      const source: unknown = readSource(mesh.geometry);
      const attribute: THREE.BufferAttribute | THREE.InterleavedBufferAttribute =
        mesh.geometry.getAttribute("color");
      if (!mesh.material.vertexColors || !(attribute instanceof
        THREE.BufferAttribute)
        || attribute.itemSize !== 3 || !(attribute.array instanceof
          Float32Array)
        || !(base.r > 0 && base.g > 0 && base.b > 0))
        throw new Error("Brow paint requires linear RGB skin factors with a positive base.");
      if (source !== undefined && !(source instanceof Int32Array))
        throw new Error("Unsupported body vertex mapping.");
      if (attribute.count !== (source?.length ?? count))
        throw new Error("The drawn skin does not match the prepared body.");
      found.push({ attribute, source, base, original: attribute.array });
    }
    pieces.push(...found);
  }

  function bind(paints: readonly IHumanBrowPaint[]): IHumanBrowBinding[] {
    const result: IHumanBrowBinding[] = [];
    const pending: Map<number, [IHumanBrowBinding, number]> = new Map();
    let changed: boolean = false;
    for (const paint of paints) {
      if (paint.bodyMesh !== prepared.bodyMesh)
        throw new RangeError("Brow paint belongs to a different skin.");
      const prior: IHumanBrowBinding | undefined = active.find(
        (entry: IHumanBrowBinding): boolean => entry.paint.side === paint.side,
      );
      if (
        prior?.paint.vertices === paint.vertices &&
        prior.paint.coverage === paint.coverage
      ) {
        result.push(
          prior.paint.color === paint.color
            ? prior
            : { paint, slots: prior.slots },
        );
        continue;
      }
      if (paint.coverage.length !== paint.vertices.length)
        throw new RangeError("Missing brow coverage.");
      const same: boolean = prior?.paint.vertices === paint.vertices;
      changed ||= !same;
      let visible: boolean = false;
      for (let i: number = 0; i < paint.vertices.length; ++i) {
        const vertex: number = paint.vertices[i]!;
        if (!same) {
          count ??=
            (readPreparedMeshBuffers(prepared.bodyMesh)?.positions ??
            prepared.bodyMesh.positions).length / 3;
          if (vertex >= count || (i > 0 && vertex <= paint.vertices[i - 1]!))
            throw new RangeError("Invalid sparse brow vertex order.");
        }
        const amount: number = paint.coverage[i]!;
        if (!(amount >= 0 &&
          amount <= 1))
          throw new RangeError("Invalid brow coverage.");
        visible ||= amount > 0;
      }
      if (same && prior !== undefined && prior.slots.length > 0) {
        result.push({ paint, slots: prior.slots });
        continue;
      }
      const binding: IHumanBrowBinding = { paint, slots: [] };
      result.push(binding);
      if (visible)
        for (let i: number = 0; i < paint.vertices.length; ++i)
          pending.set(paint.vertices[i]!, [binding, i]);
    }
    if (changed && paints.length === 2) {
      const left: Uint32Array = paints[0]!.vertices;
      const right: Uint32Array = paints[1]!.vertices;
      let j: number = 0;
      for (const vertex of left) {
        while (j < right.length && right[j]! < vertex) ++j;
        if (right[j] === vertex)
          throw new RangeError("Overlapping brow paint.");
      }
    }
    if (pending.size === 0) return result;
    if (pieces.length === 0) collect();
    // The static and moving regions use different index orders. Gather
    // both sides in a single pass, keeping every duplicate at a seam.
    const seen: Set<number> = new Set();
    for (const piece of pieces) {
      if (piece.source === undefined) {
        for (const [vertex, [binding, index]] of pending) {
          binding.slots.push([piece, vertex, index]);
          seen.add(vertex);
        }
      } else for (let local: number = 0; local < piece.source.length; ++local) {
        const vertex: number = piece.source[local]!;
        const row: [IHumanBrowBinding, number] | undefined = pending.get(
          vertex,
        );
        if (row === undefined) continue;
        row[0].slots.push([piece, local, row[1]]);
        seen.add(vertex);
      }
    }
    if (seen.size !== pending.size)
      throw new RangeError("A brow vertex has no drawn skin.");
    return result;
  }

  function write(entry: IHumanBrowBinding, tint: IAutoMovieColor | null): void {
    const dirty: Set<IHumanBrowPiece> = new Set();
    for (const [piece, local, index] of entry.slots) {
      piece.painted ??= piece.original.slice();
      const output: Float32Array = piece.painted;
      const offset: number = 3 * local;
      const alpha: number = entry.paint.coverage[index]!;
      const input: Float32Array = piece.original;
      if (tint === null) {
        output[offset] = input[offset]!;
        output[offset + 1] = input[offset + 1]!;
        output[offset + 2] = input[offset + 2]!;
      } else {
        output[offset] =
          (1 -
          alpha) * input[offset]! + alpha * tint.r / piece.base.r;
        output[offset +
          1] =
          (1 -
          alpha) * input[offset +
          1]! + alpha * tint.g / piece.base.g;
        output[offset +
          2] =
          (1 -
          alpha) * input[offset +
          2]! + alpha * tint.b / piece.base.b;
      }
      // One bounded pending interval even if several edits precede a draw.
      const attribute: THREE.BufferAttribute = piece.attribute;
      const range: THREE.BufferAttribute["updateRanges"][number] | undefined = attribute.updateRanges[0];
      if (range === undefined) attribute.addUpdateRange(offset, 3);
      else {
        const end: number = Math.max(range.start + range.count, offset + 3);
        range.start = Math.min(range.start, offset);
        range.count = end - range.start;
      }
      dirty.add(piece);
    }
    for (const piece of dirty) {
      piece.attribute.array = piece.painted!;
      piece.attribute.needsUpdate = true;
    }
  }

  return {
    apply(paints: readonly IHumanBrowPaint[]): void {
      if (disposed || instance.disposed)
        throw new Error("Brow paint is no longer active.");
      if (
        paints.length > 2 || (paints.length === 2 && paints[0]!.side === paints[1]!.side)
      )
        throw new RangeError("Expected at most one paint per brow.");
      const next: IHumanBrowBinding[] = bind(paints);
      for (const entry of active)
        if (
          !next.some((value: IHumanBrowBinding): boolean => value.slots === entry.slots)
        )
          write(entry, null);
      for (const entry of next)
        if (!active.includes(entry) && entry.slots.length > 0)
          write(entry, humanHairTint(entry.paint.color));
      active = next;
    },
    dispose(): void {
      if (disposed) return;
      disposed = true;
      for (const piece of pieces) {
        if (piece.painted === undefined) continue;
        piece.attribute.clearUpdateRanges();
        piece.attribute.array = piece.original;
        piece.attribute.needsUpdate = true;
      }
      pieces.length = 0;
      active = [];
    },
  };
}
