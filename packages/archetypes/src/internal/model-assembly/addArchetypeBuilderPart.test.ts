import type { IAutoMovieGeometry, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { addArchetypeBuilderPart } from "./addArchetypeBuilderPart";
import { createArchetypeBuilderParts } from "./createArchetypeBuilderParts";
import type { IArchetypeBuilderParts } from "./IArchetypeBuilderParts";

const BOX: IAutoMovieGeometry = {
  type: "primitive",
  shape: { type: "box", width: 1, height: 1, depth: 1 },
};
const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/** IEC 61966-2-1 sRGB decoding of one eight-bit channel. */
function linear(byte: number): number {
  const c: number = byte / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

describe("addArchetypeBuilderPart", (): void => {
  test("refuses a repeated id and leaves the first part alone", (): void => {
    const parts: IArchetypeBuilderParts = createArchetypeBuilderParts("fixture");
    addArchetypeBuilderPart(parts, "same", BOX, ORIGIN, undefined, undefined);
    assert.throws(
      () => addArchetypeBuilderPart(parts, "same", BOX, { x: 1, y: 0, z: 0 }, undefined, undefined),
      /Archetype fixture already has a part "same"/,
    );
    assert.equal(parts.parts.length, 1);
    // A builder part always carries a transform, so null fails the comparison.
    assert.deepEqual(parts.parts[0]?.transform, {
      translation: ORIGIN,
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    });
  });

  test("refuses an opacity outside zero through one and records nothing", (): void => {
    for (const opacity of [-0.5, 1.5]) {
      const parts: IArchetypeBuilderParts = createArchetypeBuilderParts("fixture");
      assert.throws(
        () => addArchetypeBuilderPart(parts, "panel", BOX, ORIGIN, undefined, { opacity }),
        /opacity must lie in \[0, 1\]/,
      );
      assert.deepEqual(parts.parts, []);
      assert.equal(parts.materials.size, 0);
    }
  });

  test("shares one material per lowercase colour and opacity", (): void => {
    const parts: IArchetypeBuilderParts = createArchetypeBuilderParts("fixture");
    for (const [id, color, opacity, material] of [
      ["a", "#ABCDEF", undefined, "flat-abcdef"],
      ["b", "#abcdef", 1, "flat-abcdef"],
      ["c", "#abcdef", 0, "flat-abcdef-clear"],
      ["d", "#abcdef", 0.25, "flat-abcdef-alpha0.25"],
      ["e", undefined, undefined, "flat-9a9a9a"],
    ] satisfies [string, string | undefined, number | undefined, string][]) {
      addArchetypeBuilderPart(parts, id, BOX, ORIGIN, undefined, { color, opacity });
      assert.equal(parts.parts.at(-1)!.material, material, id);
    }
    assert.deepEqual([...parts.materials.keys()], [
      "flat-abcdef",
      "flat-abcdef-clear",
      "flat-abcdef-alpha0.25",
      "flat-9a9a9a",
    ]);
    // Only a translucent material blends.
    assert.equal(parts.materials.get("flat-abcdef")!.alphaMode, undefined);
    assert.equal(parts.materials.get("flat-abcdef-clear")!.alphaMode, "blend");
    assert.equal(parts.materials.get("flat-abcdef-alpha0.25")!.opacity, 0.25);
  });

  test("decodes the swatch from sRGB to linear light", (): void => {
    const parts: IArchetypeBuilderParts = createArchetypeBuilderParts("fixture");
    addArchetypeBuilderPart(parts, "a", BOX, ORIGIN, undefined, { color: "#ff8000" });
    const color = parts.materials.get("flat-ff8000")!.baseColor;
    for (const [actual, byte] of [
      [color.r, 0xff],
      [color.g, 0x80],
      [color.b, 0x00],
    ] satisfies [number, number][])
      assert.ok(Math.abs(actual - linear(byte)) <= 1e-12, `${actual} vs ${linear(byte)}`);
  });

  test("records mass and surface options only for the parts that state them", (): void => {
    const parts: IArchetypeBuilderParts = createArchetypeBuilderParts("fixture");
    addArchetypeBuilderPart(parts, "plain", BOX, ORIGIN, undefined, undefined);
    addArchetypeBuilderPart(parts, "dense", BOX, ORIGIN, undefined, {
      density: 2,
      share: 0.5,
      surface: "rubber",
    });
    assert.deepEqual(parts.density, { dense: 2 });
    assert.deepEqual(parts.shares, { dense: 0.5 });
    assert.deepEqual(parts.surfaces, { dense: "rubber" });
  });

  test("copies the origin and defaults to the identity rotation at unit scale", (): void => {
    const parts: IArchetypeBuilderParts = createArchetypeBuilderParts("fixture");
    const at: IAutoMovieVector3 = { x: 1, y: 2, z: 3 };
    addArchetypeBuilderPart(parts, "a", BOX, at, undefined, undefined);
    at.x = 9;
    assert.deepEqual(parts.parts[0]!.transform, {
      translation: { x: 1, y: 2, z: 3 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    });
    const turn = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };
    addArchetypeBuilderPart(parts, "b", BOX, ORIGIN, turn, undefined);
    assert.deepEqual(parts.parts[1]?.transform, {
      translation: ORIGIN,
      rotation: turn,
      scale: { x: 1, y: 1, z: 1 },
    });
  });
});
