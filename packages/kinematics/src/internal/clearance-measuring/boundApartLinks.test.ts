import type {
  IAutoMovieRig,
  IAutoMovieRigJoint,
  IAutoMovieRigLink,
  IAutoMovieStagedCurve,
  IAutoMovieStaging,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test, vi } from "vitest";

import { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";

import { boundLinks } from "../staging-reporting/boundLinks";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { timeStaging } from "../test/trial/timeStaging";
import { boundApartLinks } from "./boundApartLinks";
import { measureClearances } from "./measureClearances";
import { openContext } from "./openContext";
import { prepareSolids } from "./prepareSolids";

test("boundApartLinks matches boundLinks distance bit-for-bit on moving bodies", (): void => {
  const rigA: IAutoMovieRig = createBlockRig({ id: "a", half: { x: 0.2, y: 0.2, z: 0.2 }, mass: 1, sites: [] });
  const rigB: IAutoMovieRig = createBlockRig({ id: "b", half: { x: 0.2, y: 0.2, z: 0.2 }, mass: 1, sites: [] });
  const staging: IAutoMovieStaging = {
    ...TRIAL_SETTING,
    id: "apart-parity",
    end: atMoment("end"),
    clearance: { margin: 0.05 },
    bodies: [
      placeBody("a", rigA, { place: TRIAL_ORIGIN }),
      placeBody("b", rigB, { place: { ...TRIAL_ORIGIN, position: { x: 1.5, y: 0.3, z: -0.2 } } }),
    ],
    statements: [momentAt("begin", 0), momentAt("end", 2)],
  };
  const timed = timeStaging(staging);
  const { motion } = openContext({
    staging: timed.staging,
    schedule: timed.schedule,
    pieces: timed.staging.bodies.map((_, body) => ({
      body,
      interval: { start: 0, end: 2 },
      holder: -1,
      place: {
        kind: "place",
        width: 3,
        times: Float64Array.of(0, 2),
        coefficients: Float64Array.of(body === 0 ? 0 : 1.5, 0.1, 0, 0, body === 0 ? 0 : 0.3, 0, 0, 0, body === 0 ? 0 : -0.2, 0, 0, 0),
      },
      attitude: {
        kind: "attitude",
        width: 4,
        times: Float64Array.of(0, 2),
        coefficients: Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0),
      },
      coordinates: [],
      still: new Float64Array(0),
    })),
  });
  const ref = boundLinks(motion, [0, 1], { start: 0, end: 2 });
  const fast = boundApartLinks(motion, [0, 1], { start: 0, end: 2 });
  assert.equal(fast(0, 0, 1, 0), ref(0, 0, 1, 0));
});

