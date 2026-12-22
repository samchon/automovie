import { qclose, vclose } from "@automovie/config";
import {
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import type {
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import { preparePerformanceReader } from "../performance/preparePerformanceReader";
import type { IRig } from "../performance/retainedRigs";
import { pairedReleases } from "./pairedReleases";

const ORIGIN: Frame = { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() };
const SPHERE = { radius: 0.125, centre: { x: 0, y: 0, z: 0.25 } };
const about = (axis: Vector, degrees: number): Frame["rotation"] => Q.prepareAxisAngle(axis)(degrees);
const Z: Vector = { x: 0, y: 0, z: 1 };
/** The attitude in which the ball is really thrown. The catches were placed for the identity. */
const PLAYED: Frame["rotation"] = about({ x: 0, y: 1, z: 0 }, 30);

const SIDES = [["left", -1], ["right", 1]] as const;

/** The posed hands stand ten micrometres farther out than the arms are to hold them, as a solve may leave them. */
const BONES = K.indexResolvedBones(SIDES.flatMap(([side, x]) => {
  const rotation = about(Z, 90 * x);
  return [
    { bone: `${side}LowerArm`, localRotation: rotation, worldRotation: rotation, worldPosition: { x, y: 1, z: 0 } } as const,
    { bone: `${side}Hand`, localRotation: rotation, worldRotation: rotation,
      worldPosition: { x: x * (SPHERE.radius + 1e-5), y: 1, z: 0 } } as const,
  ];
}));
const RIG: IRig = { parents: new Map(), sites: new Map([
  ["palmLeft", { bone: "leftHand", frame: ORIGIN }], ["palmRight", { bone: "rightHand", frame: ORIGIN }],
]) };

/** One who catches the ball of another in both palms and throws it on, half a second and more later. */
function pass(performer: string, from: string, thrown: number): { humans: IHumanAction[]; arms: IGoalTrack[] } {
  const entry: number = thrown + 0.625, time: number = thrown + 1;
  const row = { performer, action: "pass", overlay: null, entry, instants: [{ name: "go", filmSecond: time }] };
  const stages = [thrown + 0.75, time].map((start) => ({ start, end: start }));
  return {
    humans: [{ row: { ...row, action: "catch", entry: thrown }, parts: [], intercept: {
      performer, action: "catch", start: thrown, clock: { approach: 0.5, caught: thrown + 0.5, secured: entry },
      part: { props: { prop: "ball", receiver: { type: "palms" } } },
      release: { action: "throw", event: { id: from, actor: from, filmSecond: thrown },
        launch: { rotation: Q.identity(), sphere: SPHERE } },
    } }, { row, parts: [{ type: "custodyLaunch", props: { prop: "ball", time: "go", holding: true, sides: ["left", "right"] } }] },
    ] as unknown as IHumanAction[],
    arms: ["leftArm", "rightArm"].map((limb) => ({
      performer, action: "pass", start: entry, limb, freeArm: { stages },
    })) as unknown as IGoalTrack[],
  };
}

/**
 * Two people who walk along z with the ball between their palms, its centre at a height of one metre.
 *
 * @param gap How far each palm is to stay from the ball, in metres.
 * @param turned By how many degrees the grip is turned about the normal of the palm at a second.
 * @param reach How firmly the arms hold their places.
 */
function read(gap: number = 0, turned: (second: number) => number = () => 0, reach: Reader.ILimb["reach"] = "exact"): Reader {
  return preparePerformanceReader({
    actions: [], cues: [], interactions: [], contacts: [], events: [], simulations: [], custody: [],
  }, { start: 0, end: 6 }, ({ filmSecond }) => ({ success: true, value: {
    filmSecond, shapes: [], inHand: [], effects: [], groupContacts: [], flights: [],
    performers: ["b", "c"].map((id): Reader.ISubject => ({
      id, root: { position: { x: 0, y: 0, z: filmSecond }, rotation: Q.identity() }, bones: BONES,
      motion: null, placement: null, frames: [], clinical: null, polygon: null, velocity: null,
      angularVelocity: null, travel: [], layers: [], coverage: null, surfaces: [], bindings: [],
      limbs: SIDES.map(([side, x]): Reader.ILimb => {
        const goal: Frame = { position: { x: x * (SPHERE.radius + gap), y: 1, z: filmSecond },
          rotation: Q.multiply(about(Z, 90 * x), about({ x: 0, y: 1, z: 0 }, turned(filmSecond))) };
        return { limb: `${side}Arm`, action: "pass", reach, branch: 0, swivel: 0, twist: null, requested: goal,
          actual: { ...goal, position: { ...goal.position, x: x * (SPHERE.radius + 1e-5) } },
          positionErrorMetres: 1e-5, orientationErrorDegrees: 0, contacts: [], limits: [] };
      }),
    })),
  } }), undefined, undefined, undefined, new Map([["b", RIG], ["c", RIG]]));
}
const READER: Reader = read();

const FIRST = { row: { performer: "a" } as Reader.IAction, prop: "ball", time: 2, frame: { ...ORIGIN, rotation: PLAYED } };

describe("pairedReleases", () => {
  it("keeps the attitude of the played throw through every pass, in whatever order the actions stand", () => {
    const first = pass("b", "a", 2), second = pass("c", "b", 3);
    const result = pairedReleases([...second.humans, ...first.humans], READER, [...second.arms, ...first.arms], [FIRST]);
    assert.ok(result.success);
    assert.deepEqual([...result.value].map(([event, { time }]) => [event, time]), [["a", 3], ["b", 4]]);
    for (const { frame, marks, time } of result.value.values()) {
      assert.deepEqual(marks.map((mark) => mark.time), [time - 0.25, time]);
      assert.deepEqual(frame, marks[1]!.ball);
      for (const mark of marks) {
        assert.ok(qclose(mark.ball.rotation, PLAYED, 1e-12));
        // The palms close on the centre of the ball, not on its origin.
        assert.ok(vclose(Rigid.preparePoint(mark.ball)(SPHERE.centre), { x: 0, y: 1, z: mark.time }, 1e-12));
      }
    }
  });

  it("measures the grip where the arms are to hold it, to the rounding of the numbers and no farther", () => {
    const { humans, arms } = pass("b", "a", 2);
    const kind = (reader: Reader): string | null => {
      const result = pairedReleases(humans, reader, arms, [FIRST]);
      return result.success ? null : result.errors[0]!.kind;
    };
    assert.equal(kind(read(1e-9)), null);
    // A tenth of a micrometre already is a gap, and a grip that turns is another grip.
    for (const gap of [1e-7, 1e-3, -1e-3]) assert.equal(kind(read(gap)), "reach");
    for (const degrees of [1e-5, 1, 5]) assert.equal(kind(read(0, (second) => second < 3 ? 0 : degrees)), "reach");
    // The same turn at both instants is one grip.
    assert.equal(kind(read(0, () => 5)), null);
    for (const reach of ["along", "toward"] as const) assert.equal(kind(read(0, () => 0, reach)), "reference");
  });

  it("refuses a ball that no release of this performance has thrown", () => {
    const { humans, arms } = pass("b", "a", 2);
    for (const played of [[], [{ ...FIRST, time: 2.5 }], [{ ...FIRST, prop: "disc" }]]) {
      const result = pairedReleases(humans, READER, arms, played);
      assert.ok(!result.success);
      assert.equal(result.errors[0]!.kind, "reference");
    }
  });
});
