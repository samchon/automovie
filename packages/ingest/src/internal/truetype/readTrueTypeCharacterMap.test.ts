import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { TrueTypeByteReader } from "./TrueTypeByteReader";
import { readTrueTypeCharacterMap } from "./readTrueTypeCharacterMap";

test("reads consecutive supplementary code points from a format 12 cmap", (): void => {
  const view: DataView = format12();
  const reader: TrueTypeByteReader = new TrueTypeByteReader(
    new Uint8Array(view.buffer),
  );
  assert.deepEqual(
    [...readTrueTypeCharacterMap(reader, 3)],
    [[0x1f4a1, 1], [0x1f4a2, 2]],
  );
  assert.throws(
    () => readTrueTypeCharacterMap(reader, 2),
    /maps U\+1F4A2 to glyph 2/u,
  );
});

test("confines cmap reads to the declared child table", (): void => {
  const view: DataView = format12();
  view.setUint32(16, 27, false);
  assert.throws(
    () => readTrueTypeCharacterMap(
      new TrueTypeByteReader(new Uint8Array(view.buffer)),
      3,
    ),
    /cmap format 12 groups.*27 cmap format 12 bytes/u,
  );
});

function format12(): DataView {
  const view: DataView = new DataView(new ArrayBuffer(40));
  view.setUint16(2, 1, false);
  view.setUint16(4, 3, false);
  view.setUint16(6, 10, false);
  view.setUint32(8, 12, false);
  view.setUint16(12, 12, false);
  view.setUint32(16, 28, false);
  view.setUint32(24, 1, false);
  view.setUint32(28, 0x1f4a1, false);
  view.setUint32(32, 0x1f4a2, false);
  view.setUint32(36, 1, false);
  return view;
}
