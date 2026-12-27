import { readEveryOrder } from "@automovie/config";
import { AutoMovieGeometryRigidTransform, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieResolvedPieces, IAutoMovieResolvedRig, IAutoMovieRig, IAutoMovieRigJoint, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsRigAdmission } from "../../services/AutoMovieKinematicsRigAdmission";
import { lineCurve } from "../curve-writing/lineCurve";
import { standCurve } from "../curve-writing/standCurve";
import { stagingFinding } from "../finding-placing/stagingFinding";
import { frameOfLink } from "../frame-moving/frameOfLink";
import { addCurves } from "../least-work/addCurves";
import { knotCurve } from "../least-work/knotCurve";
import { readKnot } from "../least-work/readKnot";
import type { ITimed } from "../leg-solving/ITimed";
import { acceptStaged } from "../test/acceptStaged";
import { bindPasses } from "../test/bindPasses";
import type { IDeparting } from "./IDeparting";
import { followDeparture } from "./followDeparture";
import { prepareDeparture } from "./prepareDeparture";
import { prepareWayPoses } from "./prepareWayPoses";
import { writeDeparture } from "./writeDeparture";

const LEVEL = { x: 0, y: 0, z: 0, w: 1 } as const;
const LIFE = { start: 0, end: 1 } as const;
const SECOND: number = 0.5;

/**
 * A trunk on a leg whose foot is held, with an arm that carries a load. The wrist turns half as far as
 * the shoulder. Seven joints lead the foot, one more than a held link needs.
 *
 * @param speed Metres per second at which the whole body moves along X.
 * @param scale Geometric length scale of the rig and its distance tolerance.
 */
function climb(speed: number = 0, scale: number = 1) {
  const turn = (id: string, direction: IAutoMovieVector3) => ({ id, motion: "turn" as const, direction, range: { least: -170, most: 170 }, rest: 0 });
  const [X, Y, Z] = [{ x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }] as const;
  const joint = (id: string, parent: string, child: string, position: IAutoMovieVector3, axes: readonly ReturnType<typeof turn>[]): IAutoMovieRigJoint =>
    ({ id, parent, child, frame: { position, rotation: LEVEL }, motion: { type: "axes", axes: [...axes] } });
  const scaled = (x: number, y: number, z: number): IAutoMovieVector3 => ({ x: x * scale, y: y * scale, z: z * scale });
  const body: IAutoMovieRig = {
    type: "rig", id: "climber",
    links: ["trunk", "thigh", "shank", "foot", "arm", "hand"].map((id) => ({ id, mass: null, solids: [] })),
    joints: [
      joint("hip", "trunk", "thigh", scaled(0.1, -0.1, 0), [turn("x", X), turn("y", Y), turn("z", Z)]),
      joint("knee", "thigh", "shank", scaled(0, -0.4, 0), [turn("x", X)]),
      joint("ankle", "shank", "foot", scaled(0, -0.4, 0), [turn("x", X), turn("y", Y), turn("z", Z)]),
      joint("shoulder", "trunk", "arm", scaled(0.2, 0.4, 0), [turn("z", Z)]),
      joint("wrist", "arm", "hand", scaled(0.3, 0, 0), [turn("z", Z)]),
    ],
    couplings: [{ type: "table", id: "half", leader: { of: "shoulder" }, follower: { of: "wrist" }, rows: [{ leader: -170, follower: -85 }, { leader: 170, follower: 85 }] }],
  };
  const load: IAutoMovieRig = { type: "rig", id: "load", links: [{ id: "load", mass: null, solids: [] }] };
  let sweeps: number = 0;
  const [own, borne] = [body, load].map((rig) => acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig }))) as [IAutoMovieResolvedRig, IAutoMovieResolvedRig];
  // Placing the links once looks at the joints of the rig once.
  const counted: IAutoMovieResolvedRig = { ...own, rig: { ...own.rig, get joints() { ++sweeps; return own.rig.joints!; } } };
  const numberOf = (of: string, axis: string): number => own.coordinates.findIndex((one) => one.of === of && one.axis === axis);
  const linkOf = (id: string): number => own.links.findIndex((one) => one.id === id);
  const still: Float64Array = new Float64Array(own.coordinates.length);
  for (const [of, axis, value] of [["hip", "x", -30], ["hip", "z", 5], ["knee", "x", 60], ["ankle", "x", -30], ["shoulder", "z", 20], ["wrist", "z", 10]] as const)
    still[numberOf(of, axis)] = value;

  const frame = (number: number, link: number) => ({ type: "fixed", body: number, link, site: -1, transform: { position: { x: 0, y: 0, z: 0 }, rotation: LEVEL } });
  const staging = {
    // Far below the step of the differences, so that a pose that is led back adds nothing to them.
    staging: { tolerance: { distance: 1e-7 * scale, angle: 1e-5, time: 0.001 } },
    bodies: [counted, borne].map((rig) => ({ rig })),
    statements: [{ frames: [frame(0, linkOf("hand")), frame(1, 0)] }],
  } as unknown as ITimed["staging"];
  const standing = (number: number, holder: number, place: readonly number[], values: Float64Array): IAutoMovieResolvedPieces => ({
    body: number, interval: LIFE, holder, place: standCurve("place", place, LIFE), attitude: standCurve("attitude", [0, 0, 0, 1], LIFE),
    coordinates: Array.from(values, () => null), still: values,
  });
  const trunk: IAutoMovieResolvedPieces = { ...standing(0, -1, [0, 0.8 * scale, 0], still), place: lineCurve("place", 0, 1, [0, 0.8 * scale, 0], [speed * scale, 0.8 * scale, 0]) };
  const pieces: readonly IAutoMovieResolvedPieces[] = [trunk, standing(1, 0, [0.1 * scale, 0.05 * scale, 0], new Float64Array(0))];
  const departing: IDeparting = {
    body: 0, interval: LIFE, coordinates: [numberOf("shoulder", "z")], root: true, holder: -1, tied: [linkOf("foot")],
    follow: [numberOf("hip", "x"), numberOf("hip", "y"), numberOf("hip", "z"), numberOf("knee", "x"), numberOf("ankle", "x"), numberOf("ankle", "y"), numberOf("ankle", "z")],
  };
  const first: Int32Array = Int32Array.of(0, own.links.length);
  const poses = prepareWayPoses({ passes: bindPasses(), staging }, pieces, first);
  return {
    ways: prepareDeparture(staging, pieces, departing, first, poses.at), linkOf, load: own.links.length,
    size: 7 * (own.links.length + 1), count: () => sweeps, staging, pieces, first, departing,
  };
}

