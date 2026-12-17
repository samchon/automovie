import { nclose } from "@automovie/config";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanScalpHair,
  IAutoMovieMesh,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanScalpSample } from "../hair-surface/IHumanScalpSample";
import type { IHumanScalpSurface } from "../hair-surface/IHumanScalpSurface";
import type { IHumanScalpHair } from "./IHumanScalpHair";
import type { IHumanScalpLayout } from "./IHumanScalpLayout";
import { prepareHumanScalpHair } from "./prepareHumanScalpHair";

const crop: IAutoMovieHumanScalpHair = {
  style: "crop",
  length: 18,
  curl: "I",
  hairline: "round",
  color: "brown",
};
const layout: IHumanScalpLayout = {
  rings: 2,
  sectors: 8,
  width: 0.012,
  rise: Math.PI / 6,
};

// A 100 mm hemisphere. The chart's increasing meridian points north.
function hemisphere(azimuth: number, fraction: number): IHumanScalpSample {
  const a: number = (fraction * Math.PI) / 2;
  const c: number = Math.cos(azimuth);
  const s: number = Math.sin(azimuth);
  const x: number = c * Math.cos(a);
  const y: number = Math.sin(a);
  const z: number = s * Math.cos(a);
  return {
    position: [0.1 * x, 0.1 * y, 0.1 * z],
    normal: [x, y, z],
    tangent: [-c * y, Math.cos(a), -s * y],
  };
}

test("crop roots register around the seam and converge to one upright pole", (): void => {
  const surface: IHumanScalpSurface = { generation: {}, sample: hemisphere };
  const hair: IHumanScalpHair = prepareHumanScalpHair(surface, crop, layout)!;
  const p: number[] = hair.create("cards").positions;
  const roots: number[][] = [];
  for (let i: number = 0; i < p.length; i += 12) {
    const r: number[] = [];
    const d: number[] = [];
    for (let k: number = 0; k < 3; ++k) {
      r.push((p[i + k] + p[i + 3 + k]) / 2);
      d.push(p[i + 9 + k] - p[i + k]);
    }
    roots.push(r);
    // Binary64 metre coordinates, with 1 pm for arithmetic roundoff.
    assert.ok(nclose(Math.hypot(...r), 0.1, 1e-12));
    assert.ok(nclose(Math.hypot(...d), 0.018, 1e-12));
    const rise: number = (r[0] * d[0] + r[1] * d[1] + r[2] * d[2]) / 0.1;
    if (i < 8 * 12) {
      assert.ok(nclose(r[1], 0, 1e-12));
      assert.ok(nclose(rise, 0.009, 1e-12));
      assert.ok(d[1] < 0);
    } else if (i < 12 * 12) {
      assert.ok(nclose(r[1], Math.SQRT1_2 / 10, 1e-12));
      assert.ok(nclose(rise, 0.009 * Math.sqrt(3), 1e-12));
    } else {
      assert.ok(nclose(r[1], 0.1, 1e-12));
      assert.ok(nclose(d[1], 0.018, 1e-12));
    }
  }
  assert.equal(roots.length, 13);
  for (let i: number = 0; i < 8; ++i) {
    const a: number[] = roots[i];
    const b: number[] = roots[(i + 1) % 8];
    // The octagon closes without a repeated or missing azimuth.
    assert.ok(nclose(a[0] * b[2] - a[2] * b[0], Math.SQRT1_2 / 100, 1e-12));
  }
});

