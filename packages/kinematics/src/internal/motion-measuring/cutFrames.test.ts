import type {
  IAutoMovieStagedCurve,
  IAutoMovieStagedMotion,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { movesLink } from "../staging-reporting/movesLink";
import { partedLoad } from "../test/partedLoad";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { cutBodies } from "./cutBodies";
import { cutFrames } from "./cutFrames";

const curve = (
  kind: IAutoMovieStagedCurve["kind"],
  times: readonly number[],
  values: readonly number[],
): IAutoMovieStagedCurve => {
  const width = kind === "place" ? 3 : kind === "attitude" ? 4 : 1;
  const pieces: number = times.length - 1;
  const coefficients: Float64Array = new Float64Array(4 * width * pieces);
  for (let p: number = 0; p < pieces; ++p)
    for (let c: number = 0; c < width; ++c)
      coefficients[4 * (width * p + c)] = values[c]!;
  return {
    kind,
    width,
    times: Float64Array.from(times),
    coefficients,
  };
};

describe("Frame cuts across mutually held placements", (): void => {
  test("every pass contributes its interior knots in curve order, including coincident cuts", () => {
    const { motion } = partedLoad();
    const root = { type: "fixed", body: 0, link: 0, site: -1, transform: TRIAL_ORIGIN } as const;
    const world = { ...root, body: -1, link: -1 };
    for (const count of [32, 64, 65536]) {
      const interval = { start: 0, end: count };
      const curves = [
        { ...curve("place", [0, 0.5, 1], [0, 0, 0]), repeats: { count, rise: new Float64Array(3) } },
        { ...curve("attitude", [0, 0.5, 1], [0, 0, 0, 1]), repeats: { count, rise: new Float64Array(4) } },
      ];
      const body = {
        ...motion.bodies[0]!, exists: [interval],
        placements: [{ type: "free" as const, interval, place: 0, attitude: 1 }],
      };
      const repeated = { ...motion, curves, interval, bodies: [body], relations: [], events: [] };
      for (const cuts of [cutFrames(repeated, root, world, interval), cutBodies(repeated, [0], interval)]) {
        const size = 2 * count - 1;
        assert.equal(cuts.length, 4 + 2 * size);
        assert.deepEqual(cuts.slice(0, 4), [0, count, 0, count]);
        assert.ok(cuts.every((time, i) => i < 4 || time === (1 + (i - 4) % size) / 2));
      }
    }
  });

  test("a bend of the old carrier counts after just one branch comes off", (): void => {
    const { motion } = partedLoad();
    const body = motion.bodies[1]!;
    const root = { type: "fixed", body: 1, link: 0, site: -1, transform: TRIAL_ORIGIN } as const;
    const tip = { ...root, link: 2 };
    const place = motion.curves.length;
    const curves = [...motion.curves, curve("place", [0, 0.75, 1], [0, 0, 0])];
    const placements = body.placements.map((one) => ({ ...one, place }));
    for (const parted of [[], body.parted!]) {
      const changed = { ...motion, curves, bodies: [motion.bodies[0]!, { ...body, placements, parted }] };
      for (const [a, b] of [[root, tip], [tip, root]] as const) {
        const cuts = cutFrames(changed, a, b, motion.interval);
        assert.equal(cuts.includes(0.75), parted.length > 0);
        assert.ok(cuts.includes(0.5) || !parted.length);
      }
    }

    // Before separation [0, 0.5], parent carrier knot at 0.25 cancels; at separation point [0.5, 0.5]
    // and after separation [0.5, 1], parent closure includes carrier knots (#8098).
    const beforeAndAfterPlace = motion.curves.length;
    const splitCurves = [...motion.curves, curve("place", [0, 0.25, 0.5, 0.75, 1], [0, 0, 0])];
    const splitPlacements = body.placements.map((one) => ({ ...one, place: beforeAndAfterPlace }));
    const detachedMotion = {
      ...motion,
      curves: splitCurves,
      bodies: [motion.bodies[0]!, { ...body, placements: splitPlacements, parted: body.parted! }],
    };
    const beforeCuts = cutFrames(detachedMotion, root, tip, { start: 0, end: 0.5 });
    assert.equal(beforeCuts.includes(0.25), false, "before separation [0, 0.5], common carrier knot must cancel");
    const atCuts = cutFrames(detachedMotion, root, tip, { start: 0.5, end: 0.5 });
    assert.ok(atCuts.includes(0.5), "at exact separation instant [0.5, 0.5], parent closure must include separation cut");
    const afterCuts = cutFrames(detachedMotion, root, tip, { start: 0.5, end: 1 });
    assert.ok(afterCuts.includes(0.75), "after separation [0.5, 1], carrier knot must be included");
  });

  test("two bodies that hold each other across adjacent placements terminate without stack overflow", (): void => {
    const placeCurve: IAutoMovieStagedCurve = curve("place", [0, 1, 2], [0, 0, 0]);
    const attitudeCurve: IAutoMovieStagedCurve = curve("attitude", [0, 1, 2], [0, 0, 0, 1]);
    const rig = (id: string) => ({
      rig: { type: "rig" as const, id, links: [{ id: "root", mass: null, solids: [] }] },
      digest: id,
      links: [{ id: "root", parent: -1, joint: -1, first: 0, count: 0, last: 0 }],
      coordinates: [],
      sites: [],
      shares: [],
      couplings: [],
      ends: [],
      carriers: [],
      symmetries: [],
      mass: 0,
    });
    const motion: IAutoMovieStagedMotion = {
      type: "staged-motion",
      staging: "cyclic-hold",
      digest: "cyclic-hold",
      interval: { start: 0, end: 2 },
      curves: [placeCurve, attitudeCurve],
      orders: [],
      bodies: [
        {
          id: "a",
          rig: rig("a"),
          exists: [{ start: 0, end: 2 }],
          coordinates: new Int32Array(),
          still: new Float64Array(),
          placements: [
            { type: "free", interval: { start: 0, end: 1 }, place: 0, attitude: 1 },
            { type: "held", body: 1, link: 0, relation: 0, interval: { start: 1, end: 2 }, place: 0, attitude: 1 },
          ],
          loose: [],
        },
        {
          id: "b",
          rig: rig("b"),
          exists: [{ start: 0, end: 2 }],
          coordinates: new Int32Array(),
          still: new Float64Array(),
          placements: [
            { type: "held", body: 0, link: 0, relation: 1, interval: { start: 0, end: 1 }, place: 0, attitude: 1 },
            { type: "free", interval: { start: 1, end: 2 }, place: 0, attitude: 1 },
          ],
          loose: [],
        },
      ],
      instants: [],
      events: [],
      relations: [],
      groups: [],
    };
    const from = {
      type: "fixed" as const,
      body: -1,
      link: -1,
      site: -1,
      transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    };
    const to = {
      type: "fixed" as const,
      body: 0,
      link: 0,
      site: -1,
      transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    };
    const cuts: readonly number[] = cutFrames(motion, from, to, { start: 0, end: 2 });
    assert.ok(cuts.includes(1));
    assert.equal(typeof movesLink(motion, 0, 0), "boolean");
  });
});
