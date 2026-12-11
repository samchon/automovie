import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieEngineConstruction } from "@automovie/engine";
import type {
  IAutoMovieConstructionRealization,
  IAutoMovieHumanMouthConstruction,
  IAutoMovieHumanOralAnatomy,
  IAutoMovieHumanToothPlacement,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanMouthCreate } from "../mouth/humanMouthCreate";
import { HUMAN_MOUTH_PRIOR_GINGIVA } from "../mouth-prior/HUMAN_MOUTH_PRIOR_GINGIVA";
import { humanMouthLingualCurve } from "./humanMouthLingualCurve";
import { humanMouthParts } from "./humanMouthParts";

/** A generic adult head's mouth inputs, millimetres, the stomion at height 0 and the face's front near x = 90. */
function inputs(): IAutoMovieHumanMouthConstruction.IInputs {
  return {
    stomion: 0,
    width: 25,
    upper: 8,
    lower: 10,
    gap: 0,
    subnasale: 20,
    menton: [65, -45],
    cervical: [40, -45],
    sex: 0,
    gonion: 0,
    jaw: [-90, 20],
    contact: (u: number): number => -1.5 * u * u,
    front: (y: number, z: number): number => 90 - (z * z) / 60 - (y * y) / 200,
  };
}

/** Largest distance a realized triangle stands off its part, mm. */
const CHORD_MM: number = 0.2;

const REALIZED: Map<IAutoMovieViewPart, IAutoMovieConstructionRealization.IRealization> = new Map();

/** Each part's realization, once. */
function realize(part: IAutoMovieViewPart): IAutoMovieConstructionRealization.IRealization {
  const found: IAutoMovieConstructionRealization.IRealization | undefined = REALIZED.get(part);
  if (found !== undefined) return found;
  const real: IAutoMovieConstructionRealization.IRealization = AutoMovieEngineConstruction.realize(
    { name: part.name, root: { type: "source", name: part.name, source: part.name } },
    { chord: CHORD_MM / 1000, sources: new Map([[part.name, part]]) },
  );
  REALIZED.set(part, real);
  return real;
}

/** Edges used by exactly one triangle. */
function openEdges(indices: ArrayLike<number>): number {
  const count: Map<number, number> = new Map();
  for (let t: number = 0; t < indices.length; t += 3)
    for (let k: number = 0; k < 3; ++k) {
      const a: number = indices[t + k]!;
      const b: number = indices[t + ((k + 1) % 3)]!;
      const key: number = a < b ? a * 4294967296 + b : b * 4294967296 + a;
      count.set(key, (count.get(key) ?? 0) + 1);
    }
  let open: number = 0;
  for (const n of count.values()) if (n === 1) ++open;
  return open;
}

