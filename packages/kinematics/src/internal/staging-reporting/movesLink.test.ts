import type {
  IAutoMovieRig,
  IAutoMovieStagedCurve,
  IAutoMovieStagedMotion,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { preparePairTable } from "../clearance-measuring/preparePairTable";
import { createContext } from "../motion-measuring/createContext";
import { playStated } from "../test/playStated";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { createReachRig } from "../test/trial/createReachRig";
import { collectPairFindings } from "./collectPairFindings";
import { movesLink } from "./movesLink";

const sphere = {
  kind: "sphere", id: "ball", material: "steel", radius: 0.1, transform: TRIAL_ORIGIN,
} as const;
const arm = createReachRig("arm", ["x", "y"], 1, 0);
const wall: IAutoMovieRig = {
  type: "rig", id: "wall", materials: [{ id: "steel" }],
  links: [{ id: "stop", mass: null, solids: [sphere] }],
};
const fixture = () => playStated({
  end: 1, statements: [], clearance: { margin: 0.01, tolerance: 0.001 },
  bodies: [
    {
      id: "arm", fixed: true, place: [-1, 0, 0],
      rig: { ...arm, links: arm.links.map((link, i) => i === 1 ? { ...link, solids: [sphere] } : link) },
    },
    { id: "wall", fixed: true, rig: wall },
  ],
});

function detach(motion: IAutoMovieStagedMotion, curve: IAutoMovieStagedCurve): IAutoMovieStagedMotion {
  const first = motion.bodies[0]!;
  const { place, attitude, interval } = first.placements[0]!;
  const part = { link: 1, interval, place, attitude, [curve.kind]: motion.curves.length };
  return {
    ...motion, curves: [...motion.curves, curve],
    bodies: [{ ...first, parted: [part] }, motion.bodies[1]!],
  };
}

test("a detached link alone can cross a fixed wall between two clear ends", () => {
  const { staging, schedule, motion } = fixture();
  for (const speed of [0, 2]) {
    const moved = detach(motion, {
      kind: "place", width: 3, times: Float64Array.of(0, 1),
      coefficients: Float64Array.of(-1, speed, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0),
    });
    const context = createContext({ staging, schedule, motion: moved }, null);
    const table = preparePairTable(context, [[], []]);
    assert.deepEqual(table.moves, [speed !== 0, false]);
    const during = table.during(moved.interval);
    const pairs = table.pairsOf(during, table.moves);
    assert.deepEqual(pairs.map(({ pair }) => [pair.a, pair.b]), speed === 0 ? [] : [[1, 3]]);
    const { findings, lawProbes } = collectPairFindings(context, false, []);
    assert.equal(lawProbes, speed === 0 ? 0 : 1);
    assert.equal(findings.length, speed === 0 ? 0 : 1);
    if (speed === 0) continue;
    // Centres agree at half a second, so the penetration is the sum of the radii.
    const [hit] = findings;
    assert.equal(hit!.outcome.type, "nearest");
    assert.equal(hit!.worst, 0.5);
    assert.equal(hit!.least, -0.2);
  }
});

test("a detached turn moves its descendants and leaves its old parent still", () => {
  const moved = detach(fixture().motion, {
    kind: "attitude", width: 4, times: Float64Array.of(0, 1),
    coefficients: Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, 0, 0.6, 0, 0, 1, -0.2, 0, 0),
  });
  assert.deepEqual([0, 1, 2].map((link) => movesLink(moved, 0, link)), [false, true, true]);
});

test("pair reporting reads motion only where two bodies or two solid units can meet", () => {
  for (const solid of [false, true]) {
    const rig = solid
      ? { ...arm, links: arm.links.map((link, i) => i === 1 ? { ...link, solids: [sphere] } : link) }
      : arm;
    const { staging, schedule, motion } = playStated({
      end: 1, statements: [],
      bodies: [
        { id: "arm", rig, fixed: true, values: { h0: [0, 15] } },
        { id: "wall", rig: { ...wall, links: wall.links.map((link) => ({ ...link, solids: [] })) }, fixed: true },
      ],
    });
    const index = motion.bodies[0]!.coordinates[0]!;
    for (const start of [0.5, 0.25]) {
      let reads = 0;
      const curves = motion.curves.map((curve, i) => i !== index ? curve : {
        ...curve,
        get coefficients() {
          ++reads;
          return curve.coefficients;
        },
      });
      const bodies = motion.bodies.map((body, i) => ({
        ...body, exists: [i === 0 ? { start: 0, end: 0.5 } : { start, end: 1 }],
      }));
      const context = createContext({ staging, schedule, motion: { ...motion, bodies, curves } }, null);
      const { findings, passages, lawProbes } = collectPairFindings(context, false, []);
      assert.equal(reads, start === 0.5 ? 0 : 1);
      assert.equal(lawProbes, 0);
      assert.deepEqual(passages, []);
      assert.deepEqual(findings.map(({ a, b, interval, outcome }) => [a, b, interval, outcome]),
        start === 0.5 ? [] : [[0, 1, { start, end: 0.5 }, {
          type: "untested", missing: solid ? "solids of wall" : "solids of arm",
        }]]);
    }
  }
});

test("pair reporting checks a lone moving arm against its own clearance rule", () => {
  const rig: IAutoMovieRig = {
    ...arm,
    links: arm.links.map((link, i) => i === 1 ? link : { ...link, solids: [{ ...sphere, id: "ball" + i }] }),
    relations: [{ type: "apart", id: "ends", a: ["root"], b: ["h1Link"], gap: 0.05, tolerance: 0.001 }],
  };
  const context = createContext(playStated({
    end: 1, statements: [], bodies: [{ id: "arm", rig, fixed: true, values: { h0: [0, 15] } }],
  }), null);
  const { findings, lawProbes } = collectPairFindings(context, false, []);
  // The end turns one metre from the root. Its sphere stays 0.8 m from the other.
  assert.equal(lawProbes, 1);
  assert.deepEqual(findings, []);
});

test("identical local curves on a different holder can change world position", () => {
  const { motion } = fixture();
  const body = motion.bodies[1]!;
  const held = { ...body.placements[0]!, type: "held", body: 0, link: 0, relation: 0 } as const;
  for (const link of [0, 1]) {
    const placements = [
      { ...held, interval: { start: 0, end: 0.5 } },
      { ...held, link, interval: { start: 0.5, end: 1 } },
    ];
    assert.equal(movesLink({ ...motion, bodies: [motion.bodies[0]!, { ...body, placements }] }, 1, 0), link !== 0);
  }
});
