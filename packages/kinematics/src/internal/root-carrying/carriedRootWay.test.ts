import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieFrameReference, IAutoMovieResolvedPieces, IAutoMovieStaging, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { readFrameCurves } from "../curve-writing/readFrameCurves";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { createReachRig } from "../test/trial/createReachRig";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { turnBy } from "../test/trial/turnBy";
import { withTimed } from "../test/trial/withTimed";
import { waysOfRoot } from "../way-playing/waysOfRoot";
import { carryRoots } from "./carryRoots";
import { layBase } from "./layBase";
import { rootSections } from "./rootSections";

const pivotStaging = (
  props: {
    readonly from?: number;
    readonly end?: number;
    readonly frame: (rides: IAutoMovieFrameReference, pivotAtBegin: IAutoMovieFrameReference, base: IAutoMovieFrameReference) => IAutoMovieFrameReference;
    readonly bodyRig?: "block" | "arm";
  },
): IAutoMovieStaging => {
  const { from = 0, end = 2, frame, bodyRig = "block" } = props;
  const block = createBlockRig({ id: "cart", half: { x: 0.2, y: 0.1, z: 0.4 }, mass: 5, sites: [] });
  const rig = bodyRig === "arm" ? createReachRig("cart", ["y", "x"], 0.4, 0) : block;
  const rides: IAutoMovieFrameReference = {
    type: "offset",
    from: onBody("cart"),
    by: { position: { x: 0, y: 0, z: 0 }, rotation: turnBy("y", -30) },
  };
  const base: IAutoMovieFrameReference = { type: "held", frame: rides, at: atMoment("go") };
  const pivotAtBegin: IAutoMovieFrameReference = {
    type: "held",
    frame: {
      type: "offset",
      from: rides,
      by: { position: { x: 0, y: 0, z: -0.5 }, rotation: TRIAL_ORIGIN.rotation },
    },
    at: atMoment("go"),
  };
  const statements: IAutoMovieStagingStatement[] = [
    momentAt("go", from),
    momentAt("done", end),
    {
      type: "path",
      id: "pivots",
      during: spanOf(atMoment("go"), atMoment("done")),
      pace: { type: "keyed" },
      course: {
        type: "points",
        frame: frame(rides, pivotAtBegin, base),
        in: pivotAtBegin,
        points: [
          { place: { x: 0, y: 0, z: 0 }, at: atMoment("go") },
          { place: { x: 0, y: 0, z: 0 }, at: atMoment("done") },
        ],
        attitude: {
          type: "keyed",
          keys: [
            { at: atMoment("go"), rotation: TRIAL_ORIGIN.rotation },
            { at: atMoment("done"), rotation: turnBy("y", 90) },
          ],
        },
      },
    },
  ];
  return {
    ...TRIAL_SETTING,
    id: "carried-root-way",
    end: atMoment("done"),
    bodies: [
      placeBody("cart", rig, { place: { position: { x: 0, y: 0.5, z: 0 }, rotation: turnBy("y", 30) } }),
      placeBody("other", createBlockRig({ id: "other", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 2, sites: [] }), { place: { position: { x: 2, y: 0.5, z: 0 }, rotation: TRIAL_ORIGIN.rotation } }, true),
    ],
    statements,
  };
};

describe("A body that leans as its keyed way bends", (): void => {
  // The root link of each lies in an attitude of its own, and the frame that goes stands upright.
  for (const [name, size, lies] of [["a bird of 0.4 m", 0.4, turnBy("x", -90)], ["an aircraft of 9 m", 9, turnBy("y", 90)]] as const)
    test(`${name} comes to each mark at its second and turns there without a jump`, (): void => {
      // Under one gravity a way of twice the length takes the root of two as long for the same lean.
      const pace: number = Math.sqrt(size / 0.4);
      const marks = ([[0, 0, 0], [0.4, 0.8, 0.6], [1.6, 4, 7]] as const).map(([at, y, z]) => [pace * at, y, z] as const);
      const goes: IAutoMovieFrameReference = {
        type: "offset", from: onBody("flyer"),
        by: { position: { x: 0, y: 0, z: 0 }, rotation: AutoMovieGeometryQuaternion.inverse(lies) },
      };
      const at = (index: number) => atMoment(`mark${index}`);
      withTimed({
        ...TRIAL_SETTING, id: "flight", end: at(2),
        bodies: [placeBody("flyer", createBlockRig({ id: "flyer", half: { x: size / 2, y: size / 8, z: size / 2 }, mass: 1, sites: [] }), { place: { position: { x: 0, y: size, z: 0 }, rotation: lies } })],
        statements: [
          ...marks.map(([second], index) => momentAt(`mark${index}`, second)),
          {
            type: "path", id: "flies", during: spanOf(at(0), at(2)), pace: { type: "keyed" },
            course: {
              type: "points", frame: goes, in: { type: "held", frame: goes, at: at(0) },
              points: marks.map(([, y, z], index) => ({ at: at(index), place: { x: 0, y: y * size, z: z * size } })),
              attitude: { type: "along", axis: { x: 0, y: 0, z: 1 }, upright: { x: 0, y: 1, z: 0 }, balanced: true },
            },
          },
        ],
      }, (timed) => {
        const { ways } = timed;
        assert.equal(waysOfRoot(timed, 0).length, 1, "the way leads the root");
        const base = layBase(timed);
        assert.ok(base.success, JSON.stringify(base));
        const { place, attitude } = base.value.pieces[0]!;
        const told = JSON.stringify({ base: base.warnings, bends: ways[0]!.bends, times: attitude === null ? null : Array.from(attitude.times) });
        assert.ok(place !== null && attitude !== null, told);
        for (const [second, y, z] of marks) {
          const { position } = readFrameCurves(place, attitude, second, "left").at;
          near(position.y, size + y * size, 0.005, `height at ${second} s ${told}`);
          near(position.z, z * size, 0.005, `way at ${second} s ${told}`);
        }
        const [before, after] = (["left", "right"] as const).map((side) => readFrameCurves(place, attitude, marks[1]![0], side).velocity.angular);
        for (const axis of ["x", "y", "z"] as const) near(after![axis], before![axis], 1e-6, `rate about ${axis} ${told}`);
      });
    });
});

