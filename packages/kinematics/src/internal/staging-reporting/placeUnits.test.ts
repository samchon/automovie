import { AutoMovieGeometryRotationVectorOperations } from "@automovie/geometry";
import type {
  IAutoMovieRig,
  IAutoMovieStagedCurve,
  IAutoMovieStagedMotion,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import {
  AutoMoviePhysicsClearance,
  AutoMoviePhysicsClearanceReading,
} from "@automovie/physics";
import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

import { samplePlaced } from "../clearance-measuring/samplePlaced";
import { playStated } from "../test/playStated";
import type { IAskedPair } from "./IAskedPair";
import type { ISolidUnit } from "./ISolidUnit";
import { pairLaw } from "./pairLaw";
import { placeUnits } from "./placeUnits";

function makeArticulatedArmRig(id: string): IAutoMovieRig {
  return {
    type: "rig",
    id,
    materials: [{ id: "steel" }],
    sites: [],
    links: [
      {
        id: "base",
        mass: null,
        solids: [
          {
            id: "base-box",
            material: "steel",
            kind: "box",
            halfExtents: { x: 0.1, y: 0.1, z: 0.1 },
            transform: {
              position: { x: 0, y: 0, z: 0 },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
            },
          },
        ],
      },
      {
        id: "boom",
        mass: null,
        solids: [
          {
            id: "boom-box",
            material: "steel",
            kind: "box",
            halfExtents: { x: 0.4, y: 0.05, z: 0.05 },
            transform: {
              position: { x: 0.4, y: 0, z: 0 },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
            },
          },
        ],
      },
      {
        id: "stick",
        mass: null,
        solids: [
          {
            id: "stick-box",
            material: "steel",
            kind: "box",
            halfExtents: { x: 0.3, y: 0.04, z: 0.04 },
            transform: {
              position: { x: 0.3, y: 0, z: 0 },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
            },
          },
        ],
      },
      {
        id: "tip",
        mass: null,
        solids: [
          {
            id: "tip-box",
            material: "steel",
            kind: "box",
            halfExtents: { x: 0.15, y: 0.05, z: 0.05 },
            transform: {
              position: { x: 0.2, y: 0.05, z: 0 },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
            },
          },
        ],
      },
    ],
    joints: [
      {
        id: "shoulder",
        parent: "base",
        child: "boom",
        frame: {
          position: { x: 0, y: 0.2, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
        motion: {
          type: "axes",
          axes: [
            { id: "yaw", motion: "turn", direction: { x: 0, y: 1, z: 0 }, rest: 0, range: { least: -180, most: 180 } },
          ],
        },
      },
      {
        id: "elbow",
        parent: "boom",
        child: "stick",
        frame: {
          position: { x: 0.8, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
        motion: {
          type: "axes",
          axes: [
            { id: "pitch", motion: "turn", direction: { x: 0, y: 0, z: 1 }, rest: 0, range: { least: -180, most: 180 } },
            { id: "extend", motion: "slide", direction: { x: 1, y: 0, z: 0 }, rest: 0, range: { least: -2, most: 2 } },
          ],
        },
      },
      {
        id: "wrist",
        parent: "stick",
        child: "tip",
        frame: {
          position: { x: 0.6, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
        motion: {
          type: "axes",
          axes: [
            { id: "pitch", motion: "turn", direction: { x: 0, y: 0, z: 1 }, rest: 0, range: { least: -180, most: 180 } },
          ],
        },
      },
    ],
  };
}

function makeSimpleBoxRig(id: string, half: number = 0.08): IAutoMovieRig {
  return {
    type: "rig",
    id,
    materials: [{ id: "steel" }],
    sites: [],
    links: [
      {
        id: "root",
        mass: null,
        solids: [
          {
            id: "box",
            material: "steel",
            kind: "box",
            halfExtents: { x: half, y: half, z: half },
            transform: {
              position: { x: 0, y: 0, z: 0 },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
            },
          },
        ],
      },
    ],
  };
}

function unitsOf(motion: IAutoMovieStagedMotion): readonly ISolidUnit[] {
  const out: ISolidUnit[] = [];
  for (let body: number = 0; body < motion.bodies.length; ++body) {
    const rig = motion.bodies[body]!.rig;
    for (let link: number = 0; link < rig.links.length; ++link) {
      const solids = rig.rig.links.find((l) => l.id === rig.links[link]!.id)!.solids;
      if (solids.length === 0) continue;
      out.push({
        body,
        link,
        numbers: solids.map((_, idx) => idx),
        solids,
      });
    }
  }
  return out;
}

/** Max empirical world-space speed over all 8 box corners of a unit across `[from, to]`. */
function denseCornerMaxSpeed(
  placed: ReturnType<typeof placeUnits>,
  unit: number,
  center: readonly [number, number, number],
  half: readonly [number, number, number],
  from: number,
  to: number,
  samples: number = 240,
): number {
  const slot: number = placed.slots[unit]!;
  const placesA: Float64Array = new Float64Array(
    7 * placed.bodies.links.length,
  );
  const placesB: Float64Array = new Float64Array(
    7 * placed.bodies.links.length,
  );
  const rotA: Float64Array = new Float64Array(3);
  const rotB: Float64Array = new Float64Array(3);
  const dt: number = (to - from) / samples;
  let maxV: number = 0;
  for (let i: number = 0; i < samples; ++i) {
    const t0: number = from + i * dt;
    const t1: number = i + 1 === samples ? to : from + (i + 1) * dt;
    const h: number = t1 - t0;
    placed.place(t0, placesA);
    placed.place(t1, placesB);
    const off: number = 7 * slot;
    for (const sx of [-1, 1])
      for (const sy of [-1, 1])
        for (const sz of [-1, 1]) {
          const lx: number = center[0] + sx * half[0];
          const ly: number = center[1] + sy * half[1];
          const lz: number = center[2] + sz * half[2];
          AutoMovieGeometryRotationVectorOperations.turnVector(
            placesA,
            off + 3,
            lx,
            ly,
            lz,
            rotA,
            0,
          );
          AutoMovieGeometryRotationVectorOperations.turnVector(
            placesB,
            off + 3,
            lx,
            ly,
            lz,
            rotB,
            0,
          );
          const dx: number =
            placesB[off]! + rotB[0]! - (placesA[off]! + rotA[0]!);
          const dy: number =
            placesB[off + 1]! + rotB[1]! - (placesA[off + 1]! + rotA[1]!);
          const dz: number =
            placesB[off + 2]! + rotB[2]! - (placesA[off + 2]! + rotA[2]!);
          const v: number = Math.sqrt(dx * dx + dy * dy + dz * dz) / h;
          if (v > maxV) maxV = v;
        }
  }
  return maxV;
}

describe("Phase 1 articulated finite maxSpeed in placeUnits", (): void => {
  test("shares ancestor bounds without sampling an unrelated moving branch", (): void => {
    const { motion } = playStated({
      end: 1,
      bodies: ["left", "right"].map((id, i) => ({
        id,
        rig: makeArticulatedArmRig(id),
        place: [i, 0, 0],
        values: {
          "shoulder.yaw": [0, 12, -18, 9],
          "elbow.pitch": [0, i + 2],
          "elbow.extend": [0, 0.5],
          "wrist.pitch": [0, i - 5],
        },
      })),
      statements: [],
    });
    const reads = motion.bodies.map(({ rig }) => new Uint32Array(rig.coordinates.length));
    const counted: IAutoMovieStagedMotion = {
      ...motion,
      bodies: motion.bodies.map((body, i) => ({
        ...body,
        rig: {
          ...body.rig,
          coordinates: body.rig.coordinates.map((coordinate, j) => ({
            ...coordinate,
            get motion() {
              ++reads[i]![j]!;
              return coordinate.motion;
            },
          })),
        },
      })),
    };
    const units = unitsOf(motion);
    const reference = placeUnits(motion, units, motion.interval);
    const placed = placeUnits(counted, units, motion.interval);
    const places = new Float64Array(7 * placed.bodies.links.length);
    for (const from of [0.75, 0, 0.5, 0.75]) {
      placed.place(from, places);
      for (const row of reads) row.fill(0);
      const speed = placed.prepareSpeedSpan!(from, 1, places);
      assert.equal(speed(0), 0);
      assert.ok(reads.every((row) => row.every((n) => n === 0)));
      assert.equal(speed(1), reference.maxSpeed!(1, from, 1));
      const shoulder: number = reads[0]![0]!;
      assert.ok(shoulder > 0);
      assert.ok(reads[0]!.subarray(1).every((n) => n === 0));
      assert.equal(speed(3), reference.maxSpeed!(3, from, 1));
      assert.equal(reads[0]![0], shoulder);
      assert.ok(reads[0]!.every((n) => n > 0));
      assert.ok(reads[1]!.every((n) => n === 0));
      const prior: Uint32Array = reads[0]!.slice();
      assert.equal(speed(7), reference.maxSpeed!(7, from, 1));
      assert.ok(reads[1]!.every((n) => n > 0));
      assert.equal(speed(2), reference.maxSpeed!(2, from, 1));
      assert.deepEqual(reads[0], prior);
    }
  });

  test("articulated chain with turn+slide joints and carried payload yields finite conservative speed bounds", (): void => {
    const armRig: IAutoMovieRig = makeArticulatedArmRig("arm");
    const boxRig: IAutoMovieRig = makeSimpleBoxRig("payload", 0.08);
    const holdRel: IAutoMovieStagingStatement = {
      type: "relation",
      id: "hold-payload",
      during: {
        type: "interval",
        from: { type: "instant", id: "start" },
        to: null,
      },
      meet: "frames",
      a: { type: "body", body: "arm" },
      b: { type: "body", body: "payload" },
    };
    const played = playStated({
      end: 1,
      bodies: [
        {
          id: "arm",
          rig: armRig,
          place: [[0, 0.4, 0.2], 0, [0, -0.2]],
          values: {
            "shoulder.yaw": [0, 90, -20],
            "elbow.pitch": [10, 60],
            "elbow.extend": [0.3, 0.5],
            "wrist.pitch": [0, -120],
          },
        },
        {
          id: "payload",
          rig: boxRig,
          place: [0.35, 0.05, 0],
          by: { relation: "hold-payload", body: "arm", link: 3 },
        },
      ],
      statements: [holdRel],
    });
    const units: readonly ISolidUnit[] = unitsOf(played.motion);
    const placed = placeUnits(played.motion, units, { start: 0, end: 1 });
    assert.ok(placed.maxSpeed !== undefined);

    // Units 0..3 are base, boom, stick, tip; unit 4 is carried payload.
    const specs: readonly {
      readonly unit: number;
      readonly center: readonly [number, number, number];
      readonly half: readonly [number, number, number];
    }[] = [
      { unit: 1, center: [0.4, 0, 0], half: [0.4, 0.05, 0.05] },
      { unit: 2, center: [0.3, 0, 0], half: [0.3, 0.04, 0.04] },
      { unit: 3, center: [0.2, 0.05, 0], half: [0.15, 0.05, 0.05] },
      { unit: 4, center: [0, 0, 0], half: [0.08, 0.08, 0.08] },
    ];
    for (const [from, to] of [
      [0, 1],
      [0, 0.25],
      [0.25, 0.75],
      [0.75, 1],
    ] as const) {
      for (const { unit, center, half } of specs) {
        const bound: number = placed.maxSpeed(unit, from, to);
        assert.ok(
          bound > 0 && bound < Infinity,
          `unit ${unit} on [${from}, ${to}]: expected finite positive bound, got ${bound}`,
        );
        const empirical: number = denseCornerMaxSpeed(
          placed,
          unit,
          center,
          half,
          from,
          to,
        );
        assert.ok(
          bound >= empirical,
          `unit ${unit} on [${from}, ${to}]: bound ${bound} < empirical ${empirical}`,
        );
      }
    }
  });

  test("stationary articulated chain returns 0; jump inside span returns Infinity while smooth halves stay finite", (): void => {
    const armRig: IAutoMovieRig = makeArticulatedArmRig("arm");
    const stillPlayed = playStated({
      end: 1,
      bodies: [{ id: "arm", rig: armRig }],
      statements: [],
    });
    const stillPlaced = placeUnits(
      stillPlayed.motion,
      unitsOf(stillPlayed.motion),
      { start: 0, end: 1 },
    );
    assert.equal(stillPlaced.maxSpeed!(3, 0, 1), 0);

    // Piecewise curve with an instantaneous discontinuity at t = 0.5 s.
    const jumpCurve: IAutoMovieStagedCurve = {
      kind: "scalar",
      width: 1,
      times: Float64Array.of(0, 0.5, 1),
      coefficients: Float64Array.of(
        0, 40, 0, 0,
        90, 40, 0, 0,
      ),
    };
    const basePlayed = playStated({
      end: 1,
      bodies: [
        {
          id: "arm",
          rig: armRig,
          values: { "shoulder.yaw": [0, 40] },
        },
      ],
      statements: [],
    });
    const curveIdx: number = basePlayed.motion.bodies[0]!.coordinates[0]!;
    const jumpedCurves: IAutoMovieStagedCurve[] = [...basePlayed.motion.curves];
    jumpedCurves[curveIdx] = jumpCurve;
    const jumpedMotion: IAutoMovieStagedMotion = {
      ...basePlayed.motion,
      curves: jumpedCurves,
    };
    const jumpedPlaced = placeUnits(jumpedMotion, unitsOf(jumpedMotion), {
      start: 0,
      end: 1,
    });
    assert.equal(jumpedPlaced.maxSpeed!(3, 0, 1), Infinity);
    const leftBound: number = jumpedPlaced.maxSpeed!(3, 0, 0.5);
    const rightBound: number = jumpedPlaced.maxSpeed!(3, 0.5, 1);
    assert.ok(
      leftBound > 0 && leftBound < Infinity,
      `expected finite positive leftBound, got ${leftBound} (right=${rightBound})`,
    );
    assert.ok(
      rightBound > 0 && rightBound < Infinity,
      `expected finite positive rightBound, got ${rightBound}`,
    );
  });

  test("samplePlaced with finite articulated maxSpeed catches between-frame breach and skips frames when far apart", (): void => {
    const armRig: IAutoMovieRig = makeArticulatedArmRig("arm");
    const postRig: IAutoMovieRig = makeSimpleBoxRig("post", 0.08);
    // Tip starts at ~x = 1.6 m. Swing shoulder fast from -20° through 0° (at t = 1/48 s, halfway between 24fps frames) to +20°.
    // Over [0, 1/24]: yaw(t) = -20 + 960 * t -> yaw(0) = -20°, yaw(1/48) = 0°, yaw(1/24) = +20°.
    // At yaw = 0°, tip box center is at (1.6, 0.25, 0), half x=0.15, z=0.05; post at (1.6, 0.25, 0) collides at t=1/48!
    // At t = 0 and t = 1/24 (yaw = ±20°), tip z ≈ ±1.6 * sin(20°) ≈ ±0.55 m — well clear of post at z = 0!
    const played = playStated({
      end: 1 / 24,
      bodies: [
        {
          id: "arm",
          rig: armRig,
          values: {
            "shoulder.yaw": [-20, 960],
          },
        },
        {
          id: "post",
          rig: postRig,
          place: [1.6, 0.25, 0],
        },
      ],
      statements: [],
    });
    const units: readonly ISolidUnit[] = unitsOf(played.motion);
    const placed = placeUnits(played.motion, units, { start: 0, end: 1 / 24 });
    const tipUnit: number = 3;
    const postUnit: number = 4;
    const asked: readonly IAskedPair[] = [
      {
        a: tipUnit,
        b: postUnit,
        law: {
          type: "clear",
          isFirstInside: false,
          gap: 0.05,
          slack: 0.001,
          statement: -1,
          away: true,
          yields: null,
        },
      },
    ];
    const [sampled] = samplePlaced(
      placed,
      asked,
      ({ law }) => law.gap,
      { start: 0, end: 1 / 24 },
    );
    assert.ok(sampled !== undefined);
    assert.equal(sampled.missing, null);
    let minDist: number = Infinity;
    for (let i: number = 0; i < sampled.distances.length; ++i)
      if (sampled.distances[i]! < minDist) minDist = sampled.distances[i]!;
    assert.ok(
      minDist < 0.05 - 0.001,
      `expected between-frame articulated breach (< 0.049 m), got minDist=${minDist}, distances=[${Array.from(sampled.distances).join(",")}], seconds=[${sampled.seconds.join(",")}]`,
    );

    // Now place obstacle far away (x = 8 m) over 2 seconds: conservative advancement must use far fewer narrowphase calls than 48 film frames.
    const farPlayed = playStated({
      end: 2,
      bodies: [
        {
          id: "arm",
          rig: armRig,
          values: { "shoulder.yaw": [0, 30] },
        },
        {
          id: "post",
          rig: postRig,
          place: [8, 0.25, 0],
        },
      ],
      statements: [],
    });
    const farPlaced = placeUnits(farPlayed.motion, unitsOf(farPlayed.motion), {
      start: 0,
      end: 2,
    });
    let placements: number = 0;
    let snapshots: number = 0;
    let preparedReads: number = 0;
    let selectedPairs: number = 0;
    const prepare = AutoMoviePhysicsClearance.prepare;
    const prepared = vi.spyOn(AutoMoviePhysicsClearance, "prepare").mockImplementation((props) => {
      const read = prepare(props);
      return (places, near, selection) => {
        ++preparedReads;
        selectedPairs += selection?.length ?? props.pairs.length;
        return read(places, near, selection);
      };
    });
    const direct = vi.spyOn(AutoMoviePhysicsClearanceReading, "read");
    try {
      const [farSampled] = samplePlaced(
        {
          ...farPlaced,
          bodies: {
            ...farPlaced.bodies,
            get trees() {
              ++snapshots;
              return farPlaced.bodies.trees;
            },
          },
          place: (second, out) => {
            ++placements;
            farPlaced.place(second, out);
          },
        },
        asked,
        ({ law }) => law.gap,
        { start: 0, end: 2 },
      );
      assert.ok(farSampled !== undefined);
      assert.equal(farSampled.missing, null);
      assert.ok(placements > 0 && placements <= 8);
      assert.equal(placements, farSampled.seconds.length);
      assert.equal(snapshots, 1);
      assert.equal(prepared.mock.calls.length, 1);
      assert.equal(direct.mock.calls.length, 0);
      const reads: number = preparedReads + direct.mock.calls.length;
      assert.equal(reads, placements);
      assert.equal(selectedPairs, reads);
      assert.ok(
        reads <= 8,
        `expected conservative advancement over 2s clear articulated sweep to take <= 8 reads (not 48+ frames), got ${reads}`,
      );
    } finally {
      direct.mockRestore();
      prepared.mockRestore();
    }
  });

  test("pairLaw does not fabricate solid constraint from touch when clearance is null and no rig rule exists", (): void => {
    const rigA: IAutoMovieRig = makeSimpleBoxRig("a", 0.1);
    const rigB: IAutoMovieRig = makeSimpleBoxRig("b", 0.1);
    const played = playStated({
      end: 1,
      clearance: null,
      bodies: [
        { id: "a", rig: rigA, place: [0, 0, 0] },
        { id: "b", rig: rigB, place: [0.5, 0, 0] },
      ],
      statements: [],
    });
    const units: readonly ISolidUnit[] = unitsOf(played.motion);
    const crossLaw = pairLaw(
      {
        staging: played.staging,
        second: 0.5,
        rigs: [[], []],
        meetings: [],
        touches: [
          {
            by: "relation",
            a: [{ body: 0, link: 0 }],
            b: [{ body: 1, link: 0 }],
            depth: 0.01,
            interval: { start: 0, end: 1 },
            core: { start: 0, end: 1 },
          },
        ],
      },
      units[0]!,
      units[1]!,
    );
    assert.equal(crossLaw, "clearance");
  });

  test("Astra BLOCKING #5: child pivot at x = 2^53 with local centre +1X, r = 0.01, +Z spin 1 rad/s never cancels lever in binary64", (): void => {
    const pivotRig: IAutoMovieRig = {
      type: "rig",
      id: "far-pivot",
      materials: [{ id: "steel" }],
      sites: [],
      links: [
        {
          id: "base",
          mass: null,
          solids: [
            {
              id: "base-ball",
              material: "steel",
              kind: "sphere",
              radius: 0.01,
              transform: {
                position: { x: 0, y: 0, z: 0 },
                rotation: { x: 0, y: 0, z: 0, w: 1 },
              },
            },
          ],
        },
        {
          id: "child",
          mass: null,
          solids: [
            {
              id: "tip-ball",
              material: "steel",
              kind: "sphere",
              radius: 0.01,
              transform: {
                position: { x: 1, y: 0, z: 0 },
                rotation: { x: 0, y: 0, z: 0, w: 1 },
              },
            },
          ],
        },
      ],
      joints: [
        {
          id: "spin",
          parent: "base",
          child: "child",
          frame: {
            position: { x: 0, y: 0, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          },
          motion: {
            type: "axes",
            axes: [
              {
                id: "roll",
                motion: "turn",
                direction: { x: 0, y: 0, z: 1 },
                rest: 0,
                range: { least: -360, most: 360 },
              },
            ],
          },
        },
      ],
    };
    const hugeX: number = 9007199254740992; // 2^53
    const degPerSec: number = 180 / Math.PI; // 1 rad/s
    const played = playStated({
      end: 1,
      bodies: [
        {
          id: "far",
          rig: pivotRig,
          place: [hugeX, 0, 0],
          values: { "spin.roll": [0, degPerSec] },
        },
      ],
      statements: [],
    });
    const placed = placeUnits(played.motion, unitsOf(played.motion), {
      start: 0,
      end: 1,
    });
    // Unit 1 is child link: true centre Y speed is 1.0 m/s, surface speed is 1.01 m/s.
    const childBound: number = placed.maxSpeed!(1, 0, 1);
    assert.ok(
      childBound >= 1.01 && childBound < Infinity,
      `expected conservative finite bound >= 1.01 m/s at x = 2^53 (not ~0.01), got ${childBound}`,
    );

    // When the root at x = 2^53 itself also spins, local lever accumulation keeps a sound
    // conservative finite bound >= true surface speed (2.02 m/s).
    const ancestorSpinPlayed = playStated({
      end: 1,
      bodies: [
        {
          id: "far",
          rig: pivotRig,
          place: [hugeX, 0, 0],
          attitude: [0, 0, [0, 0.5], 1],
          values: { "spin.roll": [0, degPerSec] },
        },
      ],
      statements: [],
    });
    const ancestorPlaced = placeUnits(
      ancestorSpinPlayed.motion,
      unitsOf(ancestorSpinPlayed.motion),
      { start: 0, end: 1 },
    );
    const ancestorBound: number = ancestorPlaced.maxSpeed!(1, 0, 1);
    assert.ok(
      ancestorBound >= 2.02 && ancestorBound < Infinity,
      `expected conservative bound >= 2.02 m/s, got ${ancestorBound}`,
    );

    // Astra closure #3: Spinning root at 0 with fixed ancestor translations (+2^53, +1, -2^53)
    // puts both endpoints near 0 while world composition loses the middle +1 m in binary64.
    // Local lever accumulation must never under-report ~0.01 m/s; it must stay >= 1.01 m/s.
    const cancelChainRig: IAutoMovieRig = {
      type: "rig",
      id: "cancel-chain",
      materials: [{ id: "m", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }],
      links: [
        { id: "l0", mass: null, solids: [] },
        { id: "l1", mass: null, solids: [] },
        { id: "l2", mass: null, solids: [] },
        {
          id: "l3",
          mass: null,
          solids: [
            {
              id: "ball",
              kind: "sphere",
              material: "m",
              radius: 0.01,
              transform: {
                position: { x: 0, y: 0, z: 0 },
                rotation: { x: 0, y: 0, z: 0, w: 1 },
              },
            },
          ],
        },
      ],
      joints: [
        {
          id: "j1",
          parent: "l0",
          child: "l1",
          frame: { position: { x: hugeX, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          motion: { type: "axes", axes: [] },
        },
        {
          id: "j2",
          parent: "l1",
          child: "l2",
          frame: { position: { x: 1, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          motion: { type: "axes", axes: [] },
        },
        {
          id: "j3",
          parent: "l2",
          child: "l3",
          frame: { position: { x: -hugeX, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          motion: { type: "axes", axes: [] },
        },
      ],
    };
    const cancelPlayed = playStated({
      end: 1,
      bodies: [
        {
          id: "chain",
          rig: cancelChainRig,
          place: [0, 0, 0],
          attitude: [0, 0, [0, 0.5], 1],
        },
      ],
      statements: [],
    });
    const cancelPlaced = placeUnits(
      cancelPlayed.motion,
      unitsOf(cancelPlayed.motion),
      { start: 0, end: 1 },
    );
    const cancelBound: number = cancelPlaced.maxSpeed!(0, 0, 1);
    assert.ok(
      cancelBound >= 1.01,
      `+2^53, +1, -2^53 chain must not lose middle +1 m lever (expected >= 1.01, got ${cancelBound})`,
    );
  });

  test("shares articulated speed certificates across pairs within one samplePlaced step without an ad-hoc FIFO cache", (): void => {
    const armRig: IAutoMovieRig = makeArticulatedArmRig("arm");
    const postRig: IAutoMovieRig = {
      type: "rig",
      id: "post",
      materials: [{ id: "steel", friction: 0.4 }],
      sites: [],
      links: [
        {
          id: "post",
          mass: null,
          solids: [
            {
              kind: "box",
              id: "pillar",
              material: "steel",
              halfExtents: { x: 0.05, y: 0.05, z: 0.05 },
              transform: {
                position: { x: 0, y: 0, z: 0 },
                rotation: { x: 0, y: 0, z: 0, w: 1 },
              },
            },
          ],
        },
      ],
    };
    const played = playStated({
      end: 1,
      bodies: [
        {
          id: "arm",
          rig: armRig,
          place: [[0, 0.2, 0.1], 0, [0, -0.1]],
          values: {
            "shoulder.yaw": [0, 60],
            "elbow.pitch": [10, 45],
            "wrist.pitch": [0, -90],
          },
        },
        { id: "p0", rig: postRig, fixed: true, place: [4, 0, 0] },
        { id: "p1", rig: postRig, fixed: true, place: [5, 0, 0] },
        { id: "p2", rig: postRig, fixed: true, place: [6, 0, 0] },
        { id: "p3", rig: postRig, fixed: true, place: [7, 0, 0] },
      ],
      statements: [],
    });
    const units: readonly ISolidUnit[] = unitsOf(played.motion);
    const placed = placeUnits(played.motion, units, { start: 0, end: 1 });
    assert.ok(placed.prepareSpeedSpan !== undefined);

    // 1. Alternating across 12 distinct intervals has no fixed-slot FIFO dependency and stays bit-for-bit deterministic.
    const intervals: readonly (readonly [number, number])[] = Array.from(
      { length: 12 },
      (_, idx) => [idx / 24, (idx + 12) / 24] as const,
    );
    const firstPass: number[][] = intervals.map(([a, b]) =>
      units.map((_, u) => placed.maxSpeed!(u, a, b)),
    );
    const secondPass: number[][] = intervals.map(([a, b]) =>
      units.map((_, u) => placed.maxSpeed!(u, a, b)),
    );
    assert.deepEqual(secondPass, firstPass);

    // 2. Inside `samplePlaced`, 16 pairs sharing the 4 arm links against 4 distant posts
    //    query each unit's speed at most once per active `(t, to)` step via `prepareSpeedSpan`.
    const pairs: IAskedPair[] = [];
    for (let u: number = 0; u < 4; ++u) {
      for (let p: number = 4; p < 8; ++p) {
        pairs.push({
          a: u,
          b: p,
          law: {
            type: "solid",
            gap: 0.1,
            slack: 0.01,
            isFirstInside: false,
            statement: -1,
            away: false,
            yields: null,
          },
        });
      }
    }
    let spanPreparations: number = 0;
    const perUnitCalls: number[] = new Array(units.length).fill(0);
    const wrappedPlaced = {
      ...placed,
      prepareSpeedSpan: (
        from: number,
        to: number,
        placesAtFrom?: Float64Array,
      ) => {
        ++spanPreparations;
        const inner = placed.prepareSpeedSpan!(from, to, placesAtFrom);
        return (unit: number): number => {
          perUnitCalls[unit] = perUnitCalls[unit]! + 1;
          return inner(unit);
        };
      },
    };
    const sampled = samplePlaced(
      wrappedPlaced,
      pairs,
      (pair) => pair.law.gap,
      { start: 0, end: 1 },
    );
    assert.equal(sampled.length, 16);
    assert.ok(spanPreparations >= 1, `expected at least 1 span preparation, got ${spanPreparations}`);
    // Each of the 4 arm links appears in 4 pairs, yet is queried at most once per `(t, to)` span preparation.
    for (let u: number = 0; u < 4; ++u) {
      assert.ok(
        perUnitCalls[u]! <= spanPreparations,
        `unit ${u} must be queried at most once per active step (got ${perUnitCalls[u]} calls across ${spanPreparations} steps)`,
      );
    }
  });
});
