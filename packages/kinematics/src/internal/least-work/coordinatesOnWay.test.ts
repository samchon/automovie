import type { AutoMovieCompilerSide, IAutoMovieResolvedPieces, IAutoMovieResolvedPose, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { lineCurve } from "../curve-writing/lineCurve";
import { standCurve } from "../curve-writing/standCurve";
import { drawChain } from "../test/drawChain";
import { drawCurve } from "../test/drawCurve";
import { stateBodies } from "../test/stateBodies";
import { atMoment } from "../test/trial/atMoment";
import { meetAt } from "../test/trial/meetAt";
import { onBody } from "../test/trial/onBody";
import { spanOf } from "../test/trial/spanOf";
import { coordinatesOnWay } from "./coordinatesOnWay";
import { firstLaid } from "./firstLaid";
import { movingFrame } from "./movingFrame";
import { poseBody } from "./poseBody";
import { wayToLink } from "./wayToLink";

describe("The coordinates on the way to a link", (): void => {
  const END: number = 2;
  const { staging, numbers } = stateBodies({
    bodies: [
      { rig: drawChain("arm", [{ length: 0.5 }, { length: 0.4 }, { length: 0.3 }]), fixed: true },
      { rig: drawChain("load", [{ length: 0.2 }]) },
    ],
    statements: [meetAt("holds", spanOf(atMoment("start"), atMoment("last")), onBody("arm", "link-2"), onBody("load"))],
    instants: { start: 0, last: END },
  });
  const interval = { start: 0, end: END };
  const knotsAt = (second: number): IAutoMovieStagedCurve => drawCurve(() => 0.7, "scalar", [0, second, END]);
  const pieces: readonly IAutoMovieResolvedPieces[] = [
    { body: 0, interval, holder: -1, place: null, attitude: null, coordinates: [0.3, 0.7, 1.1].map(knotsAt), still: new Float64Array(3) },
    {
      body: 1, interval, holder: numbers.get("holds")!, place: lineCurve("place", 0, END, [0, 0.1, 0], [0.2, 0.1, 0]),
      attitude: standCurve("attitude", [0, 0, 0, 1], interval), coordinates: [knotsAt(1.3)], still: new Float64Array(1),
    },
  ];
  const linkOf = (body: number, link: number) => ({ type: "fixed" as const, body, link, site: -1, transform: { position: { x: 0, y: 0.1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } });

  test("a link names those before it, and a held body those that carry its holder", (): void => {
    const asked = coordinatesOnWay(staging, pieces, [{ body: 1, root: true, coordinates: new Int32Array() }]);
    assert.deepEqual([...asked], [[1, new Set()], [0, new Set([0, 1])]]);
    // What counts whole is not named, and reading takes all of what is not named.
    assert.deepEqual([...coordinatesOnWay(staging, pieces, [{ body: 0, root: true, coordinates: Int32Array.of(0) }], new Set([0, 1]))], []);
    const read = (): IAutoMovieResolvedPose.IBody => {
      const pose = poseBody(staging, pieces, 0, 0.5, "right", new Map(), new Map([[1, new Set<number>()]]));
      assert.ok(typeof pose !== "string");
      return pose;
    };
    assert.deepEqual(read(), poseBody(staging, pieces, 0, 0.5, "right", new Map()));
  });

  test("a frame bends only where its own way does, and every read keeps its bits", (): void => {
    const ground = { staging, schedule: { seconds: Float64Array.of(0, END), phases: [], missed: [] }, pieces, tracks: [] };
    for (const [body, link, knots] of [[0, 1, [0, 0.3, END]], [0, 3, [0, 0.3, 0.7, 1.1, END]], [1, 0, [0, 0.3, 0.7, END]]] as const) {
      const place = movingFrame(ground, linkOf(body, link));
      assert.deepEqual([...new Set(place.knots)].sort((a, b) => a - b), knots, `body ${body}, link ${link}`);
      const asked = coordinatesOnWay(staging, pieces, [wayToLink(staging, body, link)]);
      for (const second of [0, 0.5, 1.2, END])
        for (const side of ["left", "right"] as const satisfies readonly AutoMovieCompilerSide[]) {
          const [part, whole] = [asked, undefined].map((one) => poseBody(staging, pieces, body, second, side, new Map(), one));
          assert.ok(typeof part === "object" && typeof whole === "object");
          assert.deepEqual([part.root, part.velocity], [whole.root, whole.velocity]);
          for (const coordinate of asked.get(body)!)
            assert.deepEqual([part.values[coordinate], part.rates![coordinate]], [whole.values[coordinate], whole.rates![coordinate]]);
          assert.ok(typeof place.read(second, side) !== "string");
        }
    }
  });

  test("firstLaid and coordinatesOnWay index pieces by body once instead of rescanning all pieces", (): void => {
    const manyBodies = Array.from({ length: 16 }, (_, i) => ({
      rig: drawChain(`b-${i}`, [{ length: 0.2 }]),
    }));
    const many = stateBodies({
      bodies: manyBodies,
      statements: Array.from({ length: 15 }, (_, i) =>
        meetAt(`h-${i}`, spanOf(atMoment("start"), atMoment("last")), onBody(`b-${i}`, "tip"), onBody(`b-${i + 1}`)),
      ),
      instants: { start: 0, last: END },
    });
    const rawPieces: IAutoMovieResolvedPieces[] = Array.from({ length: 32 }, (_, i) => ({
      body: i % 16,
      interval: { start: i < 16 ? 0 : 1, end: i < 16 ? 1 : END },
      holder: i % 16 === 0 ? -1 : many.numbers.get(`h-${(i % 16) - 1}`)!,
      place: lineCurve("place", i < 16 ? 0 : 1, i < 16 ? 1 : END, [0, 0, 0], [0.1, 0, 0]),
      attitude: standCurve("attitude", [0, 0, 0, 1], { start: i < 16 ? 0 : 1, end: i < 16 ? 1 : END }),
      coordinates: [null],
      still: new Float64Array(1),
    }));
    let pieceReads: number = 0;
    const watched = new Proxy(rawPieces, {
      get(target, key, receiver) {
        if (typeof key === "string" && /^[0-9]+$/.test(key)) ++pieceReads;
        return Reflect.get(target, key, receiver);
      },
    });
    pieceReads = 0;
    const firstOf = firstLaid(watched);
    for (let b: number = 0; b < 16; ++b) assert.equal(firstOf(b), 0);
    assert.ok(pieceReads <= 64, `firstLaid scanned ${pieceReads} piece entries (expected <= 64)`);

    pieceReads = 0;
    const asked = coordinatesOnWay(many.staging, watched, [{ body: 15, root: true, coordinates: new Int32Array() }]);
    assert.equal(asked.size, 16);
    assert.ok(pieceReads <= 64, `coordinatesOnWay scanned ${pieceReads} piece entries (expected <= 64)`);
  });

  test("poseBody sweeps a shared holder link once across multiple carried bodies at one second", (): void => {
    const carriedCount: number = 6;
    const multi = stateBodies({
      bodies: [
        { rig: drawChain("tray", [{ length: 0.5 }, { length: 0.4 }]), fixed: true },
        ...Array.from({ length: carriedCount }, (_, i) => ({ rig: drawChain(`cup-${i}`, [{ length: 0.1 }]) })),
      ],
      statements: Array.from({ length: carriedCount }, (_, i) =>
        meetAt(`hold-${i}`, spanOf(atMoment("start"), atMoment("last")), onBody("tray", "link-2"), onBody(`cup-${i}`)),
      ),
      instants: { start: 0, last: END },
    });
    let traySweeps: number = 0;
    const trayRig = multi.staging.bodies[0]!.rig;
    const countedStaging = {
      ...multi.staging,
      bodies: multi.staging.bodies.map((body, idx) => idx !== 0 ? body : {
        ...body,
        rig: { ...trayRig, get links() { ++traySweeps; return trayRig.links; } },
      }),
    };
    const multiPieces: readonly IAutoMovieResolvedPieces[] = [
      { body: 0, interval, holder: -1, place: null, attitude: null, coordinates: [null, null], still: new Float64Array(2) },
      ...Array.from({ length: carriedCount }, (_, i): IAutoMovieResolvedPieces => ({
        body: i + 1,
        interval,
        holder: multi.numbers.get(`hold-${i}`)!,
        place: lineCurve("place", 0, END, [0.05 * i, 0, 0], [0.05 * i, 0, 0]),
        attitude: standCurve("attitude", [0, 0, 0, 1], interval),
        coordinates: [null],
        still: new Float64Array(1),
      })),
    ];
    const seen = new Map<number, IAutoMovieResolvedPose.IBody>();
    const sweeps = new Map();
    for (let i: number = 1; i <= carriedCount; ++i) {
      const read = (poseBody as (...args: unknown[]) => IAutoMovieResolvedPose.IBody | string)(
        countedStaging, multiPieces, i, 0.5, "right", seen, undefined, undefined, sweeps,
      );
      assert.ok(typeof read !== "string");
    }
    // One sweep of tray reads rig.links a constant number of times; 6 sweeps multiply it by 6.
    const seenSingle = new Map<number, IAutoMovieResolvedPose.IBody>();
    const beforeSingle: number = traySweeps;
    poseBody(countedStaging, multiPieces, 1, 0.5, "right", seenSingle);
    const singleReads: number = traySweeps - beforeSingle;
    assert.ok(
      beforeSingle <= singleReads + 2,
      `expected 6 carried bodies to sweep tray once (${singleReads} reads), got ${beforeSingle}`,
    );
  });
});
