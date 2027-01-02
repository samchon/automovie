import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieFrameReference,
  IAutoMovieResolvedPieces,
  IAutoMovieRig,
  IAutoMovieStagedCurve,
  IAutoMovieStagingChangeCut,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { lineCurve } from "../curve-writing/lineCurve";
import { standCurve } from "../curve-writing/standCurve";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import { changesOfLoose } from "./changesOfLoose";

const LIFE = { start: 0, end: 4 };
const PLAIN: IAutoMovieRig = createBlockRig({ id: "frame", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
/** A frame with one triangle of cloth. */
const LOOM: IAutoMovieRig = {
  ...PLAIN,
  loose: [{
    type: "sheet", id: "cloth", material: "surface", fixed: [], rest: Float64Array.of(0, 0, 0, 1, 0, 0, 0, 0, 1), triangles: Uint32Array.of(0, 1, 2),
    thickness: 0.001, density: 0.3, stretch: 100, shear: 40, bend: 0,
  }],
};
/** A frame with one tetrahedron of something soft. */
const LOAF: IAutoMovieRig = {
  ...PLAIN,
  loose: [{
    type: "volume", id: "bread", material: "surface", fixed: [], rest: Float64Array.of(0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1), tetrahedra: Uint32Array.of(0, 1, 2, 3), density: 300, stiffness: 1000, contraction: 0.3,
  }],
};
/** Two blocks on a hinge that swings loose. */
const CHAIN: IAutoMovieRig = {
  ...PLAIN,
  links: ["first", "second"].map((id) => ({ ...PLAIN.links[0]!, id, solids: PLAIN.links[0]!.solids.map((solid) => ({ ...solid, id: `${id}Solid` })) })),
  joints: [{
    id: "hinge", parent: "first", child: "second", frame: { position: { x: 0.2, y: 0, z: 0 }, rotation: TRIAL_ORIGIN.rotation },
    motion: { type: "axes", axes: [{ id: "swing", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: null, rest: 0, stiffness: 0, damping: 0, friction: 0 }] },
  }],
  loose: [{ type: "joints", id: "tail", joints: ["hinge"] }],
};
const BLADE: IAutoMovieRig = createBlockRig({
  id: "blade", half: { x: 0.01, y: 0.1, z: 0.1 }, mass: 1,
  sites: [-0.1, 0.1].map((z) => ({ id: z < 0 ? "heel" : "tip", frame: { position: { x: 0, y: 0, z }, rotation: TRIAL_ORIGIN.rotation } })),
});

function change(statements: readonly IAutoMovieStagingStatement[], rig: IAutoMovieRig = LOOM): ReturnType<typeof changesOfLoose> {
  const timed = timeStaging({
    ...TRIAL_SETTING, id: "cuts", end: atMoment("4"),
    bodies: [placeBody("loom", rig, {}, true), placeBody("knife", BLADE)],
    statements: [...[0, 1, 2, 3, 4].map((second) => momentAt(`${second}`, second)), ...statements],
  });
  const pieces: readonly IAutoMovieResolvedPieces[] = timed.staging.bodies.map((_, body) => ({
    body, interval: LIFE, holder: -1, coordinates: [], still: new Float64Array(0),
    // The knife goes down a metre in each second.
    place: body === 0 ? standCurve("place", [0, 0, 0], LIFE) : lineCurve("place", 0, 4, [0, 2, 0], [0, -2, 0]),
    attitude: standCurve("attitude", [0, 0, 0, 1], LIFE),
  }));
  return changesOfLoose(timed, pieces, [{ body: 0, loose: [0] }]);
}
const cut = (along: IAutoMovieStagingChangeCut["along"], loose: string = "cloth"): IAutoMovieStagingStatement => ({
  type: "cut", id: "cuts", during: spanOf(atMoment("1"), atMoment("3")), body: "loom", loose, along,
});
const shape = (id: string, from: string, to: string, height: number): IAutoMovieStagingStatement => ({
  type: "shape", id, during: spanOf(atMoment(from), atMoment(to)), body: "loom", loose: "cloth", rest: Float64Array.of(0, height, 0, 1, 0, 0, 0, 0, 1),
});
function placeAt(curve: IAutoMovieStagedCurve, second: number): readonly number[] {
  const values: Float64Array = new Float64Array(curve.width);
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, "left", values);
  return Array.from(values);
}

describe("Changes of a loose part", (): void => {
  const { distance, angle, time } = TRIAL_SETTING.tolerance;

  test("a line is passed at an even speed", (): void => {
    const places = [0, 0.1, 0.1, 0.4].map((z) => ({ x: 0.2, y: 0, z }));
    const { changes, findings } = change([cut({ type: "line", places })]);
    assert.deepEqual(findings, []);
    const [one] = changes;
    assert.ok(one?.type === "cut");
    assert.deepEqual([one.part, Array.from(one.path)], [{ body: 0, link: null, loose: 0 }, [0.2, 0, 0, 0.2, 0, 0.1, 0.2, 0, 0.4]]);
    // A quarter of the way lies before the second place, and the double one takes no time.
    [1, 1.5, 3].forEach((second, index) => near(one.seconds[index]!, second, time, `place ${index}`));
  });

  test("an edge moves as what carries it", (): void => {
    const { changes, findings } = change([cut({ type: "edge", from: onBody("knife", "heel"), to: onBody("knife", "tip") })]);
    assert.deepEqual(findings, []);
    const [one] = changes;
    assert.ok(one?.type === "edge");
    assert.deepEqual([one.from, one.during], [{ x: 0, y: 0, z: 0 }, { start: 1, end: 3 }]);
    near(one.to.z, 0.2, distance, "its length");
    for (const second of [1, 1.7, 3]) {
      const [x, y, z] = placeAt(one.move.place, second);
      [x!, y! - (2 - second), z! + 0.1].forEach((error) => near(error, 0, distance, `the heel at ${second} s`));
      assert.deepEqual(placeAt(one.move.attitude, second), [0, 0, 0, 1]);
    }
  });

  test("an edge between two things that part keeps its length, turns with them and is told", (): void => {
    const corner: IAutoMovieFrameReference = { ...TRIAL_WORLD };
    const { changes, findings } = change([cut({ type: "edge", from: corner, to: onBody("knife", "tip") })]);
    const [one] = changes;
    assert.ok(one?.type === "edge");
    // At 1 s the tip is a metre above the corner and at 2 s right beside it.
    near(Math.sqrt(one.to.y * one.to.y + one.to.z * one.to.z), Math.sqrt(1.01), distance, "the length at the begin");
    const [x, y, z, w] = placeAt(one.move.attitude, 2) as readonly [number, number, number, number];
    // Turned about +X the edge has to lie along +Z then.
    const { y: up, z: out } = one.to;
    const turn: number = 2 * Math.atan2(x, w);
    near(up * Math.cos(turn) - out * Math.sin(turn), 0, 0.02, "its height at 2 s");
    near(up * Math.sin(turn) + out * Math.cos(turn), Math.sqrt(1.01), distance, "the tip stays on positive Z");
    [y, z].forEach((other) => near(other, 0, (angle * Math.PI) / 360, "a turn about X alone"));
    assert.deepEqual(findings.map(({ kind, segments }) => [kind, segments]), [["missed", ["statements", 5, "along"]]]);
  });

  test("a cut without a length is left out and told", (): void => {
    const { changes, findings } = change([cut({ type: "line", places: [TRIAL_ORIGIN.position, TRIAL_ORIGIN.position] })]);
    assert.deepEqual([changes, findings.map(({ kind }) => kind)], [[], ["range"]]);
  });

  test("a line and an edge through a jointed part or a volume become a surface in the frame of its root", (): void => {
    const places = [0, 0.4].map((z) => ({ x: 0.2, y: 0, z }));
    const line = change([cut({ type: "line", places, into: { x: 0, y: -0.5, z: 0 } }, "tail")], CHAIN);
    const [one] = line.changes;
    assert.ok(one?.type === "cut");
    assert.deepEqual([line.findings, one.into, one.part], [[], { x: 0, y: -0.5, z: 0 }, { body: 0, link: null, loose: 0 }]);
    for (const [rig, loose] of [[CHAIN, "tail"], [LOAF, "bread"]] as const) {
      const { changes, findings } = change([cut({ type: "edge", from: onBody("knife", "heel"), to: onBody("knife", "tip") }, loose)], rig);
      assert.deepEqual(findings, []);
      const [swept] = changes;
      assert.ok(swept?.type === "cut" && swept.into);
      // The knife goes from 1 m to -1 m, and its edge lies along Z.
      const { path, seconds, into } = swept;
      near(into.z, 0.2, distance, "the length of the edge");
      [[0, 1, 1], [seconds.length - 1, -1, 3]].forEach(([at, height, second]) => {
        near(path[3 * at! + 1]!, height!, distance, "the height of its first end");
        near(path[3 * at! + 2]!, -0.1, distance, "its first end along the edge");
        near(seconds[at!]!, second!, time, "its second");
      });
    }
  });

  test("an edge that turns while it goes through a volume is told", (): void => {
    // One end stands, so the line is that of the other one, whichever is named first.
    for (const turned of [false, true]) {
      const ends = [{ ...TRIAL_WORLD }, onBody("knife", "tip")] as const;
      const [from, to] = turned ? [ends[1], ends[0]] : ends;
      const { changes: [one], findings } = change([cut({ type: "edge", from, to }, "bread")], LOAF);
      assert.ok(one?.type === "cut");
      near(one.path[1]!, 1, distance, "the height of the end that moves");
      assert.deepEqual(findings.map(({ kind, segments }) => [kind, segments]), [["missed", ["statements", 5, "along"]]]);
    }
  });

  test("of two shapes at one time the first one counts, and the next one follows", (): void => {
    const { changes, findings } = change([shape("up", "0", "2", 1), shape("down", "1", "3", -1), shape("last", "2", "4", 0)]);
    assert.deepEqual(changes.map((one) => [one.type, one.statement]), [["shape", 5], ["shape", 7]]);
    assert.deepEqual(findings.map(({ kind, segments }) => [kind, segments]), [["conflict", ["statements", 6, "during"]]]);
  });

  test("C105: changesOfLoose skips unasked bodies before inspecting their rig loose parts", (): void => {
    const timed = timeStaging({
      ...TRIAL_SETTING, id: "unasked-cuts", end: atMoment("4"),
      bodies: [placeBody("loom", LOOM, {}, true), placeBody("knife", BLADE)],
      statements: [
        ...[0, 1, 2, 3, 4].map((second) => momentAt(`${second}`, second)),
        cut({ type: "line", places: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }] }),
      ],
    });
    let looseReads: number = 0;
    const instrumented = {
      ...timed,
      staging: {
        ...timed.staging,
        bodies: timed.staging.bodies.map((body, idx) => idx !== 0 ? body : {
          ...body,
          rig: {
            ...body.rig,
            rig: new Proxy(body.rig.rig, {
              get(target, prop, receiver) {
                if (prop === "loose") ++looseReads;
                return Reflect.get(target, prop, receiver);
              },
            }),
          },
        }),
      },
    };
    const result = changesOfLoose(instrumented, [], [{ body: 1, loose: [0] }]);
    assert.deepEqual(result, { changes: [], findings: [] });
    assert.equal(looseReads, 0);
  });
});