test("a moving trunk carries the load but leaves the foot where the search placed it", () => {
  const { ways, linkOf, load, size, staging, pieces, first, departing } = climb(0.6);
  const rig = staging.bodies[0]!.rig;
  const curves = [0, 0.03, -0.05, 0.06].map((peak) => knotCurve("scalar", [
    { second: 0, value: [0], rate: [0] },
    { second: 0.5, value: [peak], rate: [0] },
    { second: 1, value: [0], rate: [0] },
  ]));
  const { tolerance } = staging.staging;
  const held = followDeparture(rig, departing, curves, ways.followed, tolerance);
  assert.ok(held);
  assert.equal(held.length, 7);
  const [joints, root] = writeDeparture(rig, departing, curves, held);
  const [trunk, carried] = pieces;
  const written = {
    ...trunk!,
    place: addCurves(trunk!.place!, root!.place!),
    coordinates: joints!.coordinates.map((curve, at) => curve &&
      addCurves(standCurve("scalar", [trunk!.still[at]!], LIFE), curve)),
  };
  const read = prepareWayPoses({ passes: bindPasses(), staging }, [written, carried!], first);
  for (const second of [0, 0.125, 0.37, 0.5, 0.75, 0.93, 1]) {
    const shifted = Float64Array.from(curves, (curve) => readKnot(curve, second, "right").value[0]!);
    const expected = new Float64Array(size);
    assert.ok(ways.pose(second, shifted, expected));
    const actual = read.at(second)!.places;
    for (const link of [0, linkOf("foot"), load]) {
      const point = { x: 0.1, y: 0.2, z: 0.05 };
      const at = (places: Float64Array) => AutoMovieGeometryRigidTransform.preparePoint(frameOfLink(places, link))(point);
      assert.ok(AutoMovieGeometryVector3.distance(at(actual), at(expected)) <= tolerance.distance);
    }
    if (second === 0 || second === 1)
      for (const curve of held) {
        const { value, rate } = readKnot(curve, second, second === 0 ? "right" : "left");
        assert.ok(Math.abs(value[0]!) <= 1e-10 && Math.abs(rate[0]!) <= 1e-10);
      }
  }
  assert.equal(followDeparture(rig, departing, curves, () => null, tolerance), null);
  assert.deepEqual(followDeparture(rig, { ...departing, follow: [] }, curves, () => assert.fail(), tolerance), []);
});

