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
import { reportPairs } from "../staging-reporting/reportPairs";
import { createContext } from "../motion-measuring/createContext";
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

test("boundApartLinks uses a scaled downward gap bound that never overflows to Infinity (finding 3)", (): void => {
  // Two links separated by 1e200 on both X and Y: unscaled gx*gx + gy*gy overflows to Infinity
  // and would falsely certify arbitrary separation; scaled downward bound stays finite <= sqrt(2) * 1e200.
  const ball: IAutoMovieRig = {
    type: "rig",
    id: "huge-ball",
    materials: [{ id: "m" }],
    sites: [],
    links: [
      {
        id: "root",
        mass: { mass: 1, centre: { x: 0, y: 0, z: 0 }, moments: { x: 0.1, y: 0.1, z: 0.1 }, products: { x: 0, y: 0, z: 0 } },
        solids: [{ kind: "sphere", id: "s", material: "m", radius: 1, transform: TRIAL_ORIGIN }],
      },
    ],
  };
  const far = 1e200;
  const timed = timeStaging({
    ...TRIAL_SETTING,
    id: "overflow-gap",
    end: atMoment("end"),
    bodies: [
      placeBody("a", ball, { place: TRIAL_ORIGIN }, true),
      placeBody("b", ball, { place: { ...TRIAL_ORIGIN, position: { x: far, y: far, z: 0 } } }, true),
    ],
    statements: [momentAt("begin", 0), momentAt("end", 1)],
  });
  const pieces = [
    {
      body: 0,
      interval: { start: 0, end: 1 },
      holder: -1,
      place: { kind: "place" as const, width: 3 as const, times: Float64Array.of(0, 1), coefficients: new Float64Array(12) },
      attitude: { kind: "attitude" as const, width: 4 as const, times: Float64Array.of(0, 1), coefficients: Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0) },
      coordinates: [],
      still: new Float64Array(0),
    },
    {
      body: 1,
      interval: { start: 0, end: 1 },
      holder: -1,
      place: {
        kind: "place" as const,
        width: 3 as const,
        times: Float64Array.of(0, 1),
        coefficients: Float64Array.of(far, 0, 0, 0, far, 0, 0, 0, 0, 0, 0, 0),
      },
      attitude: { kind: "attitude" as const, width: 4 as const, times: Float64Array.of(0, 1), coefficients: Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0) },
      coordinates: [],
      still: new Float64Array(0),
    },
  ];
  const { motion } = openContext({ staging: timed.staging, schedule: timed.schedule, pieces });
  const gap = boundApartLinks(motion, [0, 1], { start: 0, end: 1 })(0, 0, 1, 0);
  assert.ok(Number.isFinite(gap), `expected finite scaled bound, got ${gap}`);
  assert.ok(gap >= far && gap <= Math.SQRT2 * far, `expected gap in [${far}, ${Math.SQRT2 * far}], got ${gap}`);

  // Exact clearance-invariance.md control: gaps (3, 4, 0) * 2^520 overflow unscaled squares
  // (2^1040 > MAX_VALUE) yet scaled downward norm yields a finite bound <= 5 * 2^520.
  const unit520: number = 2 ** 520;
  const timed34 = timeStaging({
    ...TRIAL_SETTING,
    id: "overflow-gap-34",
    end: atMoment("end"),
    bodies: [
      placeBody("a", ball, { place: TRIAL_ORIGIN }, true),
      placeBody("b", ball, { place: { ...TRIAL_ORIGIN, position: { x: 3 * unit520, y: 4 * unit520, z: 0 } } }, true),
    ],
    statements: [momentAt("begin", 0), momentAt("end", 1)],
  });
  const pieces34 = [
    pieces[0]!,
    {
      ...pieces[1]!,
      place: {
        kind: "place" as const,
        width: 3 as const,
        times: Float64Array.of(0, 1),
        coefficients: Float64Array.of(3 * unit520, 0, 0, 0, 4 * unit520, 0, 0, 0, 0, 0, 0, 0),
      },
    },
  ];
  const { motion: motion34 } = openContext({ staging: timed34.staging, schedule: timed34.schedule, pieces: pieces34 });
  const gap34 = boundApartLinks(motion34, [0, 1], { start: 0, end: 1 })(0, 0, 1, 0);
  assert.ok(Number.isFinite(gap34), `expected finite scaled bound for (3,4,0)*2^520, got ${gap34}`);
  assert.ok(gap34 >= 4 * unit520 && gap34 <= 5 * unit520, `expected gap in [4*2^520, 5*2^520], got ${gap34}`);
});

