import type {
  AutoMovieVector3Tuple,
  IAutoMovieMeshMorphTarget,
  IAutoMovieShapeWeight,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_SKIN_ACCURACY } from "../skin-rig/HUMAN_SKIN_ACCURACY";
import { HUMAN_CALF_BELLIES } from "./HUMAN_CALF_BELLIES";
import type { IHumanMuscleBelly } from "./IHumanMuscleBelly";
import { liftHumanMuscleBelly } from "./liftHumanMuscleBelly";
import { prepareHumanCalfTargets } from "./prepareHumanCalfTargets";
import { readHumanBellySection } from "./readHumanBellySection";

const AROUND: number = 48;
const ALONG: number = 60;

/** Two upright tubes about the shins, closed at both ends, `size` times as large and as coarse. */
function legs(size: number): Parameters<typeof prepareHumanCalfTargets>[0] {
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  const jointPositions: Map<string, AutoMovieVector3Tuple> = new Map();
  for (const [side, z] of [["left", -0.1], ["right", 0.1]] as const) {
    const first: number = positions.length / 3;
    for (let i: number = 0; i <= ALONG; ++i)
      for (let j: number = 0; j < AROUND; ++j) {
        const angle: number = (2 * Math.PI * j) / AROUND;
        const [x, w]: [number, number] = [Math.cos(angle), Math.sin(angle)];
        positions.push(size * 0.05 * x, size * (0.06 + (0.44 * i) / ALONG), size * (z + 0.05 * w));
        normals.push(x, 0, w);
        const [a, b]: [number, number] = [first + AROUND * i + j, first + AROUND * i + ((j + 1) % AROUND)];
        if (i < ALONG) indices.push(a, a + AROUND, b, b, a + AROUND, b + AROUND);
      }
    jointPositions.set(`${side}Foot`, [0, size * 0.08, size * z]);
    jointPositions.set(`${side}LowerLeg`, [0, size * 0.48, size * z]);
    jointPositions.set(`${side}Toes`, [size * 0.15, 0, size * z]);
  }
  return { positions, normals, indices, jointPositions, accuracy: size * HUMAN_SKIN_ACCURACY };
}

function dense(target: IAutoMovieMeshMorphTarget, count: number): number[] {
  const out: number[] = new Array<number>(count).fill(0);
  target.indices!.forEach((v: number, i: number): void => {
    for (let k: number = 0; k < 3; ++k) out[3 * v + k] = target.positions[3 * i + k]!;
  });
  return out;
}

/** Volume under the side faces that the shifts sweep, to first order. */
function swept(skin: ReturnType<typeof legs>, shifts: readonly number[], absolute: boolean): number {
  let volume: number = 0;
  for (let v: number = 0; v < shifts.length / 3; ++v) {
    const out: number = [0, 1, 2].reduce(
      (sum: number, k: number): number => sum + shifts[3 * v + k]! * skin.normals[3 * v + k]!,
      0,
    );
    volume += absolute ? Math.abs(out) : out;
  }
  return volume;
}

test("a shorter belly keeps its volume, thins nowhere and runs out at its ends", (): void => {
  for (const belly of HUMAN_CALF_BELLIES) {
    const lifts: number[] = Array.from({ length: 101 }, (_: unknown, i: number): number => {
      const at: number = i / 100;
      const lift: number = liftHumanMuscleBelly(belly, [0.05, 0.05], at);
      const inside: boolean = at >= belly.sections[0]!.at && at <= belly.sections.at(-1)!.at;
      if (!inside) assert.equal(lift, 0);
      else {
        const { width, depth }: IHumanMuscleBelly.ISection = readHumanBellySection(belly.sections, at);
        const radius: number = 0.05 * Math.sqrt(width * depth);
        const volume: number = ((radius + lift) / radius) ** 2 * (1 - belly.contraction);
        assert.ok(Math.abs(volume - 1) < 1e-12, `${belly.name} ${at} ${volume}`);
        assert.ok(lift > 0);
      }
      assert.equal(liftHumanMuscleBelly({ ...belly, contraction: 0 }, [0.05, 0.05], at), 0);
      return lift;
    });
    // From nothing it rises to one thickest place and falls again.
    const top: number = lifts.indexOf(Math.max(...lifts));
    for (let i: number = 1; i <= 100; ++i)
      assert.ok((lifts[i]! - lifts[i - 1]!) * (i <= top ? 1 : -1) >= -2e-4, `${belly.name} ${i}`);
    // The lower end lies under open skin; the upper one ends beneath the knee's fade.
    const end: number = liftHumanMuscleBelly(belly, [0.05, 0.05], belly.sections[0]!.at);
    assert.ok(end < 0.1 * lifts[top]!, `${belly.name} ${end} of ${lifts[top]}`);
  }
});