describe("humanMouthParts", (): void => {
  const mouth: IAutoMovieHumanOralAnatomy = humanMouthCreate(inputs()).mouth;
  const parts: IAutoMovieViewPart[] = humanMouthParts(mouth, 0.5);

  test("builds every crown, both gums and the tongue", (): void => {
    assert.equal(parts.length, mouth.teeth.length + 3);
    assert.deepEqual(
      parts.slice(-3).map((part: IAutoMovieViewPart): string => part.name),
      ["mouth.gum.upper", "mouth.gum.lower", "mouth.tongue"],
    );
  });

  test("realizes each part as one closed surface", (): void => {
    for (const part of parts) {
      const real = realize(part);
      assert.deepEqual(real.diagnostics, [], part.name);
      assert.ok(real.mesh.indices.length > 0, part.name);
      assert.equal(openEdges(real.mesh.indices), 0, `${part.name} is closed`);
    }
  });

  test("keeps each crown between its root's stub and its edge along its axis", (): void => {
    for (const tooth of mouth.teeth) {
      const part: IAutoMovieViewPart = parts.find(
        (p: IAutoMovieViewPart): boolean => p.name === `mouth.tooth.${tooth.name}`,
      )!;
      const positions: ArrayLike<number> = realize(part).mesh.positions;
      const reach: number = Math.hypot(tooth.crown.width, tooth.crown.depth) / 2;
      for (let i: number = 0; i < positions.length; i += 3) {
        const d: number[] = [0, 1, 2].map(
          (k: number): number => positions[i + k]! * 1000 - tooth.neck[k]!,
        );
        const along: number = d[0]! * tooth.axis[0] + d[1]! * tooth.axis[1] + d[2]! * tooth.axis[2];
        const across: number = Math.sqrt(Math.max(0, d[0]! ** 2 + d[1]! ** 2 + d[2]! ** 2 - along ** 2));
        assert.ok(along >= -HUMAN_MOUTH_PRIOR_GINGIVA - 1e-6, `${tooth.name} reaches below its stub`);
        assert.ok(along <= tooth.crown.height + 1e-6, `${tooth.name} reaches past its edge`);
        assert.ok(across <= reach + 1e-6, `${tooth.name} reaches past its crown`);
      }
    }
  });

  test("rests the tongue between the floor and the dorsum, from its back to its tip", (): void => {
    const positions: ArrayLike<number> = realize(parts.at(-1)!).mesh.positions;
    const { tongue } = mouth;
    // A smooth loft through sampled sections may pass a held extreme by a sliver of the height between samples.
    const slack: number = 0.02 * (tongue.dorsum - tongue.floor);
    for (let i: number = 0; i < positions.length; i += 3) {
      const x: number = positions[i]! * 1000;
      const y: number = positions[i + 1]! * 1000;
      assert.ok(x >= tongue.back - slack && x <= tongue.tip + slack, `x ${x}`);
      assert.ok(y >= tongue.floor - slack && y <= tongue.dorsum + slack, `y ${y}`);
    }
  });

  test("rests the tongue's margins against the lower crowns' lingual faces, its tip behind the incisors", (): void => {
    const positions: ArrayLike<number> = realize(parts.at(-1)!).mesh.positions;
    const curve: [number, number][] = humanMouthLingualCurve(mouth.teeth);
    const lingual = (x: number): number => {
      const i: number = curve.findIndex(([b]: [number, number]): boolean => b >= x);
      const [a, za] = curve[i - 1]!;
      const [b, zb] = curve[i]!;
      return za + ((zb - za) * (x - a)) / (b - a);
    };
    // MetaHuman's margins stand within about a millimetre of its crowns; one
    // scale on the law's widths leaves up to about as much again.
    const tolerance: number = 1.5;
    let front: number = -Infinity;
    for (let i: number = 0; i < positions.length; i += 3) front = Math.max(front, positions[i]! * 1000);
    assert.ok(front < curve.at(-1)![0], `the tip at ${front} stands behind the incisors`);
    // The margins, short of the tip's rounded end.
    for (let x: number = curve[0]![0] + 0.25; x < front - 1; x += 0.5) {
      let half: number = 0;
      for (let i: number = 0; i < positions.length; i += 3)
        if (Math.abs(positions[i]! * 1000 - x) < 0.25) half = Math.max(half, Math.abs(positions[i + 2]! * 1000));
      assert.ok(Math.abs(half - lingual(x)) <= tolerance, `margin ${half} against ${lingual(x)} at ${x}`);
    }
  });

  test("wraps every neck of a jaw in its gum", (): void => {
    for (const jaw of ["upper", "lower"] as const) {
      const positions: ArrayLike<number> = realize(
        parts.find((p: IAutoMovieViewPart): boolean => p.name === `mouth.gum.${jaw}`)!,
      ).mesh.positions;
      const lo: number[] = [Infinity, Infinity, Infinity];
      const hi: number[] = [-Infinity, -Infinity, -Infinity];
      for (let i: number = 0; i < positions.length; i += 3)
        for (let k: number = 0; k < 3; ++k) {
          lo[k] = Math.min(lo[k]!, positions[i + k]! * 1000);
          hi[k] = Math.max(hi[k]!, positions[i + k]! * 1000);
        }
      for (const tooth of mouth.teeth.filter(
        (t: IAutoMovieHumanToothPlacement): boolean => t.jaw === jaw,
      ))
        // The margin runs at the neck, so the neck may sit on the gum's chord-sampled bound.
        tooth.neck.forEach((value: number, k: number): void =>
          assert.ok(value >= lo[k]! - CHORD_MM && value <= hi[k]! + CHORD_MM, `${tooth.name}'s neck lies in its gum`),
        );
    }
  });
});