test("measureClearances solidCache preserves negative-X terrain beyond link origin across reuse, edit and undo (finding 5)", (): void => {
  // Link 0 carries TWO terrain solids on opposite sides of link origin X = 0:
  // near-ground at negative X in [-6, -2] and far-ground at positive X in [50, 54].
  // A moving sphere crosses near-ground at X = -4 during [1, 2]; if solidCache dropped near-ground,
  // enclosing ORIGIN (0) + far-ground [50, 54] gives box X in [0, 54], falsely pruning X = -4!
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
              boundary: [{ x: -6, z: -2 }, { x: -2, z: -2 }, { x: -2, z: 2 }, { x: -6, z: 2 }],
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
      placeBody("ball", ballRig, { place: { ...TRIAL_ORIGIN, position: { x: -4, y: 2, z: 0 } } }),
    ],
    statements: [momentAt("begin", 0), momentAt("mid", 1), momentAt("end", 2)],
  };
  const timed = timeStaging(staging);
  const makePieces = (dropRate: number) => [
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
      // Stays high at x = -4, y = 2 on [0, 1], then descends at dropRate on [1, 2].
      place: {
        kind: "place" as const,
        width: 3 as const,
        times: Float64Array.of(0, 1, 2),
        coefficients: Float64Array.of(
          -4, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0,
          -4, 0, 0, 0, 2, dropRate, 0, 0, 0, 0, 0, 0,
        ),
      },
      attitude: { kind: "attitude" as const, width: 4 as const, times: Float64Array.of(0, 2), coefficients: Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0) },
      coordinates: [],
      still: new Float64Array(0),
    },
  ];
  const prepared = prepareSolids(timed.staging.bodies.map(({ rig }) => rig)).value;
  const breachPieces = makePieces(-2.5);
  const clearPieces = makePieces(0);
  const movingTwo = [
    { body: 1, interval: { start: 0, end: 1 } },
    { body: 1, interval: { start: 1, end: 2 } },
  ];
  const runSingle = (pieces: ReturnType<typeof makePieces>) =>
    measureClearances({
      staging: timed.staging,
      schedule: timed.schedule,
      pieces,
      prepared,
      moving: [{ body: 1, interval: { start: 1, end: 2 } }],
      later: [],
      last: null,
    });
  const runTwo = (
    pieces: ReturnType<typeof makePieces>,
    last: Parameters<typeof measureClearances>[0]["last"],
  ) =>
    measureClearances({
      staging: timed.staging,
      schedule: timed.schedule,
      pieces,
      prepared,
      moving: movingTwo,
      later: [],
      last,
    });
  const summarize = (result: ReturnType<typeof measureClearances>) => {
    assert.ok(result.success);
    const second = result.value
      .filter(({ clearance }) => clearance.interval.end > 1)
      .map(({ clearance }) => ({
        answer: clearance.answer,
        least: clearance.least,
        worst: clearance.worst,
        start: clearance.interval.start,
        end: clearance.interval.end,
      }));
    return {
      second,
      warnings: (result.warnings ?? []).map(({ kind, path, reason }) => [kind, path, reason]),
    };
  };

  // 1. Initial breach at X = -4: single-interval fresh and two-interval solidCache-reused MUST witness `below` identically.
  const singleBreach = runSingle(breachPieces);
  const freshBreach = runTwo(breachPieces, null);
  const singleBreachSummary = summarize(singleBreach);
  const freshBreachSummary = summarize(freshBreach);
  assert.ok(
    singleBreachSummary.second.some(
      ({ answer, least, worst }) =>
        answer === "below" && least !== null && least < 0 && worst !== null && Number.isFinite(worst),
    ),
    `fresh must witness negative-X below breach with finite worst time, got ${JSON.stringify(singleBreachSummary)}`,
  );
  assert.deepEqual(freshBreachSummary, singleBreachSummary);

  // 2. Edit (lift clear on [1, 2]) carrying previous look: fresh and reused match identically (including joined [0, 2] clear interval).
  const freshClear = runTwo(clearPieces, null);
  const reusedClear = runTwo(clearPieces, {
    staging: timed.staging,
    schedule: timed.schedule,
    pieces: breachPieces,
    moving: movingTwo,
    later: [],
    measured: freshBreach.value,
  });
  const freshClearSummary = summarize(freshClear);
  const reusedClearSummary = summarize(reusedClear);
  assert.ok(
    !freshClearSummary.second.some(({ answer }) => answer === "below"),
    `edited clear motion must not report below, got ${JSON.stringify(freshClearSummary)}`,
  );
  assert.deepEqual(reusedClearSummary, freshClearSummary);

  // 3. Undo (restore breach on [1, 2]) carrying edited look: witness and ordered findings match fresh identically.
  const reusedUndo = runTwo(breachPieces, {
    staging: timed.staging,
    schedule: timed.schedule,
    pieces: clearPieces,
    moving: movingTwo,
    later: [],
    measured: reusedClear.value,
  });
  assert.deepEqual(summarize(reusedUndo), freshBreachSummary);
});