test("direct stroke triangles have the card's affine UV frame and analytic area", (): void => {
  const hair: IHumanScalpHair = prepareHumanScalpHair(
    { generation: {}, sample: hemisphere },
    crop,
    layout,
  )!;
  const card: IAutoMovieMesh = hair.create("cards");
  const direct: IAutoMovieMesh = hair.create("direct");
  for (const mesh of [card, direct]) {
    const p: number[] = mesh.positions;
    const uv: number[] = mesh.uvs!;
    const indices: number[] = mesh.indices!;
    const normals: number[] = mesh.normals!;
    let area: number = 0;
    for (let i: number = 0; i < indices.length; i += 3) {
      const a: number = 3 * indices[i];
      const b: number = 3 * indices[i + 1];
      const c: number = 3 * indices[i + 2];
      const ab: number[] = [];
      const ac: number[] = [];
      for (let k: number = 0; k < 3; ++k) {
        ab.push(p[b + k] - p[a + k]);
        ac.push(p[c + k] - p[a + k]);
      }
      const x: number = ab[1] * ac[2] - ab[2] * ac[1];
      const y: number = ab[2] * ac[0] - ab[0] * ac[2];
      const z: number = ab[0] * ac[1] - ab[1] * ac[0];
      const magnitude: number = Math.hypot(x, y, z);
      area += magnitude / 2;
      for (const j of [a, b, c]) {
        const dot: number = x * normals[j] + y * normals[j + 1] + z * normals[j + 2];
        assert.ok(nclose(dot / magnitude, 1, 1e-12));
      }
    }
    // Each of twelve tapering strokes spans 11/12 pitch with mean
    // height 7/8 of the card. Integrate in 3D, independently of UVs.
    const coverage: number = mesh === card ? 1 : 77 / 192;
    assert.ok(nclose(area, 13 * 0.012 * 0.018 * coverage, 1e-14));
    for (let i: number = 0; i < p.length / 3; ++i) {
      const u: number = uv[2 * i];
      const v: number = uv[2 * i + 1];
      assert.ok(u >= 0 && u <= 1 && v >= 0 && v <= 1);
      const origin: number = 12 * Math.floor(i / (mesh === card ? 4 : 36));
      for (let k: number = 0; k < 3; ++k) {
        const q: number[] = card.positions;
        const j: number = origin + k;
        const value: number = (1 - u - v) * q[j] + u * q[j + 3] + v * q[j + 9];
        assert.ok(nclose(p[3 * i + k], value, 1e-12));
      }
    }
  }
});

test("a sampled crop owns its guide frame across mutation, dye and replay", (): void => {
  let reads: number = 0;
  let generation: object = {};
  const scratch: IHumanScalpSample = hemisphere(0, 0);
  const surface: IHumanScalpSurface = {
    get generation(): object {
      return generation;
    },
    sample(azimuth: number, fraction: number): IHumanScalpSample {
      ++reads;
      const value: IHumanScalpSample = hemisphere(azimuth, fraction);
      Object.assign(scratch, value);
      return scratch;
    },
  };
  const input: IAutoMovieHumanScalpHair = {
    ...crop,
    get color(): "black" {
      throw new Error("Pigment read by geometry.");
    },
  };
  const hair: IHumanScalpHair = prepareHumanScalpHair(surface, input, layout)!;
  input.length = 0;
  Object.assign(scratch, hemisphere(0, 0));
  const first: IAutoMovieMesh = hair.create("cards");
  first.positions.fill(NaN);
  first.indices!.fill(-1);
  hair.create("direct");
  const replay: IAutoMovieMesh = hair.create("cards");
  assert.equal(reads, 13);
  const independent: IAutoMovieMesh = prepareHumanScalpHair(
    { generation: {}, sample: hemisphere },
    { ...crop, color: "red" },
    layout,
  )!.create("cards");
  assert.deepEqual(replay.indices, independent.indices);
  for (const key of ["positions", "normals", "uvs"] as const)
    for (const [i, value] of independent[key]!.entries())
      assert.ok(nclose(replay[key]![i], value, 1e-12));
  generation = {};
  assert.throws((): IAutoMovieMesh => hair.create("cards"), /Stale/);
  assert.equal(reads, 13);
});

test("shaving and ordered cut refusals perform no skin queries", (): void => {
  let reads: number = 0;
  const surface: IHumanScalpSurface = {
    generation: {},
    sample(): IHumanScalpSample {
      ++reads;
      return hemisphere(0, 0);
    },
  };
  function prepare(
    edit: Partial<IAutoMovieHumanScalpHair>,
    controls: Partial<IHumanScalpLayout> = {},
  ): IHumanScalpHair | null {
    return prepareHumanScalpHair(
      surface,
      { ...crop, ...edit },
      { ...layout, ...controls },
    );
  }
  assert.equal(prepare({ length: 0, style: "bob", curl: "V" }), null);
  for (const length of [-1, NaN, Infinity, 1500.5])
    assert.throws((): IHumanScalpHair | null => prepare({ length, style: "bob" }), {
      name: "RangeError",
      message: `hair.length ${length} mm is outside the 0 to 1500 mm contract.`,
    });
  for (const curl of ["V", "VI", "VII", "VIII"] as const)
    for (const hairline of ["rectangular", "triangular"] as const)
      assert.throws((): IHumanScalpHair | null => prepare({ style: "short", curl, hairline }), {
        name: "RangeError",
        message: `hair.curl ${curl} has no sourced curve below 1.2 cm. ` +
          `hair.hairline ${hairline} has no measured boundary.`,
      });
  // A cut that bends over the head needs that head, which no straight card has.
  for (const edit of [{ length: 18.001 }, { style: "bob" }, { curl: "II" }] as const)
    assert.throws((): IHumanScalpHair | null => prepare(edit), /needs a swept layout and its head/);
  assert.throws((): IHumanScalpHair | null => prepare({ style: "short" }), /swept layout/);
  for (const controls of [
    { sectors: 2 }, { sectors: 3.5 }, { rings: 0 }, { rings: Infinity },
    { rings: Number.MAX_SAFE_INTEGER }, { sectors: Number.MAX_SAFE_INTEGER },
    { rise: 0 }, { rise: Math.PI / 2 }, { width: NaN }, { width: -1 },
  ])
    assert.throws((): IHumanScalpHair | null => prepare({}, controls), RangeError);
  assert.equal(reads, 0);
});