test("boundApartLinks with queried link sets scales only with ancestor closure across N vs 2N branches and matches full bounds", (): void => {
  const buildScenario = (branchCount: number, activeTurn: number, discontinuous: boolean) => {
    const links: IAutoMovieRigLink[] = [
      {
        id: "root",
        mass: null,
        solids: [{ kind: "box", id: "root-b", material: "m", halfExtents: { x: 0.1, y: 0.1, z: 0.1 }, transform: TRIAL_ORIGIN }],
      },
      {
        id: "leg-upper",
        mass: null,
        solids: [{ kind: "box", id: "lu", material: "m", halfExtents: { x: 0.08, y: 0.2, z: 0.08 }, transform: TRIAL_ORIGIN }],
      },
      {
        id: "leg-foot",
        mass: null,
        solids: [{ kind: "box", id: "lf", material: "m", halfExtents: { x: 0.1, y: 0.05, z: 0.12 }, transform: TRIAL_ORIGIN }],
      },
    ];
    const joints: IAutoMovieRigJoint[] = [
      {
        id: "hip",
        parent: "root",
        child: "leg-upper",
        frame: { position: { x: 0, y: 0.5, z: 0 }, rotation: TRIAL_ORIGIN.rotation },
        motion: { type: "axes", axes: [{ id: "swing", motion: "turn", direction: { x: 1, y: 0, z: 0 }, rest: 0, range: { least: -90, most: 90 } }] },
      },
      {
        id: "knee",
        parent: "leg-upper",
        child: "leg-foot",
        frame: { position: { x: 0, y: -0.4, z: 0 }, rotation: TRIAL_ORIGIN.rotation },
        motion: { type: "axes", axes: [{ id: "bend", motion: "turn", direction: { x: 1, y: 0, z: 0 }, rest: 0, range: { least: -90, most: 90 } }] },
      },
    ];
    for (let b: number = 0; b < branchCount; ++b) {
      links.push({
        id: `branch-${b}`,
        mass: null,
        solids: [{ kind: "box", id: `bb-${b}`, material: "m", halfExtents: { x: 0.05, y: 0.15, z: 0.05 }, transform: TRIAL_ORIGIN }],
      });
      joints.push({
        id: `branch-j-${b}`,
        parent: "root",
        child: `branch-${b}`,
        frame: { position: { x: 0.3 + b * 0.1, y: 0.8, z: 0 }, rotation: TRIAL_ORIGIN.rotation },
        motion: { type: "axes", axes: [{ id: "turn", motion: "turn", direction: { x: 0, y: 0, z: 1 }, rest: 0, range: { least: -180, most: 180 } }] },
      });
    }
    const walkerRig: IAutoMovieRig = { type: "rig", id: `walker-${branchCount}`, materials: [{ id: "m" }], sites: [], links, joints };
    const postRig: IAutoMovieRig = createBlockRig({ id: "post", half: { x: 0.2, y: 0.2, z: 0.2 }, mass: 1, sites: [] });
    const staging: IAutoMovieStaging = {
      ...TRIAL_SETTING,
      id: `apart-closure-${branchCount}`,
      end: atMoment("end"),
      clearance: { margin: 0.05 },
      bodies: [
        placeBody("walker", walkerRig, { place: TRIAL_ORIGIN }),
        placeBody("post", postRig, { place: { ...TRIAL_ORIGIN, position: { x: 2.0, y: 0.2, z: 0 } } }),
      ],
      statements: [momentAt("begin", 0), momentAt("end", 2)],
    };
    const timed = timeStaging(staging);
    const hipCurve: IAutoMovieStagedCurve = discontinuous
      ? {
          kind: "scalar",
          width: 1,
          times: Float64Array.of(0, 1, 2),
          coefficients: Float64Array.of(0, activeTurn, 0, 0, activeTurn + 15, activeTurn, 0, 0),
        }
      : {
          kind: "scalar",
          width: 1,
          times: Float64Array.of(0, 1, 2),
          coefficients: Float64Array.of(0, activeTurn, 0, 0, activeTurn, activeTurn, 0, 0),
        };
    const kneeCurve: IAutoMovieStagedCurve = {
      kind: "scalar",
      width: 1,
      times: Float64Array.of(0, 2),
      coefficients: Float64Array.of(0, 10, 0, 0),
    };
    const walkerCoords: (IAutoMovieStagedCurve | null)[] = [hipCurve, kneeCurve];
    for (let b: number = 0; b < branchCount; ++b) {
      // Every unrelated branch has its own distinct interior knot time to verify cutChain ignores them.
      const k: number = 0.1 + (b + 1) * (1.8 / (branchCount + 2));
      walkerCoords.push({
        kind: "scalar",
        width: 1,
        times: Float64Array.of(0, k, 2),
        coefficients: Float64Array.of(0, 20, 0, 0, 20 * k, -15, 0, 0),
      });
    }
    const { motion } = openContext({
      staging: timed.staging,
      schedule: timed.schedule,
      pieces: [
        {
          body: 0,
          interval: { start: 0, end: 2 },
          holder: -1,
          place: { kind: "place", width: 3, times: Float64Array.of(0, 2), coefficients: Float64Array.of(0, 0.2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0) },
          attitude: { kind: "attitude", width: 4, times: Float64Array.of(0, 2), coefficients: Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0) },
          coordinates: walkerCoords,
          still: new Float64Array(walkerCoords.length),
        },
        {
          body: 1,
          interval: { start: 0, end: 2 },
          holder: -1,
          place: { kind: "place", width: 3, times: Float64Array.of(0, 2), coefficients: Float64Array.of(2, 0, 0, 0, 0.2, 0, 0, 0, 0, 0, 0, 0) },
          attitude: { kind: "attitude", width: 4, times: Float64Array.of(0, 2), coefficients: Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0) },
          coordinates: [],
          still: new Float64Array(0),
        },
      ],
    });
    return motion;
  };

  const runMeasured = (branchCount: number, activeTurn: number, discontinuous: boolean) => {
    const motion = buildScenario(branchCount, activeTurn, discontinuous);
    const fullRef = boundLinks(motion, [0, 1], { start: 0, end: 2 })(0, 2, 1, 0);
    let sweepCalls: number = 0;
    let activeLinksSwept: number = 0;
    const orig = AutoMovieKinematicsTreeSweep.sweep;
    const spy = vi.spyOn(AutoMovieKinematicsTreeSweep, "sweep").mockImplementation((props) => {
      ++sweepCalls;
      const out = orig(props);
      if (out.success) {
        const { frames } = out.value;
        for (let l: number = 0; l < props.rig.links.length; ++l)
          if (!Number.isNaN(frames[7 * l]!)) ++activeLinksSwept;
      }
      return out;
    });
    try {
      const asked = new Map<number, ReadonlySet<number>>([
        [0, new Set([2])],
        [1, new Set([0])],
      ]);
      const dist = boundApartLinks(motion, asked, { start: 0, end: 2 });
      const fastVal = dist(0, 2, 1, 0);
      // Unqueried link must return 0 (never proves clearance).
      assert.equal(dist(0, 3, 1, 0), 0);
      return { fastVal, fullRef, sweepCalls, activeLinksSwept };
    } finally {
      spy.mockRestore();
    }
  };

  for (const discontinuous of [false, true]) {
    const n0 = runMeasured(0, 15, discontinuous);
    const n4 = runMeasured(4, 15, discontinuous);
    const n8 = runMeasured(8, 15, discontinuous);
    // Exact bit-for-bit equality against the 0-unrelated-branch rig and across N = 4 vs 2N = 8.
    assert.equal(n4.fastVal, n0.fullRef);
    assert.equal(n8.fastVal, n0.fullRef);
    assert.equal(n4.fastVal, n8.fastVal);
    // Conservative sound lower bound against full-rig boundLinks (which adds extra cuts from unrelated branches).
    assert.ok(n4.fastVal <= n4.fullRef + 1e-12 && n4.fullRef - n4.fastVal <= 1e-4);
    assert.ok(n8.fastVal <= n8.fullRef + 1e-12 && n8.fullRef - n8.fastVal <= 1e-4);
    // Work stays strictly constant between N = 0, N = 4 and 2N = 8 independent branches!
    assert.equal(n4.sweepCalls, n0.sweepCalls);
    assert.equal(n8.sweepCalls, n4.sweepCalls);
    assert.equal(n4.activeLinksSwept, n0.activeLinksSwept);
    assert.equal(n8.activeLinksSwept, n4.activeLinksSwept);
    // Editing an ancestor (`hip`) updates the bound; reverting restores exact parity.
    const edited = runMeasured(8, 35, discontinuous);
    const editedRef = runMeasured(0, 35, discontinuous);
    assert.equal(edited.fastVal, editedRef.fullRef);
    assert.notEqual(edited.fastVal, n8.fastVal);
  }
});

