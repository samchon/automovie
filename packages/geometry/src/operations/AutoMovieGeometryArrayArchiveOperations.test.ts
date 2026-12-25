import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { deflateRawSync, inflateRawSync } from "node:zlib";
import { describe, test } from "vitest";

import * as Archive from "./AutoMovieGeometryArrayArchiveOperations";

const MAXIMUM: number = 1 << 24;

const deflate = (bytes: Uint8Array): Uint8Array => deflateRawSync(bytes);
const inflate = (bytes: Uint8Array, length: number): Uint8Array =>
  inflateRawSync(bytes, { maxOutputLength: length + 1 });

const write = (props: Partial<Archive.IWriteProps>): Uint8Array<ArrayBuffer> =>
  Archive.writeArrayArchive({
    document: null,
    maximumBytes: MAXIMUM,
    deflate,
    ...props,
  });

const read = (bytes: Uint8Array, props: Partial<Archive.IReadProps> = {}): unknown =>
  Archive.readArrayArchive({
    bytes,
    maximumArrayBytes: MAXIMUM,
    inflate,
    ...props,
  }).document;

/** A grid of points, as a garment or the hull of a ship has. */
function grid(columns: number, rows: number, size: number): Float32Array {
  return Float32Array.from({ length: 3 * columns * rows }, (_, i): number => {
    const point: number = Math.floor(i / 3);
    const column: number = point % columns;
    const row: number = Math.floor(point / columns);
    return i % 3 === 0
      ? column * size
      : i % 3 === 1
        ? row * size
        : Math.sin(column / 5) * size;
  });
}