test("the way keeps only the scheduled poses until the last consumer and their carriers", () => {
  const { pieces, staging, first } = climb();
  const posed = prepareWayPoses({ passes: bindPasses(), staging }, pieces, first, {
    bodies: new Set([1]), seconds: [[0, 0.5], [0.5, 1]],
  });
  const initial = posed.at(0);
  const middle = posed.at(0.5);
  assert.deepEqual(middle!.pose.bodies.map(({ body }) => body).sort(), [0, 1]);
  assert.equal(posed.at(0), initial);
  posed.finish(0);
  assert.notEqual(posed.at(0), initial);
  assert.equal(posed.at(0.5), middle);
  posed.finish(1);
  assert.notEqual(posed.at(0.5), middle);
  const only = prepareWayPoses({ passes: bindPasses(), staging }, pieces, first, {
    bodies: new Set([0]), seconds: [[0]],
  });
  assert.deepEqual(only.at(0)!.pose.bodies.map(({ body }) => body), [0]);
  assert.notEqual(only.at(0), only.at(-0));
  const extra = only.at(0.3);
  assert.equal(only.at(0.3), extra);
  only.at(0.4);
  assert.notEqual(only.at(0.3), extra);
  const failure = stagingFinding({
    kind: "missing", segments: [], value: null, expected: "A holder", reason: "No frame", fix: "Give the holder a frame",
  });
  const broken = prepareWayPoses({
    staging,
    passes: { ...bindPasses(), sweepTree: () => ({ success: false, value: null, errors: [failure] }) },
  }, pieces, first, { bodies: new Set([1]), seconds: [[0, 0.5], [0.5]] });
  assert.equal(broken.at(0.5), null);
  broken.finish(0);
  assert.equal(broken.at(0.5), null);
  assert.deepEqual(broken.findings, [failure]);
});

test("a point leans as the poses beside it show, with what follows, what is carried and what is held", (): void => {
  const { ways, linkOf, load, size } = climb();
  const STEP: number = 1e-4;
  const POINT: IAutoMovieVector3 = { x: 0.03, y: -0.2, z: 0.05 };
  const placeAt = (link: number, departures: Float64Array): IAutoMovieVector3 => {
    const places: Float64Array = new Float64Array(size);
    assert.ok(ways.pose(SECOND, departures, places));
    return AutoMovieGeometryRigidTransform.preparePoint(frameOfLink(places, link))(POINT);
  };
  // Beside the way the leg may fold in more than one way, so there its knee is not asked.
  for (const [departures, links] of [
    [Float64Array.of(0, 0, 0, 0), ["thigh", "shank", "foot", "arm", "hand"]],
    [Float64Array.of(0.4, 0.03, -0.05, 0.06), ["trunk", "foot", "arm", "hand"]],
  ] as const) {
    for (const [name, link] of [...links.map((id) => [id, linkOf(id)] as const), ["load", load] as const]) {
      const leans: Float64Array = new Float64Array(12);
      ways.lean(SECOND, departures, link, placeAt(link, departures), leans);
      for (let freedom: number = 0; freedom < 4; ++freedom) {
        const [before, after] = [-STEP, STEP].map((step) => placeAt(link, departures.map((one, at) => (at === freedom ? one + step : one)))) as [IAutoMovieVector3, IAutoMovieVector3];
        const { x, y, z }: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.subtract(after, before), 1 / (2 * STEP));
        const off: number = AutoMovieGeometryVector3.distance({ x, y, z }, { x: leans[3 * freedom]!, y: leans[3 * freedom + 1]!, z: leans[3 * freedom + 2]! });
        assert.ok(off <= 1e-4, `${name}, freedom ${freedom}: ${leans.slice(3 * freedom, 3 * freedom + 3)} is not ${[x, y, z]}`);
      }
    }
  }
});