test("boundApartLinks cancels common rigid root translation for same-body link pairs", (): void => {
  const rig: IAutoMovieRig = {
    type: "rig",
    id: "walker-self",
    materials: [{ id: "m" }],
    sites: [],
    links: [
      {
        id: "trunk",
        mass: null,
        solids: [{ kind: "box", id: "tb", material: "m", halfExtents: { x: 0.1, y: 0.1, z: 0.1 }, transform: TRIAL_ORIGIN }],
      },
      {
        id: "arm",
        mass: null,
        solids: [{ kind: "box", id: "ab", material: "m", halfExtents: { x: 0.1, y: 0.1, z: 0.1 }, transform: TRIAL_ORIGIN }],
      },
    ],
    joints: [
      {
        id: "shoulder",
        parent: "trunk",
        child: "arm",
        frame: { position: { x: 0.8, y: 0, z: 0 }, rotation: TRIAL_ORIGIN.rotation },
        motion: { type: "axes", axes: [{ id: "swing", motion: "turn", direction: { x: 0, y: 0, z: 1 }, rest: 0, range: { least: -90, most: 90 } }] },
      },
    ],
  };
  const staging: IAutoMovieStaging = {
    ...TRIAL_SETTING,
    id: "self-travel",
    end: atMoment("end"),
    bodies: [placeBody("walker", rig, { place: TRIAL_ORIGIN })],
    statements: [momentAt("begin", 0), momentAt("end", 2)],
  };
  const timed = timeStaging(staging);
  const { motion } = openContext({
    staging: timed.staging,
    schedule: timed.schedule,
    pieces: [
      {
        body: 0,
        interval: { start: 0, end: 2 },
        holder: -1,
        // Translate 5 m along +X so world AABBs of trunk and arm overlap completely (worldGap === 0)
        place: {
          kind: "place",
          width: 3,
          times: Float64Array.of(0, 2),
          coefficients: Float64Array.of(0, 2.5, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0),
        },
        attitude: {
          kind: "attitude",
          width: 4,
          times: Float64Array.of(0, 2),
          coefficients: Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0),
        },
        coordinates: [null],
        still: Float64Array.of(0),
      },
    ],
  });
  // World-only boundLinks collapses to 0 due to 5 m travel; boundApartLinks recovers exact 0.6 m gap!
  const worldOnly = boundLinks(motion, [0], { start: 0, end: 2 })(0, 0, 0, 1);
  assert.equal(worldOnly, 0);
  const fast = boundApartLinks(motion, new Map([[0, new Set([0, 1])]]), { start: 0, end: 2 });
  const gap = fast(0, 0, 0, 1);
  assert.ok(gap > 0.59 && gap <= 0.6001, `expected ~0.6 m local separation, got ${gap}`);
});