describe("AutoMovieGeometryArrayArchiveOperations", (): void => {
  test("gives back every type of array under any name, short and long", (): void => {
    for (const length of [0, 5, 3000]) {
      const values: number[] = Array.from({ length }, (_, i) => (i * 7919) % 251);
      const document = {
        nameThatNobodyKnows: Int8Array.from(values),
        "a/b~c": Uint8Array.from(values),
        list: [Uint8ClampedArray.from(values), { deeper: Int16Array.from(values) }],
        "": Uint16Array.from(values, (value) => 65535 - value),
        turns: Int32Array.from(values, (value, i) => (i % 2 ? value : -value) * 8e6),
        far: Uint32Array.from(values, (value, i) => (i % 2 ? value : 4294967295 - value)),
        half: Float32Array.from(values, (value) => value / 3),
        whole: Float64Array.from(values, (value) => value / 3),
        signed: BigInt64Array.from(values, (value) => -BigInt(value) << 40n),
        unsigned: BigUint64Array.from(values, (value) => BigInt(value) << 50n),
      };
      assert.deepEqual(read(write({ document })), document);
      assert.deepEqual(read(write({ document, deflate: undefined })), document);
    }
  });

  test("goes round at both ends of every whole type", (): void => {
    const ends = (low: number, high: number): number[] =>
      Array.from({ length: 1200 }, (_, i) => [low, high, 0, high, low, -1][i % 6]!);
    const document = [
      Int8Array.from(ends(-128, 127)),
      Int16Array.from(ends(-32768, 32767)),
      Int32Array.from(ends(-2147483648, 2147483647)),
      Uint32Array.from(ends(0, 4294967295)),
    ];
    const bytes: Uint8Array = write({ document });
    assert.ok(bytes.length < 1200 * 11);
    assert.deepEqual(read(bytes), document);
  });

  test("gives back plain values that JSON has no word for", (): void => {
    const document = {
      numbers: [0, -0, Number.NaN, Number.POSITIVE_INFINITY, -1.5e-7],
      text: '"ü',
      nothing: null,
      yes: true,
      signs: { $array: "Float32Array", inner: { $number: "-0" }, $object: {} },
    };
    assert.deepEqual(read(write({ document })), document);
    assert.deepEqual(read(write({ document: { left: undefined, list: [undefined] } })), {
      list: [null],
    });
  });

  test("holds a garment and a vehicle by one form, and a value off the form exactly", (): void => {
    for (const [columns, rows, size] of [
      [60, 80, 0.0078125],
      [200, 12, 0.5],
    ] as const) {
      const steps: number = 1_048_576;
      const positions: Float32Array = grid(columns, rows, size).map(
        (value) => Math.round(value * steps) / steps,
      );
      const normals: Float32Array = Archive.roundDirections(
        positions.map((value, i) => (i % 3 === 2 ? -1 : value)),
      );
      const document = { positions, normals };
      const plain: Uint8Array = write({ document });
      const forms: Archive.IWriteProps["forms"] = new Map<
        ArrayBufferView,
        Archive.IForm
      >([
        [positions, { stride: 3, steps }],
        [normals, { directions: true }],
      ]);
      const formed: Uint8Array = write({ document, forms });
      assert.ok(formed.length < plain.length);
      assert.deepEqual(read(formed), document);

      positions[4] = Math.fround(size / 3);
      normals[7] = -0;
      assert.deepEqual(read(write({ document, forms })), document);
    }
  });

  test("rounds directions to a grid that returns unchanged", (): void => {
    // 10,000 directions along a spiral of the golden angle, in three lengths.
    const directions: Float64Array = Float64Array.from({ length: 30_000 }, (_, i) => {
      const at: number = Math.floor(i / 3);
      const height: number = 1 - (2 * at + 1) / 10_000;
      const turn: number = at * Math.PI * (3 - Math.sqrt(5));
      const radius: number = Math.sqrt(1 - height * height);
      return ((at % 3) + 1) * [radius * Math.cos(turn), radius * Math.sin(turn), height][i % 3]!;
    });
    // The six axes, where the folds of the octahedron meet.
    directions.set([1, 0, 0, -1, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 1, 0, 0, -1]);
    const once: Float32Array = Archive.roundDirections(directions);
    assert.deepEqual(Archive.roundDirections(once), once);
    for (let i: number = 0; i < directions.length; i += 3) {
      const length: number = Math.hypot(...directions.subarray(i, i + 3));
      assert.ok(
        Math.hypot(
          directions[i]! / length - once[i]!,
          directions[i + 1]! / length - once[i + 1]!,
          directions[i + 2]! / length - once[i + 2]!,
        ) < 1e-4,
        `direction ${i / 3}`,
      );
    }
    assert.deepEqual(
      Archive.roundDirections([0, 0, -2, 0, 0, 0, -0, -3, 0]),
      Float32Array.from([0, 0, -1, 0, 0, 1, 0, -1, 0]),
    );
  });

  test("has the layout of safetensors, with an array under its pointer", (): void => {
    const file: Uint8Array = write({
      document: { "a/b": [Uint8Array.of(1, 2, 3), Float32Array.of(0.5, -2)] },
      metadata: { version: "7" },
    });
    const view: DataView = new DataView(file.buffer);
    const start: number = 8 + Number(view.getBigUint64(0, true));
    const header = JSON.parse(new TextDecoder().decode(file.subarray(8, start)));
    assert.equal(header.__metadata__.version, "7");
    assert.deepEqual(header["/a~1b/0"], {
      dtype: "U8",
      shape: [3],
      data_offsets: [0, 3],
    });
    assert.deepEqual(header["/a~1b/1"], {
      dtype: "F32",
      shape: [2],
      data_offsets: [8, 16],
    });
    assert.equal(view.getFloat32(start + 12, true), -2);
    assert.equal(file.length, start + 16 + 32);
  });

  test("gives arrays that do not depend on the bytes that were read", (): void => {
    const file: Uint8Array = write({ document: Uint16Array.of(1, 2, 3) });
    const shifted: Uint8Array = new Uint8Array(file.length + 1);
    shifted.set(file, 1);
    const restored: unknown = read(shifted.subarray(1));
    shifted.fill(0);
    assert.deepEqual(restored, Uint16Array.of(1, 2, 3));
  });

  test("tells a damaged file, other metadata and a size above the limit", (): void => {
    const document = { long: new Float32Array(3000) };
    const metadata = { version: "7" };
    const file: Uint8Array = write({ document, metadata });
    for (const at of [0, 20, file.length - 40, file.length - 1]) {
      const damaged: Uint8Array = file.slice();
      damaged[at] = damaged[at]! ^ 1;
      assert.throws(() => read(damaged), /damaged/);
    }
    assert.throws(() => read(file.subarray(0, 20)), /damaged/);
    assert.throws(() => read(file, { metadata: { version: "8" } }), /version/);
    assert.deepEqual(read(file, { metadata }), document);
    assert.throws(() => read(file, { maximumArrayBytes: 11999 }), /11999/);
    assert.deepEqual(read(file, { maximumArrayBytes: 12000 }), document);
    assert.throws(() => read(file, { inflate: undefined }), /"\/long" is packed/);
    assert.throws(() => write({ document, maximumBytes: file.length - 1, metadata }));
    assert.deepEqual(write({ document, maximumBytes: file.length, metadata }), file);
  });

  test("tells by its pointer an array that a rewritten header places wrongly", (): void => {
    const file: Uint8Array = write({
      document: { a: Uint16Array.of(1, 2), long: new Uint32Array(3000) },
    });
    const rewrite = (from: string, to: string): Uint8Array => {
      const start: number = 8 + Number(new DataView(file.buffer).getBigUint64(0, true));
      const header: string = new TextDecoder().decode(file.subarray(8, start));
      assert.equal(header.split(from).length, 2, from);
      const next: string = header.replace(from, to).trimEnd();
      const text: Uint8Array = new TextEncoder().encode(
        next.padEnd(8 * Math.ceil(next.length / 8)),
      );
      const data: Uint8Array = file.subarray(start, -32);
      const forged: Uint8Array = new Uint8Array(8 + text.length + data.length + 32);
      new DataView(forged.buffer).setBigUint64(0, BigInt(text.length), true);
      forged.set(text, 8);
      forged.set(data, 8 + text.length);
      forged.set(
        createHash("sha256").update(forged.subarray(0, -32)).digest(),
        forged.length - 32,
      );
      return forged;
    };
    for (const [from, to, pointer] of [
      ['"data_offsets":[0,4]', '"data_offsets":[0,8]', "/a"],
      ['"data_offsets":[0,4]', '"data_offsets":[2,6]', "/a"],
      ['"shape":[2]', '"shape":[3]', "/a"],
      ['"shape":[2]', '"shape":[2,1]', "/a"],
      ['"dtype":"U16"', '"dtype":"I16"', "/a"],
      ['"/a":', '"/b":', "/a"],
      ['\\"Uint16Array\\"', '\\"Float16Array\\"', "/a"],
      ['\\"count\\":3000', '\\"count\\":-1', "/long"],
      ['\\"count\\":3000', '\\"count\\":3001', "/long"],
      ['\\"count\\":3000', '\\"count\\":3000000000', "/long"],
      ['\\"count\\":3000', '\\"count\\":3000,\\"stride\\":0', "/long"],
      ['\\"count\\":3000', '\\"count\\":3000,\\"steps\\":8', "/long"],
    ] as const)
      assert.throws(
        () => read(rewrite(from, to), { maximumArrayBytes: Number.MAX_SAFE_INTEGER }),
        (error: Error): boolean =>
          /damaged/.test(error.message) && error.message.includes(`"${pointer}"`),
        to,
      );
    assert.throws(
      () => read(rewrite('\\"a\\":{\\"$array\\":\\"Uint16Array\\"}', '\\"a\\":1')),
      /damaged/,
    );
  });

  test("describes a file without unpacking an array", (): void => {
    const document = { long: new Float32Array(3000), list: [Int8Array.of(1, 2), 7] };
    const bytes: Uint8Array = write({ document, metadata: { version: "7" } });
    assert.deepEqual(Archive.describeArrayArchive({ bytes }), {
      document: {
        long: { type: "Float32Array", length: 3000 },
        list: [{ type: "Int8Array", length: 2 }, 7],
      },
      metadata: { version: "7" },
    });
    assert.throws(
      () => Archive.describeArrayArchive({ bytes, metadata: { version: "8" } }),
      /version/,
    );
    assert.throws(
      () => Archive.describeArrayArchive({ bytes: bytes.subarray(1) }),
      /damaged/,
    );
  });

  test("names the value that no file can hold", (): void => {
    assert.throws(() => write({ document: { a: [new Map()] } }), /"\/a\/0"/);
    assert.throws(
      () => write({ document: { view: new DataView(new ArrayBuffer(8)) } }),
      /DataView at "\/view"/,
    );
    assert.throws(() => write({ metadata: { document: "" } }), /document/);
  });
});
