import { AutoMovieGeometryMath, AutoMovieGeometryRigPoseOperations } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieMeshMorphTarget,
  IAutoMovieShapeWeight,
  IAutoMovieSkinRig,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_SKIN_ACCURACY } from "../skin-rig/HUMAN_SKIN_ACCURACY";
import { HUMAN_CALF_BELLIES } from "./HUMAN_CALF_BELLIES";
import type { IHumanMuscleBelly } from "./IHumanMuscleBelly";
import { activateHumanCalves } from "./activateHumanCalves";
import { liftHumanMuscleBelly } from "./liftHumanMuscleBelly";
import { prepareHumanCalfTargets } from "./prepareHumanCalfTargets";
import { prepareHumanCalfTransfer } from "./prepareHumanCalfTransfer";
import { readHumanBellySection } from "./readHumanBellySection";

const AROUND: number = 48;
const ALONG: number = 60;

/** Two upright tubes about the shins, closed at both ends, `size` times as large and as coarse. */
function legs(size: number, rightRadius = 0.05): Parameters<typeof prepareHumanCalfTargets>[0] {
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  const jointPositions: Map<string, AutoMovieVector3Tuple> = new Map();
  for (const [side, z] of [["left", -0.1], ["right", 0.1]] as const) {
    const first: number = positions.length / 3;
    const radius = side === "right" ? rightRadius : 0.05;
    for (let i: number = 0; i <= ALONG; ++i)
      for (let j: number = 0; j < AROUND; ++j) {
        const angle: number = (2 * Math.PI * j) / AROUND;
        const [x, w]: [number, number] = [AutoMovieGeometryMath.cos(angle), AutoMovieGeometryMath.sin(angle)];
        positions.push(size * radius * x, size * (0.06 + (0.44 * i) / ALONG), size * (z + radius * w));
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

test.each([8, 16])("Read a calf section once per participating belly and point at %d places per belly", (count): void => {
  let widths = 0;
  let contractions = 0;
  let inactive = 0;
  for (const belly of HUMAN_CALF_BELLIES) {
    const low = belly.sections[0]!.at;
    const high = belly.sections.at(-1)!.at;
    const transfer = prepareHumanCalfTransfer({
      ...belly,
      get contraction() {
        ++contractions;
        return belly.contraction;
      },
      sections: belly.sections.map((section) => ({
        ...section,
        get width() {
          ++widths;
          return section.width;
        },
      })),
    });
    const extent = [0.04, 0.05] as const;
    const edge = 0.85;
    const b = -0.8;
    for (let i = 0; i < count; ++i) {
      const a = i % 2 ? -0.6 : 0.6;
      const at = i === count - 1 ? high : low + (high - low) * i / (count - 1);
      const { out, front, width, depth } = readHumanBellySection(belly.sections, at);
      const x = (a - out) / (width + 0.22);
      const z = (b - front) / (depth + 0.23);
      const lift = Math.sqrt(extent[0] * extent[1] * width * depth) * (1 / Math.sqrt(1 - belly.contraction) - 1);
      const expected = edge * (belly.gain + belly.flank * a * a) * AutoMovieGeometryMath.exp(-0.77 * (x * x + z * z)) * lift;
      const point = { a, b, at, extent, edge };
      assert.equal(transfer(point), expected);
      // The opposite flank at the same height shares the section, not the lift.
      const opposite = (-a - out) / (width + 0.22);
      assert.equal(
        transfer({ ...point, a: -a }),
        edge * (belly.gain + belly.flank * a * a) *
          AutoMovieGeometryMath.exp(-0.77 * (opposite * opposite + z * z)) * lift,
      );
      const before = widths;
      assert.equal(transfer({ ...point, edge: 0 }), 0);
      assert.equal(transfer({ ...point, at: low - 1e-6 }), 0);
      assert.equal(transfer({ ...point, at: high + 1e-6 }), 0);
      inactive += widths - before;
    }
  }
  // Two endpoints and their neighbours determine one cubic.
  assert.ok(inactive === 0 && widths <= 4 * count * HUMAN_CALF_BELLIES.length && contractions <= HUMAN_CALF_BELLIES.length,
    JSON.stringify({ widths, inactive, contractions }));
});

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
        const ratio: number = (radius + lift) / radius;
        const volume: number = ratio * ratio * (1 - belly.contraction);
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

test.each([1, 2])("both calves share one surface fan at scale %s", (scale: number): void => {
  const skin: ReturnType<typeof legs> = legs(scale);
  const sides: string[] = ["left", "right"];
  function measure(active: readonly string[], source = skin) {
    const jointPositions = new Map<string, AutoMovieVector3Tuple>();
    for (const [name, [x, y, z]] of source.jointPositions)
      jointPositions.set(name, [x, active.some((side) => name.startsWith(side)) ? y : y + scale, z]);
    let reads: number = 0;
    const indices: ArrayLike<number> = { length: source.indices.length };
    for (let i: number = 0; i < indices.length; ++i)
      Object.defineProperty(indices, i, {
        get(): number {
          ++reads;
          return source.indices[i]!;
        },
      });
    const targets = prepareHumanCalfTargets({ ...source, jointPositions, indices });
    return { targets, reads };
  }
  const both = measure(sides);
  const singles = sides.map((side) => measure([side]));
  const empty = measure([]);
  assert.deepEqual(empty, { targets: [], reads: 0 });
  assert.deepEqual(both.targets, singles.flatMap(({ targets }) => targets));
  assert.equal(both.targets.length, 6);
  // Each active leg integrates its own flux. Only the topology is shared.
  const count: number = skin.indices.length;
  assert.deepEqual(singles.map(({ reads }) => reads), [2 * count, 2 * count]);
  assert.equal(both.reads, 3 * count);

  // Narrow just the right calf. Its flux must change independently even
  // though both legs still share the same triangle fan.
  const narrower = legs(scale, 0.043);
  const independent = measure(["right"], narrower);
  const changed = measure(sides, narrower);
  assert.notDeepEqual(independent.targets, singles[1]!.targets);
  assert.deepEqual(changed.targets, [...singles[0]!.targets, ...independent.targets]);
  assert.equal(changed.reads, 3 * count);
  assert.deepEqual(prepareHumanCalfTargets(skin), both.targets);
});

test("a missing left shin cannot suppress the other leg and a stale pairing cannot mirror a resized calf", () => {
  const skin = legs(1, 0.043);
  const count = AROUND * (ALONG + 1);
  const paired = Int32Array.from({ length: 2 * count }, (_, i) =>
    (i < count ? count : -count) + i - i % AROUND + (AROUND - i % AROUND) % AROUND);
  const single = {
    ...skin,
    positions: Array.from(skin.positions).slice(3 * count),
    normals: Array.from(skin.normals).slice(3 * count),
    indices: Array.from(skin.indices).filter((v) => v >= count).map((v) => v - count),
  };
  const right = prepareHumanCalfTargets(single);
  assert.equal(right.length, HUMAN_CALF_BELLIES.length);
  assert.deepEqual(prepareHumanCalfTargets(single, undefined, new Int32Array(count).fill(-1)), right);
  assert.deepEqual(prepareHumanCalfTargets(skin, undefined, paired), prepareHumanCalfTargets(skin));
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

test("calf targets rest at zero even when the bound skin ankle is slightly plantarflexed", (): void => {
  const identityFrame = {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const zAxis = { x: 0, y: 0, z: 1 };
  const legRig = (ankleRest: number): IAutoMovieSkinRig => ({
    root: identityFrame,
    rig: {
      type: "rig",
      id: "calf-rest-test",
      channels: activateHumanCalves.channels,
      links: [
        { id: "hips", mass: null, solids: [] },
        { id: "leftLowerLeg", mass: null, solids: [] },
        { id: "leftFoot", mass: null, solids: [] },
        { id: "rightLowerLeg", mass: null, solids: [] },
        { id: "rightFoot", mass: null, solids: [] },
      ],
      joints: (["left", "right"] as const).flatMap((side) => [
        {
          id: `${side}LowerLeg`,
          parent: "hips",
          child: `${side}LowerLeg`,
          frame: identityFrame,
          motion: {
            type: "axes",
            axes: [
              {
                id: "flexion",
                motion: "turn",
                direction: zAxis,
                range: { least: 0, most: 145 },
                rest: 0,
              },
            ],
          },
        },
        {
          id: `${side}Foot`,
          parent: `${side}LowerLeg`,
          child: `${side}Foot`,
          frame: identityFrame,
          motion: {
            type: "axes",
            axes: [
              {
                id: "flexion",
                motion: "turn",
                direction: zAxis,
                range: { least: -50, most: 25 },
                rest: ankleRest,
              },
            ],
          },
        },
      ]),
    },
  });

  const plantarRest: number = -1.265645;
  const targets: IAutoMovieMeshMorphTarget[] = prepareHumanCalfTargets({
    ...legs(1),
    restFrames: {
      leftFoot: { flexion: { neutral: plantarRest, sign: 1 } },
      rightFoot: { flexion: { neutral: plantarRest, sign: 1 } },
    },
  });
  const poser: AutoMovieGeometryRigPoseOperations.IRigPoser = AutoMovieGeometryRigPoseOperations.prepareRigPoser(legRig(plantarRest));
  const weightsOf: (posed: AutoMovieGeometryRigPoseOperations.IPosedRig) => number[] =
    AutoMovieGeometryRigPoseOperations.prepareShapeWeights(targets, poser);

  assert.deepEqual(weightsOf(poser.rest), [0, 0, 0, 0, 0, 0]);
  const voluntary = activateHumanCalves(targets);
  const active = AutoMovieGeometryRigPoseOperations.prepareShapeWeights(voluntary, poser);
  // At a full heel raise the two measured knee endpoints determine
  // each belly's effort. The opposite knee takes the other endpoint.
  const order = ["gastrocnemius_medial", "gastrocnemius_lateral", "soleus"];
  const names = ["left", "right"].flatMap((side) =>
    order.map((muscle) => side + "LowerLeg_" + muscle + "_activation"));
  assert.deepEqual(activateHumanCalves.channels.map(({ id }) => id), names);
  const surface = legs(1);
  const columns = targets.map((target) => dense(target, surface.positions.length));
  for (const bent of ["left", "right"]) {
    const pose = [
      { coordinate: { of: "leftFoot", axis: "flexion" }, value: -40 },
      { coordinate: { of: "rightFoot", axis: "flexion" }, value: -40 },
      { coordinate: { of: bent + "LowerLeg", axis: "flexion" }, value: 90 },
    ];
    const straight = [1, 1, 0.72], flexed = [0.28, 0.28, 1];
    const passive = bent === "left" ? [...flexed, ...straight] : [...straight, ...flexed];
    for (const [channel, of] of names.entries()) {
      const efforts = active(poser.pose({ root: null, values: [...pose, { coordinate: { of }, value: 0.5 }] }));
      const shifts = new Array<number>(surface.positions.length).fill(0);
      for (const [i, base] of passive.entries()) {
        const sum = efforts[2 * i]! + efforts[2 * i + 1]!;
        assert.ok(Math.abs(sum - (i === channel ? (1 + base) / 2 : base)) < 1e-12, of);
        assert.deepEqual(voluntary[2 * i + 1]!.indices, targets[i]!.indices);
        assert.equal(voluntary[2 * i + 1]!.positions, targets[i]!.positions);
        for (let j = 0; j < shifts.length; ++j) shifts[j]! += sum * columns[i]![j]!;
      }
      assert.ok(Math.abs(swept(surface, shifts, false)) < 0.01 * swept(surface, shifts, true), of);
    }
  }
  assert.ok(active(poser.rest).every((weight) => weight === 0));
  for (const flexion of [plantarRest, -20, -40]) {
    const foot = { coordinate: { of: "leftFoot", axis: "flexion" }, value: flexion };
    const driven = weightsOf(poser.pose({ root: null, values: [foot] }));
    for (const value of [0, 0.5, 1]) {
      const values = [foot, { coordinate: { of: "leftLowerLeg_gastrocnemius_medial_activation" }, value }];
      const efforts = active(poser.pose({ root: null, values }));
      for (const [i, passive] of driven.entries()) {
        const sum = efforts[2 * i]! + efforts[2 * i + 1]!;
        const expected = i === 0 ? passive + (1 - passive) * value : passive;
        assert.ok(Math.abs(sum - expected) < 1e-12);
        assert.equal(voluntary[2 * i]!.positions, voluntary[2 * i + 1]!.positions);
      }
    }
  }
  assert.deepEqual(
    weightsOf(
      poser.pose({
        root: null,
        values: [
          { coordinate: { of: "leftFoot", axis: "flexion" }, value: 0 },
          { coordinate: { of: "rightFoot", axis: "flexion" }, value: 0 },
        ],
      }),
    ),
    [0, 0, 0, 0, 0, 0],
  );
  assert.deepEqual(
    weightsOf(
      poser.pose({
        root: null,
        values: [
          { coordinate: { of: "leftFoot", axis: "flexion" }, value: 15 },
          { coordinate: { of: "leftLowerLeg", axis: "flexion" }, value: 90 },
          { coordinate: { of: "rightFoot", axis: "flexion" }, value: 15 },
          { coordinate: { of: "rightLowerLeg", axis: "flexion" }, value: 90 },
        ],
      }),
    ),
    [0, 0, 0, 0, 0, 0],
  );
  const raisedStraight: readonly number[] = weightsOf(
    poser.pose({
      root: null,
      values: [
        { coordinate: { of: "leftFoot", axis: "flexion" }, value: -40 },
        { coordinate: { of: "rightFoot", axis: "flexion" }, value: -40 },
      ],
    }),
  );
  assert.equal(raisedStraight[0], 1);
  assert.equal(raisedStraight[1], 1);
  assert.ok(raisedStraight[2]! < 0.75);
  assert.equal(raisedStraight[3], 1);
  assert.equal(raisedStraight[4], 1);
  assert.ok(raisedStraight[5]! < 0.75);

  const raisedBent: readonly number[] = weightsOf(
    poser.pose({
      root: null,
      values: [
        { coordinate: { of: "leftFoot", axis: "flexion" }, value: -40 },
        { coordinate: { of: "leftLowerLeg", axis: "flexion" }, value: 90 },
        { coordinate: { of: "rightFoot", axis: "flexion" }, value: -40 },
        { coordinate: { of: "rightLowerLeg", axis: "flexion" }, value: 90 },
      ],
    }),
  );
  assert.ok(raisedBent[0]! < 0.3);
  assert.equal(raisedBent[2], 1);
  assert.ok(raisedBent[3]! < 0.3);
  assert.equal(raisedBent[5], 1);

  for (const edgeRest of [2, -35]) {
    const edgeTargets: IAutoMovieMeshMorphTarget[] = prepareHumanCalfTargets({
      ...legs(1),
      restFrames: {
        leftFoot: { flexion: { neutral: edgeRest, sign: 1 } },
        rightFoot: { flexion: { neutral: edgeRest, sign: 1 } },
      },
    });
    const edgePoser: AutoMovieGeometryRigPoseOperations.IRigPoser = AutoMovieGeometryRigPoseOperations.prepareRigPoser(legRig(edgeRest));
    assert.deepEqual(
      AutoMovieGeometryRigPoseOperations.prepareShapeWeights(edgeTargets, edgePoser)(edgePoser.rest),
      [0, 0, 0, 0, 0, 0],
    );
  }
});