test("the raised heel thickens the back of the calf and adds no volume", (): void => {
  const skin: ReturnType<typeof legs> = legs(1);
  const targets: IAutoMovieMeshMorphTarget[] = prepareHumanCalfTargets(skin);
  assert.deepEqual(
    targets.map((t: IAutoMovieMeshMorphTarget): string => t.name),
    ["left", "right"].flatMap((side: string): string[] =>
      HUMAN_CALF_BELLIES.map((b: IHumanMuscleBelly): string => `${side}LowerLeg_${b.name}`),
    ),
  );
  for (const target of targets) {
    const shifts: number[] = dense(target, skin.positions.length);
    const largest: number = Math.max(...shifts.map(Math.abs));
    assert.ok(largest > 5e-4 && largest < 0.012, `${target.name} ${largest}`);
    assert.ok(Math.abs(swept(skin, shifts, false)) < 0.01 * swept(skin, shifts, true), target.name);
    const side: number = target.name.startsWith("right") ? 1 : -1;
    for (const v of target.indices!) assert.ok(side * skin.positions[3 * v + 2]! > 0);
  }
  // The medial head, behind and towards the other leg, at its thickest place.
  const medial: number[] = dense(targets[3]!, skin.positions.length);
  const row: number = Math.round(((0.08 + 0.654 * 0.4 - 0.06) / 0.44) * ALONG);
  const behind: number = skin.positions.length / 6 + AROUND * row + Math.round((AROUND * 205) / 360);
  assert.ok(medial[3 * behind]! < -1e-3, `${medial[3 * behind]}`);
});

test("the two legs answer as reflections and a larger leg in proportion", (): void => {
  const skin: ReturnType<typeof legs> = legs(1);
  const [once, twice]: number[][][] = [skin, legs(2)].map((body): number[][] =>
    prepareHumanCalfTargets(body).map((t: IAutoMovieMeshMorphTarget): number[] => dense(t, skin.positions.length)),
  );
  const half: number = skin.positions.length / 6;
  for (let b: number = 0; b < 3; ++b)
    for (let v: number = 0; v < half; ++v) {
      const [i, j]: [number, number] = [Math.floor(v / AROUND), v % AROUND];
      const other: number = half + AROUND * i + ((AROUND - j) % AROUND);
      for (let k: number = 0; k < 3; ++k) {
        const own: number = once![b]![3 * v + k]!;
        assert.ok(Math.abs(own - (k === 2 ? -1 : 1) * once![b + 3]![3 * other + k]!) < 1e-9);
        assert.ok(Math.abs(2 * own - twice![b]![3 * v + k]!) < 1e-9);
      }
    }
});

test("a bent knee hands the effort from the gastrocnemius to the soleus", (): void => {
  const weight = (target: IAutoMovieMeshMorphTarget, ankle: number, knee: number): number =>
    target.weight!.factors.reduce((product: number, { coordinate, curve }: IAutoMovieShapeWeight.IFactor): number => {
      assert.equal(coordinate.axis, "flexion");
      const x: number = coordinate.of.endsWith("Foot") ? ankle : knee;
      const [a, b] = curve.points as [{ source: number; output: number }, { source: number; output: number }];
      const u: number = Math.min(1, Math.max(0, (x - a.source) / (b.source - a.source)));
      return product * (a.output + u * (b.output - a.output));
    }, 1);
  const [medial, , soleus]: IAutoMovieMeshMorphTarget[] = prepareHumanCalfTargets(legs(1));
  for (const target of [medial!, soleus!]) {
    assert.equal(weight(target, 0, 0), 0);
    assert.equal(weight(target, 15, 90), 0);
  }
  assert.equal(weight(medial!, -40, 0), 1);
  assert.ok(weight(medial!, -40, 90) < 0.3);
  assert.equal(weight(soleus!, -40, 90), 1);
  assert.ok(weight(soleus!, -40, 0) < 0.75);
});

test("a skin without a shin gives no target", (): void => {
  const skin: ReturnType<typeof legs> = legs(1);
  assert.deepEqual(prepareHumanCalfTargets({ ...skin, positions: [], normals: [], indices: [] }), []);
});