test("invalid frames and float32 collapse cannot publish hair", (): void => {
  const value: IHumanScalpSample = hemisphere(0, 0);
  const bad: IHumanScalpSample[] = [
    { ...value, position: [NaN, 0, 0] },
    { ...value, normal: [0, 0, 0] },
    { ...value, tangent: value.normal },
    { ...value, tangent: [0, Infinity, 0] },
  ];
  for (const frame of bad)
    assert.throws(
      (): IHumanScalpHair | null =>
        prepareHumanScalpHair(
          { generation: {}, sample: (): IHumanScalpSample => frame },
          crop,
          layout,
        ),
      /frame/,
    );
  const hair: IHumanScalpHair = prepareHumanScalpHair(
    { generation: {}, sample: hemisphere },
    { ...crop, length: Number.MIN_VALUE },
    layout,
  )!;
  assert.throws((): IAutoMovieMesh => hair.create("cards"), /float32/);
});

test("a radius edit displaces every card rigidly along its own root normal", (): void => {
  function changed(radius: number): IHumanScalpHair {
    const surface: IHumanScalpSurface = {
      generation: {},
      sample(a: number, v: number): IHumanScalpSample {
        const frame: IHumanScalpSample = hemisphere(a, v);
        const [x, y, z]: AutoMovieVector3Tuple = frame.normal;
        return { ...frame, position: [x * radius, 1 + y * radius, z * radius] };
      },
    };
    return prepareHumanScalpHair(surface, crop, layout)!;
  }
  const old: IHumanScalpHair = changed(0.1);
  const edited: IHumanScalpHair = changed(0.10001);
  assert.notEqual(old.generation, edited.generation);
  const before: number[] = old.create("cards").positions;
  const after: number[] = edited.create("cards").positions;
  for (let i: number = 0; i < before.length; i += 12) {
    for (let k: number = 0; k < 3; ++k) {
      const centre: number = k === 1 ? 1 : 0;
      const root: number = (before[i + k] + before[i + k + 3]) / 2;
      const delta: number = (root - centre) / 10000;
      for (let j: number = i + k; j < i + 12; j += 3)
        assert.ok(nclose(after[j] - before[j], delta, 1e-12));
    }
  }
});

test("a generation change during sampling invalidates the whole crop", (): void => {
  let generation: object = {};
  const surface: IHumanScalpSurface = {
    get generation(): object {
      return generation;
    },
    sample(a: number, v: number): IHumanScalpSample {
      if (v === 1) generation = {};
      return hemisphere(a, v);
    },
  };
  assert.throws(
    (): IHumanScalpHair | null => prepareHumanScalpHair(surface, crop, layout),
    /Stale/,
  );
});

test("the last allowable direct stroke batch fits below primitive restart", (): void => {
  let reads: number = 0;
  const surface: IHumanScalpSurface = {
    generation: {},
    sample(a: number, v: number): IHumanScalpSample {
      ++reads;
      return hemisphere(a, v);
    },
  };
  // 1,820 guides occupy 65,520 direct vertices. The next guide overflows.
  const full: IHumanScalpLayout = { ...layout, rings: 1, sectors: 1819 };
  const direct: IAutoMovieMesh = prepareHumanScalpHair(surface, crop, full)!
    .create("direct");
  assert.equal(direct.positions.length / 3, 65520);
  assert.ok(direct.indices!.every((id: number): boolean => id >= 0 && id < 65535));
  assert.throws(
    (): IHumanScalpHair | null =>
      prepareHumanScalpHair(surface, crop, { ...full, sectors: 1820 }),
    /budget/,
  );
  assert.equal(reads, 1820);
});