describe("Derived frames riding rigidly on link 0 lead the root along a way", (): void => {
  test("waysOfRoot and rootSections recognize carried and offset root frames and reject non-root or non-frozen ones", (): void => {
    const carried = pivotStaging({
      frame: (rides, pivotAtBegin, base) => ({ type: "carried", frame: pivotAtBegin, from: base, to: rides }),
    });
    withTimed(carried, (timed) => {
      assert.equal(waysOfRoot(timed, 0).length, 1, "carried link-0 frame counts as root way");
      assert.equal(waysOfRoot(timed, 1).length, 0, "other body does not own carried way");
      const sections = rootSections(timed, true).filter(({ body }) => body === 0);
      assert.equal(sections.length, 1);
      assert.equal(typeof sections[0]!.by, "object", "root section uses the carried way");
    });

    // Carried frame riding link > 0 (arm tip) is NOT a root way.
    const nonRoot = pivotStaging({
      bodyRig: "arm",
      frame: (_, pivotAtBegin, base) => ({ type: "carried", frame: pivotAtBegin, from: base, to: onBody("cart", "tip") }),
    });
    withTimed(nonRoot, (timed) => {
      assert.equal(waysOfRoot(timed, 0).length, 0, "carried frame on link > 0 is not a root way");
      const sections = rootSections(timed, true).filter(({ body }) => body === 0);
      assert.equal(sections[0]!.by, "rest", "link > 0 carried way leaves root resting");
    });

    // Carried frame with live (non-held) `from` is NOT a constant rigid root offset.
    const liveFrom = pivotStaging({
      frame: (rides, pivotAtBegin) => ({ type: "carried", frame: pivotAtBegin, from: onBody("other"), to: rides }),
    });
    withTimed(liveFrom, (timed) => {
      assert.equal(waysOfRoot(timed, 0).length, 0, "carried frame with live non-world from is not a root way");
    });

    // Carried frame reading a future held snapshot (at `done` > `go`) is NOT a causal root way.
    const futureHeld = pivotStaging({
      frame: (rides, _, base) => ({
        type: "carried",
        frame: { type: "held", frame: onBody("cart"), at: atMoment("done") },
        from: base,
        to: rides,
      }),
    });
    withTimed(futureHeld, (timed) => {
      assert.equal(waysOfRoot(timed, 0).length, 0, "carried frame with future held snapshot is rejected");
    });
  });

  test("pivoting a carried root frame turns the root around the off-center pivot at t = 0 and after a delay", (): void => {
    for (const [from, end] of [[0, 2], [0.5, 2.5]] as const) {
      const staging = pivotStaging({
        from,
        end,
        frame: (rides, pivotAtBegin, base) => ({ type: "carried", frame: pivotAtBegin, from: base, to: rides }),
      });
      withTimed(staging, (timed) => {
        const laid: readonly IAutoMovieResolvedPieces[] = timed.staging.bodies.map((one, body) => ({
          body,
          interval: { start: timed.schedule.seconds[one.from]!, end: timed.schedule.seconds[one.to]! },
          holder: -1,
          place: null,
          attitude: null,
          coordinates: one.rig.coordinates.map(() => null),
          still: one.start?.values ?? Float64Array.from(one.rig.coordinates, ({ rest }) => rest),
        }));
        const carried = carryRoots(timed, laid, []);
        assert.ok(carried.success, carried.success ? "" : JSON.stringify(carried.errors));
        const piece = carried.value.pieces.find((one) => one.body === 0);
        assert.ok(piece !== undefined && piece.place !== null && piece.attitude !== null);

        const r0 = readFrameCurves(piece.place, piece.attitude, from, "right").at;
        const r1 = readFrameCurves(piece.place, piece.attitude, end, "left").at;
        // Root started at (0, 0.5, 0) facing +30 deg, while `rides` rotated -30 deg to align with world +Z.
        // Pivot at begin is (0, 0.5, -0.5). Rotating +90 deg about +Y around (0, 0.5, -0.5) moves (0, 0.5, 0) -> (0.5, 0.5, -0.5).
        near(r1.position.x, 0.5, 0.002, `orbit x for [${from}, ${end}]`);
        near(r1.position.y, 0.5, 0.002, `orbit y for [${from}, ${end}]`);
        near(r1.position.z, -0.5, 0.002, `orbit z for [${from}, ${end}]`);
        const dq = AutoMovieGeometryQuaternion.multiply(r1.rotation, AutoMovieGeometryQuaternion.inverse(r0.rotation));
        const yawDeg: number = (Math.atan2(2 * (dq.x * dq.z + dq.w * dq.y), 1 - 2 * (dq.x * dq.x + dq.y * dq.y)) * 180) / Math.PI;
        near(yawDeg, 90, 0.2, `root yaw for [${from}, ${end}]`);
      });
    }
  });
});
