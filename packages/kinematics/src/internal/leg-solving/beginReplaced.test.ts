import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPieces,
  IAutoMovieRig,
  IAutoMovieRigidTransform,
  IAutoMovieStagedCurve,
  IAutoMovieStagedSamplePresent,
  IAutoMovieStagingBody,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { lineCurve } from "../curve-writing/lineCurve";
import { standCurve } from "../curve-writing/standCurve";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { createReachRig } from "../test/trial/createReachRig";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { timeStaging } from "../test/trial/timeStaging";
import type { IPasses } from "./IPasses";
import type { IReplaced } from "./IReplaced";
import { beginReplaced } from "./beginReplaced";

/** The change lies at 1 s and the body begins at 0 s. */
const LIFE = { start: 0, end: 1 };
/** Degrees per second about +Y at the change. */
const SPIN: number = 90;
const TURN: number = (SPIN * Math.PI) / 180;
const half = (z: number): IAutoMovieRigidTransform => ({ position: { x: 0, y: 0, z }, rotation: TRIAL_ORIGIN.rotation });

/** A bar of 0.4 m that divides into two equal cubes. */
const BAR: IAutoMovieRig = createBlockRig({
  id: "bar", half: { x: 0.1, y: 0.1, z: 0.2 }, mass: 4, sites: [{ id: "front", frame: half(0.1) }, { id: "back", frame: half(-0.1) }],
});
const CUBE: IAutoMovieRig = createBlockRig({ id: "cube", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 2, sites: [] });

/** An attitude that is at rest first and turns by `SPIN` in the axes of the world at 1 s. */
function turning(): IAutoMovieStagedCurve {
  const coefficients: Float64Array = new Float64Array(16);
  [[0, 0, 0], [0, 0, TURN / 2], [0, 0, 0], [1, 1, 0]].forEach(([from, to, rate], component): void => {
    AutoMovieGeometryCubicPieceOperations.writeCubicPiece(coefficients, 4 * component, 1, from!, 0, to!, rate!);
  });
  return { kind: "attitude", width: 4, times: Float64Array.of(0, 1), coefficients };
}

/** Replace the first body by the others, each at a frame of it, and give what was told beside it. */
function replace(
  old: IAutoMovieRig,
  begins: readonly { readonly id: string; readonly rig: IAutoMovieRig; readonly at?: string }[],
  moves: Partial<IAutoMovieResolvedPieces> = {},
): { readonly begun: IReplaced; readonly told: readonly IPasses.IFinding[]; readonly weighed: readonly number[] } {
  const timed = timeStaging({
    ...TRIAL_SETTING, id: "breaks", end: atMoment("end"),
    bodies: [placeBody("old", old), ...begins.map(({ id, rig }): IAutoMovieStagingBody => ({ id, rig }))],
    statements: [
      momentAt("change", 1), momentAt("end", 2),
      { type: "replace", id: "change2", at: atMoment("change"), ends: ["old"], begins: begins.map(({ id, at }) => ({ body: id, at: onBody("old", at) })) },
    ],
  });
  const count: number = timed.staging.bodies[0]!.rig.coordinates.length;
  const told: IPasses.IFinding[] = [];
  const weighed: number[] = [];
  const begun: IReplaced = beginReplaced(
    { ...timed, passes: {
      ...timed.passes, tell: (finding) => told.push(finding),
      sweepTree(request) {
        if (request.want.mass) {
          assert.equal(request.want.mass, "actionInertia");
          if (request.pose.body !== 0) assert.equal(request.want.velocities, true);
          weighed.push(request.pose.body);
        }
        return timed.passes.sweepTree(request);
      },
    } },
    [{
      body: 0, interval: LIFE, holder: -1, place: lineCurve("place", 0, 1, [0, 1, 0], [1, 1, 0]), attitude: standCurve("attitude", [0, 0, 0, 1], LIFE),
      coordinates: Array.from({ length: count }, () => null), still: new Float64Array(count), ...moves,
    }],
    timed.staging.statements.findIndex(({ statement }) => statement.type === "replace"),
  );
  return { begun, told, weighed };
}
function sampleAt({ state }: IReplaced, index: number): IAutoMovieStagedSamplePresent {
  const { sample } = state.bodies[index]!;
  assert.equal(sample.type, "present");
  return sample as IAutoMovieStagedSamplePresent;
}

