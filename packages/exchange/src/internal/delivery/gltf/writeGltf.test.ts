import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import type { IAutoMovieExportFile } from "@automovie/interface";
import { type Document, type GLTF, WebIO } from "@gltf-transform/core";
import { describe, test } from "vitest";

import { checkGltfFiles } from "../../../internal/test/export/checkGltfFiles";
import type { IGltfAsset } from "./IGltfAsset";
import type { IGltfBuffer } from "./IGltfBuffer";
import type { IGltfLayout } from "./IGltfLayout";
import type { IDeliveryDocument } from "./IDeliveryDocument";
import { deliveryContent } from "./deliveryContent";
import { staticResources } from "./staticResources";
import { createGltfNames } from "./createGltfNames";
import { planGltfAttribute } from "./planGltfAttribute";
import { planGltfLayout } from "./planGltfLayout";
import { writeGltf } from "./writeGltf";

function triangle(name: string): IGltfAsset {
  const buffer: IGltfBuffer = { length: 0, limit: 1 << 20, views: [], streams: [], accessors: [] };
  const position: ReturnType<typeof planGltfAttribute> = planGltfAttribute(
    buffer, "POSITION", [0, 0, 0, 0.1, 0, 0, 0, 1, 0], 3, "positions",
  );
  const indices: ReturnType<typeof planGltfAttribute> = planGltfAttribute(
    buffer, "indices", [0, 1, 2], 3, "indices",
  );
  assert.ok(typeof position === "number");
  assert.ok(typeof indices === "number");
  return {
    buffer, roots: [0], nodes: [{ name, mesh: 0 }],
    meshes: [[{ attributes: { POSITION: position }, indices, material: 0 }]],
    materials: [{ pbrMetallicRoughness: {
      baseColorFactor: [1, 1, 1, 1], metallicFactor: 0, roughnessFactor: 1,
    } }],
    images: [], cameras: [], lights: [], skins: [], animations: [],
    textures: [], samplers: [], required: new Set(), movable: new Map(), cameraNodes: new Map(),
    meshNames: [], name: createGltfNames("source"),
  };
}

function pack(asset: IGltfAsset, format: "gltf" | "glb"): IAutoMovieExportFile[] {
  const plan: ReturnType<typeof planGltfLayout> = planGltfLayout(asset, format, 1 << 20);
  assert.ok("format" in plan);
  const files: ReturnType<typeof writeGltf> = writeGltf(plan);
  assert.ok(Array.isArray(files));
  return files;
}