test("neither the order of the poses nor the array that states them changes how one stands or leans", (): void => {
  // A search writes every departure into the same numbers.
  const shared: Float64Array = new Float64Array(4);
  const { kept, fresh } = readEveryOrder(
    () => {
      const { ways, linkOf, load, size } = climb(0.6);
      return ({ second, departures, link }) => {
        shared.set(departures);
        const out: Float64Array = new Float64Array(link === null ? size : 12);
        if (link === null) assert.ok(ways.pose(second, shared, out));
        else ways.lean(second, shared, link === "load" ? load : linkOf(link), { x: 0, y: 1, z: 0 }, out);
        return out;
      };
    },
    [0.25, SECOND].flatMap((second) => [[0, 0, 0, 0], [0.4, 0.03, -0.05, 0.06]].flatMap((departures) =>
      [null, "hand", "load"].map((link) => ({ second, departures, link })))),
  );
  assert.deepEqual(kept, fresh);
});

test("how many points of a pose lean is read from its own columns", (): void => {
  const { ways, linkOf, load, size, count } = climb();
  const leans: Float64Array = new Float64Array(12);
  const point: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  assert.ok(ways.pose(SECOND, new Float64Array(4), new Float64Array(size)));
  const way: number = count();
  for (const link of [linkOf("hand"), load, linkOf("thigh")]) ways.lean(SECOND, new Float64Array(4), link, point, leans);
  assert.equal(count(), way + 1, "the way itself has no columns yet");
  // A pose beside the way was led back with its columns, so nothing is placed for how it leans.
  const beside: Float64Array = Float64Array.of(0.4, 0.03, -0.05, 0.06);
  assert.ok(ways.pose(SECOND, beside, new Float64Array(size)));
  const led: number = count();
  for (const link of [linkOf("hand"), load]) ways.lean(SECOND, beside, link, point, leans);
  assert.equal(count(), led);
});

test("leading back a held link scales identically on miniature and giant rigs", (): void => {
  for (const scale of [1e-4, 1e3]) {
    const { ways, linkOf, size, staging } = climb(0, scale);
    const { tolerance } = staging.staging;
    const departures: Float64Array = Float64Array.of(0.4, 0.03 * scale, -0.05 * scale, 0.06 * scale);
    const base: Float64Array = new Float64Array(size);
    const moved: Float64Array = new Float64Array(size);
    assert.ok(ways.pose(SECOND, new Float64Array(4), base), `scale ${scale}: base pose`);
    assert.ok(ways.pose(SECOND, departures, moved), `scale ${scale}: led-back pose`);
    const foot: number = linkOf("foot");
    const drift: number = AutoMovieGeometryVector3.distance(
      frameOfLink(base, foot).position,
      frameOfLink(moved, foot).position,
    );
    assert.ok(drift <= tolerance.distance, `scale ${scale}: foot drifted by ${drift} m > ${tolerance.distance} m`);

    const step: number = 1e-4;
    const point: IAutoMovieVector3 = { x: 0.03 * scale, y: -0.2 * scale, z: 0.05 * scale };
    const placeAt = (link: number, values: Float64Array): IAutoMovieVector3 => {
      const places: Float64Array = new Float64Array(size);
      assert.ok(ways.pose(SECOND, values, places));
      return AutoMovieGeometryRigidTransform.preparePoint(frameOfLink(places, link))(point);
    };
    const hand: number = linkOf("hand");
    const leans: Float64Array = new Float64Array(12);
    ways.lean(SECOND, departures, hand, placeAt(hand, departures), leans);
    for (let freedom: number = 0; freedom < 4; ++freedom) {
      const delta: number = freedom === 0 ? step : step * scale;
      const [before, after] = [-delta, delta].map((shift) =>
        placeAt(hand, departures.map((one, at) => (at === freedom ? one + shift : one))),
      ) as [IAutoMovieVector3, IAutoMovieVector3];
      const expected: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(
        AutoMovieGeometryVector3.subtract(after, before),
        1 / (2 * delta),
      );
      const actual: IAutoMovieVector3 = {
        x: leans[3 * freedom]!,
        y: leans[3 * freedom + 1]!,
        z: leans[3 * freedom + 2]!,
      };
      const limit: number = freedom === 0 ? 1e-4 * scale : 1e-4;
      const off: number = AutoMovieGeometryVector3.distance(expected, actual);
      assert.ok(off <= limit, `scale ${scale}, freedom ${freedom}: off by ${off} > ${limit}`);
    }
  }
});