describe("Bodies that take the place of another one", (): void => {
  const { distance, angle } = TRIAL_SETTING.tolerance;

  test("each piece goes on with the speed that its place had", (): void => {
    const { begun, told, weighed } = replace(BAR, [{ id: "front", rig: CUBE, at: "front" }, { id: "back", rig: CUBE, at: "back" }], { attitude: turning() });
    assert.deepEqual(weighed, [1, 2, 0]);
    assert.deepEqual(told, []);
    assert.deepEqual([Array.from(begun.bodies), begun.state.bodies.map(({ id, held }) => [id, held])], [[-1, 0, 1], [["front", null], ["back", null]]]);
    [0.1, -0.1].forEach((z, index) => {
      const { frames, velocities } = sampleAt(begun, index);
      // The bar passes the axes of the world just then.
      near(frames[0]!, 1, distance, "the place across");
      near(frames[2]!, z, distance, "the place along");
      near(velocities![0]!, 1 + TURN * z, distance, "v + w x r");
      near(velocities![4]!, SPIN, angle, "the turning speed");
    });
  });

  test("a piece that is missing is told with its mass, and the others begin", (): void => {
    const { begun, told } = replace(BAR, [{ id: "front", rig: CUBE, at: "front" }]);
    assert.equal(begun.state.bodies.length, 1);
    assert.ok(told.every(({ kind }) => kind === "missed"));
    near(told[0]!.value as number, 2, 0.002, "kilograms without a piece");
    assert.deepEqual(told[0]!.segments, ["statements", 2]);
  });

  test("another form of the same body goes on in its pose", (): void => {
    const arm: IAutoMovieRig = createReachRig("arm", ["y", "x"], 1, 0);
    // The second hinge has another name in the new form, so it begins at rest.
    const worn: IAutoMovieRig = { ...arm, id: "worn", joints: arm.joints!.map((joint) => (joint.id === "h1" ? { ...joint, id: "knee" } : joint)) };
    const { begun, told, weighed } = replace(arm, [{ id: "worn", rig: worn }], { coordinates: [lineCurve("scalar", 0, 1, [0], [30]), null], still: Float64Array.of(0, 45) });
    assert.deepEqual(weighed, []);
    const { values, rates } = sampleAt(begun, 0);
    near(values[0]!, 30, angle, "the value");
    near(rates![0]!, 30, angle, "the rate");
    assert.deepEqual([values[1], rates![1]], [0, 0]);
    // Nobody states the masses of this arm, so nothing can be compared.
    assert.deepEqual(told.map(({ kind, severity }) => [kind, severity]), [["missing", "warning"]]);
  });

  test("a value that the new rig does not reach becomes the nearest one", (): void => {
    const arm: IAutoMovieRig = createReachRig("arm", ["y"], 1, 0);
    const stiff: IAutoMovieRig = {
      ...arm, id: "stiff",
      joints: arm.joints!.map((joint) => (joint.motion.type === "axes" ? { ...joint, motion: { ...joint.motion, axes: joint.motion.axes.map((axis) => ({ ...axis, range: { least: -20, most: 20 } })) } } : joint)),
    };
    const { begun, told } = replace(arm, [{ id: "stiff", rig: stiff }], { still: Float64Array.of(30) });
    assert.deepEqual(Array.from(sampleAt(begun, 0).values), [20]);
    assert.deepEqual(told.map(({ kind, segments }) => [kind, segments.slice(2)]), [["range", ["begins", 0, "body"]], ["missing", []]]);
  });

  test("a part that swung in the old body and is stiff in the new one loses its momentum", (): void => {
    const arm: IAutoMovieRig = createReachRig("arm", ["y"], 1, 0);
    const heavy = (rig: IAutoMovieRig): IAutoMovieRig => ({
      ...rig,
      links: rig.links.map((link) => ({ ...link, mass: { mass: 1, centre: { x: 0, y: 0, z: 0.5 }, moments: { x: 0.1, y: 0.1, z: 0.1 }, products: { x: 0, y: 0, z: 0 } } })),
    });
    const frozen: IAutoMovieRig = { ...heavy(arm), id: "frozen", joints: arm.joints!.map((joint) => ({ ...joint, id: "weld" })) };
    // It passes its rest just then, so both have one shape and only the speed differs.
    const { told } = replace(heavy(arm), [{ id: "frozen", rig: frozen }], { coordinates: [lineCurve("scalar", 0, 1, [-SPIN], [0])] });
    assert.deepEqual(told.map(({ kind }) => kind), ["missed", "missed"]);
    // One of two equal masses moved at half a metre from the hinge.
    near(told[0]!.value as number, (TURN * 0.5) / 2, distance, "the speed of the common centre");
  });
});