describe("portable glTF packing", (): void => {
  test.each(["glb", "gltf"] as const)("reads static evidence from the actual %s payload", (format): void => {
    const asset: IGltfAsset = triangle("source");
    const identity: IDeliveryDocument = {
      entryId: "source", clips: [], accessors: asset.buffer.accessors.length, views: asset.buffer.views.length,
    };
    const expected = staticResources(asset, identity);
    const files = pack(asset, format);
    assert.deepEqual(deliveryContent(files, identity).resources, expected);
    const buffer = files.at(-1)!.bytes;
    const start: number = format === "glb" ? new DataView(buffer.buffer, buffer.byteOffset).getUint32(12, true) + 28 : 0;
    buffer[start] = buffer[start]! ^ 1;
    assert.notDeepEqual(deliveryContent(files, identity).resources, expected);
  });

  test.each(["glb", "gltf"] as const)("retains image bytes and empty scene roots in %s", (format): void => {
    const asset = triangle("empty");
    asset.roots.length = 0;
    asset.images.push({ mimeType: "image/png", bytes: Uint8Array.of(1, 2, 3) });
    const identity: IDeliveryDocument = {
      entryId: "empty", clips: [], accessors: asset.buffer.accessors.length, views: asset.buffer.views.length,
    };
    const expected = structuredClone(staticResources(asset, identity));
    const files = pack(asset, format);
    assert.deepEqual(deliveryContent(files, identity).resources, expected);
    const payload = files.at(-1)!.bytes;
    const end: number = format === "glb" ? payload.length - 1 : payload.length;
    payload[end - 1] = 4;
    assert.notDeepEqual(deliveryContent(files, identity).resources, expected);
  });

  test("refuses an unlimited number, which JSON would silently replace with null", (): void => {
    for (const value of [Infinity, -Infinity]) {
      const asset: IGltfAsset = triangle("x");
      asset.nodes.push({ name: "invalid", matrix: [value] });
      const plan: ReturnType<typeof planGltfLayout> = planGltfLayout(asset, "glb", 1 << 20);
      assert.ok("domain" in plan && plan.kind === "binding");
    }
  });

  test.each(["glb", "gltf"] as const)("decodes UTF-8 names and float32 triangle data in %s", async (format: "glb" | "gltf"): Promise<void> => {
    const name: string = "면🎥";
    const files: IAutoMovieExportFile[] = pack(triangle(name), format);
    await checkGltfFiles(files);
    function hash(file: IAutoMovieExportFile): string {
      return createHash("sha256").update(file.bytes).digest("hex");
    }
    assert.deepEqual(files.map(hash), pack(triangle(name), format).map(hash));
    const io: WebIO = new WebIO();
    const doc: Document = format === "glb"
      ? await io.readBinary(files[0]!.bytes)
      : await io.readJSON({
          json: JSON.parse(new TextDecoder().decode(files[0]!.bytes)),
          resources: { [files[1]!.name]: files[1]!.bytes },
        });
    const root: ReturnType<Document["getRoot"]> = doc.getRoot();
    assert.equal(root.listNodes()[0]!.getName(), name);
    const positions: Float32Array = new Float32Array([0, 0, 0, 0.1, 0, 0, 0, 1, 0]);
    assert.deepEqual(root.listAccessors()[0]!.getArray(), positions);
    assert.deepEqual(root.listAccessors()[1]!.getArray(), Uint8Array.of(0, 1, 2));
  });

  test("writes the exact JSON and BIN chunk bounds for every JSON padding length", (): void => {
    const padding: Set<number> = new Set();
    for (let n: number = 1; n <= 4; ++n) {
      const bytes: Uint8Array = pack(triangle("a".repeat(n)), "glb")[0]!.bytes;
      const view: DataView = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      assert.equal(view.getUint32(8, true), bytes.length);
      const end: number = 20 + view.getUint32(12, true);
      assert.equal(end % 4, 0);
      const length: number = end - bytes.lastIndexOf(0x7d, end - 1) - 1;
      padding.add(length);
      assert.ok(bytes.subarray(end - length, end).every((byte: number): boolean => byte === 32));
      assert.equal(view.getUint32(end, true), 40);
      assert.equal(bytes.length, end + 48);
      assert.deepEqual(bytes.slice(-4), Uint8Array.of(0, 1, 2, 0));
      const json: GLTF.IGLTF = JSON.parse(new TextDecoder().decode(bytes.subarray(20, end)));
      assert.equal(json.buffers![0]!.byteLength, 39);
      assert.equal(json.accessors![0]!.max![0], 13421773 / 134217728);
    }
    assert.equal(padding.size, 4);
  });

  test("writes a hand-made layout byte for byte", (): void => {
    // The scalar 1 at byte 0 and two indices at byte 4, which leave a stream that ends unaligned.
    const layout: IGltfLayout = {
      format: "glb", json: new TextEncoder().encode("{\"a\":1}"), total: 44, binary: 6,
      streams: [
        { offset: 0, component: 5126, values: Float32Array.of(1) },
        { offset: 4, component: 5121, values: Uint8Array.of(7, 9) },
      ],
      images: [{ mimeType: "image/jpeg", bytes: Uint8Array.of(1, 2) }, { mimeType: "image/png", bytes: Uint8Array.of(3) }],
    };
    const glb: ReturnType<typeof writeGltf> = writeGltf(layout);
    assert.ok(Array.isArray(glb));
    assert.deepEqual(glb.map(({ name, mimeType }) => [name, mimeType]), [["scene.glb", "model/gltf-binary"]]);
    assert.deepEqual([...glb[0]!.bytes], [
      0x67, 0x6c, 0x54, 0x46, 2, 0, 0, 0, 44, 0, 0, 0, // "glTF", version 2, the whole length
      8, 0, 0, 0, 0x4a, 0x53, 0x4f, 0x4e, // eight bytes of "JSON"
      0x7b, 0x22, 0x61, 0x22, 0x3a, 0x31, 0x7d, 0x20,
      8, 0, 0, 0, 0x42, 0x49, 0x4e, 0, // eight bytes of "BIN\0"
      0, 0, 128, 63, 7, 9, 0, 0,
    ]);
    const parts: ReturnType<typeof writeGltf> = writeGltf({ ...layout, format: "gltf" });
    assert.ok(Array.isArray(parts));
    assert.deepEqual(parts.map(({ name, mimeType, bytes }) => [name, mimeType, [...bytes]]), [
      ["scene.gltf", "model/gltf+json", [...layout.json]],
      ["scene.bin", "application/octet-stream", [0, 0, 128, 63, 7, 9]],
      ["image-0.jpg", "image/jpeg", [1, 2]],
      ["image-1.png", "image/png", [3]],
    ]);
  });

  test("tells a size that the host cannot allocate and hides no other failure", (): void => {
    let reads: number = 0;
    const values: ArrayLike<number> = { length: 1, get 0(): number { ++reads; throw new TypeError("a broken source"); } };
    for (const format of ["glb", "gltf"] as const) {
      const layout: IGltfLayout = {
        format, json: new Uint8Array(4), total: 2 ** 53, binary: 2 ** 53 - 32,
        streams: [{ offset: 0, component: 5121, values }], images: [],
      };
      const refused: ReturnType<typeof writeGltf> = writeGltf(layout);
      assert.ok("kind" in refused);
      assert.deepEqual([refused.domain, refused.kind, refused.path, refused.value], ["export", "capacity", "output", 2 ** 53]);
      assert.equal(reads, 0);
    }
    assert.throws((): unknown => writeGltf({
      format: "glb", json: new Uint8Array(4), total: 36, binary: 4,
      streams: [{ offset: 0, component: 5121, values }], images: [],
    }), /a broken source/u);
  });

  test("promotes the restart code at every width and aligns subsequent streams", (): void => {
    const { buffer }: IGltfAsset = triangle("x");
    for (const [largest, type] of [[254, 5121], [255, 5123], [65534, 5123], [65535, 5125]]) {
      const result: ReturnType<typeof planGltfAttribute> = planGltfAttribute(
        buffer, "indices", [0, 1, largest], largest + 1, "indices",
      );
      assert.ok(typeof result === "number");
      assert.equal(buffer.accessors[result]!.componentType, type);
      assert.equal(buffer.views[buffer.accessors[result]!.bufferView!]!.byteOffset % 4, 0);
    }
  });

  test("refuses incomplete and unrepresentable streams without reserving space", (): void => {
    const { buffer }: IGltfAsset = triangle("x");
    const before: IGltfBuffer = structuredClone(buffer);
    /** Refuse one stream for its cause, at the length or component that shows it, and reserve nothing. */
    function refuse(
      semantic: Parameters<typeof planGltfAttribute>[1],
      values: ArrayLike<number>,
      vertices: number,
      expected: readonly [kind: string, value: number],
    ): void {
      const path: string = `mesh.${semantic}`;
      const result: ReturnType<typeof planGltfAttribute> = planGltfAttribute(buffer, semantic, values, vertices, path);
      assert.ok(typeof result !== "number");
      assert.deepEqual([result.kind, result.path, result.value], [expected[0], path, expected[1]]);
      assert.deepEqual(buffer, before);
    }
    for (const indices of [[], [0, 1]]) refuse("indices", indices, 3, ["binding", indices.length]);
    for (const last of [-1, 2.5, 3, 0xffffffff]) refuse("indices", [0, 1, last], 3, ["binding", 2]);
    for (const positions of [[], [0, 1]]) refuse("POSITION", positions, 1, ["binding", positions.length]);
    for (const last of [Infinity, Number.MAX_VALUE]) refuse("POSITION", [0, 1, last], 1, ["binding", 2]);
    refuse("indices", {
      length: 3 * 0x100000000,
      get 0(): number { throw new Error("The size check must precede reads."); },
    }, 3, ["capacity", 3 * 0x100000000]);
    for (const last of [-Number.MIN_VALUE, 1 + Number.EPSILON]) refuse("COLOR_0", [0, 1, last], 1, ["binding", 2]);
  });

  test("accounts for headers, alignment and the uint32 GLB file limit before allocation", (): void => {
    const asset: IGltfAsset = triangle("x");
    for (const format of ["glb", "gltf"] as const) {
      const total: number = pack(asset, format).reduce(
        (sum: number, file: IAutoMovieExportFile): number => sum + file.bytes.length, 0,
      );
      assert.ok("format" in planGltfLayout(asset, format, total));
      assert.ok("domain" in planGltfLayout(asset, format, total - 1));
    }
    asset.buffer.length = 0xfffffffc;
    assert.ok("domain" in planGltfLayout(asset, "glb", Number.MAX_SAFE_INTEGER));
  });
});