test("measureClearances solidCache preserves every terrain solid on a link across repeated intervals (finding 5)", (): void => {
  // Link 0 carries TWO terrain solids: terrainA near x in [0, 2] at y = 0, and terrainB far at x in [50, 52].
  // A moving sphere crosses terrainA during the second interval [1, 2]; if solidCache only kept
  // the last terrain (terrainB), interval [1, 2] would falsely prune the pair before Physics!
  const worldRig: IAutoMovieRig = {
    type: "rig",
    id: "two-terrains",
    materials: [{ id: "m" }],
    sites: [],
    links: [
      {
        id: "ground",
        mass: null,
        solids: [
          {
            kind: "terrain",
            id: "near-ground",
            material: "m",
            ground: {
              kind: "ground",
              spaceId: "yard",
              surfaceId: "near",
              key: "near",
              rule: { kind: "constant", value: 0 },
              holes: [],
              boundary: [{ x: 0, z: -2 }, { x: 4, z: -2 }, { x: 4, z: 2 }, { x: 0, z: 2 }],
            },
          },
          {
            kind: "terrain",
            id: "far-ground",
            material: "m",
            ground: {
              kind: "ground",
              spaceId: "yard",
              surfaceId: "far",
              key: "far",
              rule: { kind: "constant", value: 0 },
              holes: [],
              boundary: [{ x: 50, z: -2 }, { x: 54, z: -2 }, { x: 54, z: 2 }, { x: 50, z: 2 }],
            },
          },
        ],
      },
    ],
  };
  const ballRig: IAutoMovieRig = {
    type: "rig",
    id: "ball",
    materials: [{ id: "m" }],
    sites: [],
    links: [
      {
        id: "root",
        mass: { mass: 1, centre: { x: 0, y: 0, z: 0 }, moments: { x: 0.1, y: 0.1, z: 0.1 }, products: { x: 0, y: 0, z: 0 } },
        solids: [{ kind: "sphere", id: "s", material: "m", radius: 0.2, transform: TRIAL_ORIGIN }],
      },
    ],
  };
  const staging: IAutoMovieStaging = {
    ...TRIAL_SETTING,
    id: "multi-terrain-cache",
    end: atMoment("end"),
    clearance: { margin: 0.05 },
    bodies: [
      placeBody("world", worldRig, { place: TRIAL_ORIGIN }, true),
      placeBody("ball", ballRig, { place: { ...TRIAL_ORIGIN, position: { x: 2, y: 2, z: 0 } } }),
    ],
    statements: [momentAt("begin", 0), momentAt("mid", 1), momentAt("end", 2)],
  };
  const timed = timeStaging(staging);
  const pieces = [
    {
      body: 0,
      interval: { start: 0, end: 2 },
      holder: -1,
      place: { kind: "place" as const, width: 3 as const, times: Float64Array.of(0, 2), coefficients: new Float64Array(12) },
      attitude: { kind: "attitude" as const, width: 4 as const, times: Float64Array.of(0, 2), coefficients: Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0) },
      coordinates: [],
      still: new Float64Array(0),
    },
    {
      body: 1,
      interval: { start: 0, end: 2 },
      holder: -1,
      // Stays high at y = 2 on [0, 1], then drops through y = 0 (penetrates near-ground) on [1, 2]!
      place: {
        kind: "place" as const,
        width: 3 as const,
        times: Float64Array.of(0, 1, 2),
        coefficients: Float64Array.of(
          2, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0,
          2, 0, 0, 0, 2, -2.5, 0, 0, 0, 0, 0, 0,
        ),
      },
      attitude: { kind: "attitude" as const, width: 4 as const, times: Float64Array.of(0, 2), coefficients: Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0) },
      coordinates: [],
      still: new Float64Array(0),
    },
  ];
  const prepared = prepareSolids(timed.staging.bodies.map(({ rig }) => rig)).value;
  // Run across TWO intervals [0, 1] and [1, 2] in one measureClearances call (reusing solidCache on [1, 2])
  // and compare against a fresh call covering only [1, 2].
  const reused = measureClearances({
    staging: timed.staging,
    schedule: timed.schedule,
    pieces,
    prepared,
    moving: [
      { body: 1, interval: { start: 0, end: 1 } },
      { body: 1, interval: { start: 1, end: 2 } },
    ],
    later: [],
    last: null,
  });
  const fresh = measureClearances({
    staging: timed.staging,
    schedule: timed.schedule,
    pieces,
    prepared,
    moving: [{ body: 1, interval: { start: 1, end: 2 } }],
    later: [],
    last: null,
  });
  assert.ok(reused.success && fresh.success);
  const reusedSecond = reused.value.filter(({ clearance }) => clearance.interval.end > 1);
  const freshSecond = fresh.value;
  // Both MUST detect the penetration on near-ground (answer === "below" / least < 0) and match identically!
  assert.ok(
    freshSecond.some(({ clearance }) => clearance.answer === "below" || (clearance.least !== null && clearance.least < 0)),
    `fresh must catch near-ground breach, got ${JSON.stringify(freshSecond)}`,
  );
  assert.ok(
    reusedSecond.some(({ clearance }) => clearance.answer === "below" || (clearance.least !== null && clearance.least < 0)),
    `reused solidCache must NOT drop near-ground, got ${JSON.stringify(reusedSecond)}`,
  );
  assert.deepEqual(
    reusedSecond.map(({ clearance }) => [clearance.answer, clearance.least]),
    freshSecond.map(({ clearance }) => [clearance.answer, clearance.least]),
  );
});