test("boundApartLinks and measureClearances never prune a body buried below terrain while certifying clearance above it", (): void => {
  // Level terrain patch [-4, 0] x [-2, 2] at y = 0 extends downward in Physics.
  // A stationary sphere of radius 1/8 at (-2, -1, 0) lies underground: boxGap must NOT claim
  // a ~7/8 m Y separation, and measureClearances must witness `below` even on a fresh search.
  // A control sphere at (-2, +1, 0) above the patch still certifies >= 0.87 m upward separation.
  const patchRig: IAutoMovieRig = {
    type: "rig",
    id: "level-patch",
    materials: [{ id: "m" }],
    sites: [],
    links: [
      {
        id: "ground",
        mass: null,
        solids: [
          {
            kind: "terrain",
            id: "patch",
            material: "m",
            ground: {
              kind: "ground",
              spaceId: "yard",
              surfaceId: "patch",
              key: "patch",
              rule: { kind: "constant", value: 0 },
              holes: [],
              boundary: [{ x: -4, z: -2 }, { x: 0, z: -2 }, { x: 0, z: 2 }, { x: -4, z: 2 }],
            },
          },
        ],
      },
    ],
  };
  const sphereRig: IAutoMovieRig = {
    type: "rig",
    id: "small-sphere",
    materials: [{ id: "m" }],
    sites: [],
    links: [
      {
        id: "root",
        mass: { mass: 1, centre: { x: 0, y: 0, z: 0 }, moments: { x: 0.1, y: 0.1, z: 0.1 }, products: { x: 0, y: 0, z: 0 } },
        solids: [{ kind: "sphere", id: "s", material: "m", radius: 0.125, transform: TRIAL_ORIGIN }],
      },
    ],
  };
  const check = (sphereY: number) => {
    const timed = timeStaging({
      ...TRIAL_SETTING,
      id: `below-terrain-${sphereY}`,
      end: atMoment("end"),
      clearance: { margin: 0.05 },
      bodies: [
        placeBody("world", patchRig, { place: TRIAL_ORIGIN }, true),
        placeBody("sphere", sphereRig, { place: { ...TRIAL_ORIGIN, position: { x: -2, y: sphereY, z: 0 } } }),
      ],
      statements: [momentAt("begin", 0), momentAt("end", 1)],
    });
    const pieces = [
      {
        body: 0,
        interval: { start: 0, end: 1 },
        holder: -1,
        place: { kind: "place" as const, width: 3 as const, times: Float64Array.of(0, 1), coefficients: new Float64Array(12) },
        attitude: { kind: "attitude" as const, width: 4 as const, times: Float64Array.of(0, 1), coefficients: Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0) },
        coordinates: [],
        still: new Float64Array(0),
      },
      {
        body: 1,
        interval: { start: 0, end: 1 },
        holder: -1,
        place: { kind: "place" as const, width: 3 as const, times: Float64Array.of(0, 1), coefficients: Float64Array.of(-2, 0, 0, 0, sphereY, 0, 0, 0, 0, 0, 0, 0) },
        attitude: { kind: "attitude" as const, width: 4 as const, times: Float64Array.of(0, 1), coefficients: Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0) },
        coordinates: [],
        still: new Float64Array(0),
      },
    ];
    const { motion } = openContext({ staging: timed.staging, schedule: timed.schedule, pieces });
    const apart = boundApartLinks(motion, [0, 1], { start: 0, end: 1 });
    const gapAB = apart(0, 0, 1, 0);
    const gapBA = apart(1, 0, 0, 0);
    const prepared = prepareSolids(timed.staging.bodies.map(({ rig }) => rig)).value;
    const measured = measureClearances({
      staging: timed.staging,
      schedule: timed.schedule,
      pieces,
      prepared,
      moving: [{ body: 1, interval: { start: 0, end: 1 } }],
      later: [],
      last: null,
    });
    assert.ok(measured.success);
    return { gapAB, gapBA, clearances: measured.value.map(({ clearance }) => clearance) };
  };

  // Underground at y = -1: downward Y gap suppressed in both pair orders, fresh search witnesses `below`.
  const buried = check(-1);
  assert.equal(buried.gapAB, 0);
  assert.equal(buried.gapBA, 0);
  assert.ok(
    buried.clearances.some(({ answer, least }) => answer === "below" && least !== null && least < 0),
    `buried sphere must witness below on fresh search, got ${JSON.stringify(buried.clearances)}`,
  );

  // Above terrain at y = +1: upward Y gap certified (~0.875 m) in both pair orders, no breach.
  const above = check(1);
  assert.ok(above.gapAB > 0.87 && above.gapAB <= 0.875, `expected upward gap ~0.875, got ${above.gapAB}`);
  assert.equal(above.gapBA, above.gapAB);
  assert.ok(!above.clearances.some(({ answer }) => answer === "below"));

  // Report pruning (`staging-reporting/boundLinks` -> `reportPairs`) must agree with `measureClearances`
  // on underground terrain penetration, above-terrain clearance, large-scale (3, 4, 0)*2^520, and reversed pair order.
  for (const sphereY of [-1, 1] as const) {
    const timed = timeStaging({
      ...TRIAL_SETTING,
      id: `report-terrain-${sphereY}`,
      end: atMoment("end"),
      clearance: { margin: 0.05 },
      bodies: [
        placeBody("world", patchRig, { place: TRIAL_ORIGIN }, true),
        placeBody("sphere", sphereRig, { place: { ...TRIAL_ORIGIN, position: { x: -2, y: sphereY, z: 0 } } }),
      ],
      statements: [momentAt("begin", 0), momentAt("end", 1)],
    });
    const pieces = [
      {
        body: 0,
        interval: { start: 0, end: 1 },
        holder: -1,
        place: { kind: "place" as const, width: 3 as const, times: Float64Array.of(0, 1), coefficients: new Float64Array(12) },
        attitude: { kind: "attitude" as const, width: 4 as const, times: Float64Array.of(0, 1), coefficients: Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0) },
        coordinates: [],
        still: new Float64Array(0),
      },
      {
        body: 1,
        interval: { start: 0, end: 1 },
        holder: -1,
        // Small horizontal slide inside [-4, 0] so the body is moving and eligible for reportPairs.
        place: { kind: "place" as const, width: 3 as const, times: Float64Array.of(0, 1), coefficients: Float64Array.of(-2, 0.1, 0, 0, sphereY, 0, 0, 0, 0, 0, 0, 0) },
        attitude: { kind: "attitude" as const, width: 4 as const, times: Float64Array.of(0, 1), coefficients: Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0) },
        coordinates: [],
        still: new Float64Array(0),
      },
    ];
    const { motion } = openContext({ staging: timed.staging, schedule: timed.schedule, pieces });
    const repBound = boundLinks(motion, [0, 1], { start: 0, end: 1 });
    const measBound = boundApartLinks(motion, [0, 1], { start: 0, end: 1 });
    assert.equal(repBound(0, 0, 1, 0), measBound(0, 0, 1, 0));
    assert.equal(repBound(1, 0, 0, 0), measBound(1, 0, 0, 0));
    assert.equal(repBound(0, -1, 1, -1), sphereY < 0 ? 0 : measBound(0, 0, 1, 0));
    const ctx = createContext({ staging: timed.staging, schedule: timed.schedule, motion }, null);
    const reported = reportPairs(ctx, false, []);
    const hasBreach = reported.some(({ answer: { outcome } }) => outcome.type === "nearest");
    assert.equal(hasBreach, sphereY < 0, `reportPairs must witness buried sphere breach and clear above-terrain sphere (y=${sphereY})`);
  }
});
