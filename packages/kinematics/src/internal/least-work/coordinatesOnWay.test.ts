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
});
