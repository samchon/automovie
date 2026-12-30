import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { AutoMovieCompilerSide, IAutoMovieQuaternion, IAutoMovieResolvedPieces, IAutoMovieRig, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { standCurve } from "../curve-writing/standCurve";
import type { ITimed } from "../leg-solving/ITimed";
import type { IMassGroup } from "../mass-leading/IMassGroup";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createBarLink } from "../test/trial/createBarLink";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { placeGround } from "../test/trial/placeGround";
import { spanOf } from "../test/trial/spanOf";
import { turnBy } from "../test/trial/turnBy";
import { withTimed } from "../test/trial/withTimed";
import type { ITurn } from "./ITurn";
import type { BearsTurn } from "./BearsTurn";
import { turnRoot } from "./turnRoot";

/** A trunk of one metre over a foot, on a hinge or as one stiff thing, times a size. */
const createTop = (size: number, axis: "x" | "y", isJointed: boolean): IAutoMovieRig => {
  const bar = (id: string, from: number, to: number) => createBarLink({
    id, from: { x: 0, y: from * size, z: 0 }, to: { x: 0, y: to * size, z: 0 }, radius: 0.1 * size, material: "surface", mass: 40 * size ** 3, centre: 0.5, gyration: 0.3,
  });
  return {
    type: "rig", id: "top",
    materials: [{ id: "surface", friction: 0.6, restitution: 0, compliance: 0, damping: 0 }],
    links: isJointed ? [bar("trunk", 0, 1), bar("foot", -0.3, 0)] : [bar("trunk", -0.3, 1)],
    joints: isJointed
      ? [{
          id: "hip", parent: "trunk", child: "foot", frame: TRIAL_ORIGIN,
          motion: { type: "axes", axes: [{ id: "turn", motion: "turn", direction: { x: axis === "x" ? 1 : 0, y: axis === "y" ? 1 : 0, z: 0 }, range: { least: -90, most: 90 }, rest: 0 }] },
        }]
      : [],
    sites: [{
      id: "sole", material: "surface", surface: { type: "patch", outline: [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => ({ x: 0.1 * size * x!, z: 0.1 * size * z! })) },
      on: { type: "link", id: isJointed ? "foot" : "trunk", frame: { position: { x: 0, y: -0.3 * size, z: 0 }, rotation: turnBy("x", 180) } },
    }],
  };
};

/**
 * Read how a top turns that stands, flies for some seconds and stands again, where the movement so far knows no more than
 * both attitudes, beside how the root is turned in that movement.
 *
 * @param stated A second before the leave at which a goal states how the root is turned.
 * @param isCut Whether what comes behind the leave belongs to a later step.
 * @param bearsFrom The second from which the contacts can turn it, or `null` for never.
 */
function spin(props: {
  readonly size: number; readonly axis: "x" | "y"; readonly angle: number; readonly flight: number;
  readonly turns?: number;
  readonly preferred?: boolean;
  readonly bearing?: BearsTurn;
  readonly isJointed?: boolean; readonly stated?: number; readonly isCut?: boolean; readonly bearsFrom?: number | null;
}, work: (read: (second: number, side: AutoMovieCompilerSide) => ITurn) => void): void {
  const { size, axis, angle, flight, isJointed = true, stated, isCut = false, bearsFrom = 0 } = props;
  const [leave, land, end]: readonly number[] = [1, 1 + flight, 2 + flight];
  const open = { type: "open" } as const;
  withTimed({
    ...TRIAL_SETTING, id: "spin", end: atMoment("end"),
    bodies: [placeGround(), placeBody("top", createTop(size, axis, isJointed), { place: { ...TRIAL_ORIGIN, position: { x: 0, y: 0.3 * size, z: 0 } } })],
    statements: [
      momentAt("begin", 0), ...(stated === undefined ? [] : [momentAt("stated", stated)]), momentAt("leave", leave!),
      props.preferred
        ? { type: "instant", id: "land", bounds: [{ after: atMoment("leave"), least: 0, prefers: flight }] }
        : momentAt("land", land!),
      momentAt("end", end!),
      ...(props.turns === undefined ? [] : [{
        type: "goal" as const, id: "turns", when: { type: "moment" as const, at: atMoment("land") },
        approach: { from: atMoment("leave") },
        aim: {
          type: "frame" as const, in: TRIAL_WORLD, frame: onBody("top"),
          hold: { x: open, y: open, z: open, turnX: open, turnY: { type: "held" as const, value: 0 }, turnZ: open },
          turns: { axis: { x: 0, y: 1, z: 0 }, count: props.turns },
        },
      }]),
      meetAt("stands", spanOf(atMoment("begin"), atMoment("leave")), onBody("ground", "floor"), onBody("top", "sole")),
      meetAt("lands", spanOf(atMoment("land"), atMoment("end")), onBody("ground", "floor"), onBody("top", "sole")),
      ...(stated === undefined
        ? []
        : [{ type: "goal" as const, id: "faces", when: { type: "moment" as const, at: atMoment("stated") }, aim: { type: "frame" as const, in: TRIAL_WORLD, frame: onBody("top"), hold: { x: open, y: open, z: open } } }]),
    ],
  }, (timed: ITimed): void => {
    if (props.turns !== undefined) {
      const goal = timed.staging.statements.find(({ statement }) => statement.id === "turns")!;
      assert.equal(timed.schedule.seconds[goal.from], land);
    }
    const { x, y, z, w }: IAutoMovieQuaternion = turnBy(axis, angle);
    const coefficients = new Float64Array(3 * 16);
    [[0, 0, 0, 1], [0, 0, 0, 1], [x, y, z, w]].forEach((from, piece) => from.forEach((value, part) => {
      coefficients[16 * piece + 4 * part] = value;
    }));
    [x, y, z, w - 1].forEach((way, part) => { coefficients[16 + 4 * part + 1] = way / flight; });
    const interval = { start: 0, end: end! };
    const own: IAutoMovieResolvedPieces = {
      body: 1, interval, holder: -1, place: standCurve("place", [0, 0.3 * size, 0], interval),
      attitude: { kind: "attitude", width: 4, times: Float64Array.of(0, leave!, land!, end!), coefficients },
      coordinates: isJointed ? [null] : [], still: new Float64Array(isJointed ? 1 : 0),
    };
    const contactOf = (id: string): IMassGroup.IPhase["contacts"][number] => ({
      moves: null,
      at: {
        relation: timed.staging.statements.findIndex(({ statement }) => statement.id === id), normal: { x: 0, y: 1, z: 0 }, friction: 0.6, most: null, share: null, force: null, habit: null, pull: null,
        corners: [{ x: 0, y: 0, z: 0 }],
      },
    });
    const phaseAt = (from: number, to: number, contact: string | null): IMassGroup.IPhase => ({
      phase: timed.schedule.phases.findIndex((one) => one.interval.start <= from && to <= one.interval.end), interval: { start: from, end: to },
      bodies: [1], burdens: [], contacts: contact === null ? [] : [contactOf(contact)],
    });
    const turned = turnRoot(timed, [own], {
      body: 1, isLed: true, isAhead: false, until: isCut ? leave! : end!,
      phases: [
        ...(stated === undefined ? [phaseAt(0, leave!, "stands")] : [phaseAt(0, stated, "stands"), phaseAt(stated, leave!, "stands")]),
        phaseAt(leave!, land!, null), phaseAt(land!, end!, "lands"),
      ],
    }, () => false, props.bearing ?? ((_, second) => bearsFrom !== null && second >= bearsFrom));
    assert.ok(turned.success, turned.success ? "" : JSON.stringify(turned.errors));
    const NONE: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    work((second, side) => turned.value.read(second, side, {
      rotation: second <= leave! ? TRIAL_ORIGIN.rotation : { x, y, z, w }, angular: NONE,
    }));
  });
}

/** Degrees between two attitudes. */
const apart = (one: IAutoMovieQuaternion, other: IAutoMovieQuaternion): number => {
  const { x, y, z, w } = AutoMovieGeometryQuaternion.multiply(one, AutoMovieGeometryQuaternion.inverse(other));
  return (2 * Math.atan2(Math.hypot(x, y, z), Math.abs(w)) * 180) / Math.PI;
};

test.each([
  { name: "a person that turns about", size: 1, axis: "y" as const, angle: 90, flight: 0.4 },
  { name: "a small machine that tips over", size: 0.1, axis: "x" as const, angle: -40, flight: 0.1 },
  { name: "a large one that turns slowly", size: 6, axis: "y" as const, angle: -60, flight: 1.2 },
])("$name has the turning speed of its flight before it leaves and still when it lands", ({ size, axis, angle, flight }): void => {
  spin({ size, axis, angle, flight }, (read) => {
    const speed: number = angle / flight;
    const land: number = 1 + flight;
    for (const [edge, attitude] of [[1, TRIAL_ORIGIN.rotation], [land, turnBy(axis, angle)]] as const) {
      const [left, right] = (["left", "right"] as const).map((side) => read(edge, side));
      near(left!.angular[axis], speed, 0.01 * Math.abs(speed), `speed before ${edge} s`);
      near(right!.angular[axis], left!.angular[axis], 0.001 * Math.abs(speed), `speed behind ${edge} s`);
      near(apart(left!.rotation, attitude), 0, 0.01, `attitude at ${edge} s`);
      near(apart(right!.rotation, attitude), 0, 0.01, `attitude at ${edge} s`);
    }
    // It is wound up in half the time of the flight: far from the edge it stands as before, and it goes back a little.
    const [before, wound] = [read(1 - flight / 2, "left"), read(1 - flight / 6, "left")];
    near(apart(before.rotation, TRIAL_ORIGIN.rotation), 0, 1e-9, "attitude before the windup");
    near(AutoMovieGeometryVector3.length(before.angular), 0, 1e-9, "speed before the windup");
    near(apart(wound.rotation, TRIAL_ORIGIN.rotation), (Math.abs(angle) / 2) * (16 / 81), 0.01, "windup");
    assert.ok(2 * Math.sign(angle) * wound.rotation[axis] < 0, "it winds up against its turn");
    // Its speed is the rate of its attitude.
    for (const second of [1 - flight / 3, 1 - flight / 12, land + flight / 5]) {
      const step: number = flight / 1000;
      const turn = AutoMovieGeometryQuaternion.multiply(read(second + step, "left").rotation, AutoMovieGeometryQuaternion.inverse(read(second - step, "left").rotation));
      near((2 * turn[axis] * Math.sign(turn.w) * 180) / Math.PI / (2 * step), read(second, "left").angular[axis], 0.001 * Math.abs(speed), `rate at ${second} s`);
    }
  });
});

for (const preferred of [false, true])
  test.each([-1, 0, 1])(`a signed turn keeps its quarter and landing rates on a ${preferred ? "preferred" : "fixed"} clock (%i)`, (turns) => {
    const flight = 0.4;
    spin({ size: 1, axis: "y", angle: 0, flight, turns, preferred }, (read) => {
      const speed = 360 * turns / flight;
      for (const fraction of [1, 0.25, 0, 0.75])
        for (const side of ["left", "right"] as const) {
          const at = read(1 + fraction * flight, side);
          near(apart(at.rotation, turnBy("y", 360 * turns * fraction)), 0, 0.01, "turn on its clock");
          near(at.angular.y, speed, turns === 0 ? 1e-9 : 0.01 * Math.abs(speed), "signed angular speed");
        }
    });
  });

test("a step that ends at the leave winds the turn of the flight up that the next one finishes", (): void => {
  spin({ size: 1, axis: "y", angle: 90, flight: 0.4, isCut: true }, (read) => near(read(1, "left").angular.y, 225, 2, "speed before the leave"));
});

test("a goal that states how a root is turned before a leave leaves the windup the time behind it", (): void => {
  spin({ size: 1, axis: "y", angle: 90, flight: 0.4, stated: 0.9 }, (read) => {
    for (const second of [0.82, 0.86, 0.9]) near(apart(read(second, "left").rotation, TRIAL_ORIGIN.rotation), 0, 1e-9, `attitude at ${second} s`);
    near(read(1, "left").angular.y, 225, 2, "speed before the leave");
  });
});

test("a windup waits until its contacts can turn the body, and keeps its time where they never can", (): void => {
  // It would begin at 0.8 s. The push has come up at 0.85 s.
  spin({ size: 1, axis: "y", angle: 90, flight: 0.4, bearsFrom: 0.85 }, (read) => {
    near(AutoMovieGeometryVector3.length(read(0.84, "left").angular), 0, 1e-9, "speed before the push");
    assert.ok(Math.abs(read(0.88, "left").angular.y) > 1, "it winds up as soon as it can");
    near(read(1, "left").angular.y, 225, 2, "speed before the leave");
  });
  spin({ size: 1, axis: "y", angle: 90, flight: 0.4, bearsFrom: null }, (read) =>
    assert.ok(Math.abs(read(0.83, "left").angular.y) > 1, "it winds up over all its time"));
});

test.each([0.4, 0.8])("the weakest load knot between uniform windup samples delays a %f second turn", (flight) => {
  const dip = 1 - flight * 0.425;
  let asks = 0;
  let scans = 0;
  const bearing = Object.assign(
    (_phase: IMassGroup.IPhase, second: number) => {
      if (second !== dip) return true;
      ++asks;
      return false;
    },
    { knots: (edge: number) => {
      if (edge !== 1) return [];
      ++scans;
      return [dip];
    } },
  );
  spin({ size: 1, axis: "y", angle: 90, flight, bearing }, (read) => {
    near(read(dip, "left").angular.y, 0, 1e-9, "the weak contact cannot supply a turn");
    near(read(1, "left").angular.y, 90 / flight, 2, "the speed at release stays exact");
  });
  assert.equal(scans, 1);
  assert.equal(asks, 3);
});

test("a thing without joints does not turn over its contacts", (): void => {
  spin({ size: 1, axis: "y", angle: 90, flight: 0.4, isJointed: false }, (read) => {
    for (const second of [0.85, 0.95, 1]) near(AutoMovieGeometryVector3.length(read(second, "left").angular), 0, 1e-9, `speed at ${second} s`);
  });
});

test("eases borne angular acceleration to free flight at both unloaded flight edges while preserving edge rotation and velocity", (): void => {
  const [leave, land, end]: readonly number[] = [0.65, 1.05, 1.55];
  withTimed({
    ...TRIAL_SETTING, id: "unloaded-edge-accel", end: atMoment("end"),
    bodies: [placeGround(), placeBody("top", createTop(1, "x", true), { place: { ...TRIAL_ORIGIN, position: { x: 0, y: 0.3, z: 0 } } })],
    statements: [
      momentAt("begin", 0), momentAt("leave", leave), momentAt("land", land), momentAt("end", end),
      meetAt("stands", spanOf(atMoment("begin"), atMoment("leave")), onBody("ground", "floor"), onBody("top", "sole")),
      meetAt("lands", spanOf(atMoment("land"), atMoment("end")), onBody("ground", "floor"), onBody("top", "sole")),
    ],
  }, (timed: ITimed): void => {
    // Borne stance has a smooth cubic Z-roll reaching 4 deg at leave (nonzero angular acceleration
    // at 0.65 left and 1.05 right, zero velocity at both edges so lack === 0).
    const tilted = turnBy("z", 4);
    const coeffs = new Float64Array(3 * 16);
    const writeCubic = (
      piece: number,
      h: number,
      from: IAutoMovieQuaternion,
      to: IAutoMovieQuaternion,
    ): void => {
      const f = [from.x, from.y, from.z, from.w];
      const t = [to.x, to.y, to.z, to.w];
      for (let c = 0; c < 4; ++c) {
        const d = t[c]! - f[c]!;
        coeffs[16 * piece + 4 * c] = f[c]!;
        coeffs[16 * piece + 4 * c + 1] = 0;
        coeffs[16 * piece + 4 * c + 2] = (3 * d) / (h * h);
        coeffs[16 * piece + 4 * c + 3] = (-2 * d) / (h * h * h);
      }
    };
    writeCubic(0, leave, TRIAL_ORIGIN.rotation, tilted);
    writeCubic(1, land - leave, tilted, tilted);
    writeCubic(2, end - land, tilted, TRIAL_ORIGIN.rotation);
    const interval = { start: 0, end };
    const own: IAutoMovieResolvedPieces = {
      body: 1, interval, holder: -1, place: standCurve("place", [0, 0.3, 0], interval),
      attitude: { kind: "attitude", width: 4, times: Float64Array.of(0, leave, land, end), coefficients: coeffs },
      coordinates: [null], still: new Float64Array(1),
    };
    const contactOf = (id: string): IMassGroup.IPhase["contacts"][number] => ({
      moves: null,
      at: {
        relation: timed.staging.statements.findIndex(({ statement }) => statement.id === id),
        normal: { x: 0, y: 1, z: 0 }, friction: 0.6, most: null, share: null, force: null, habit: null, pull: null,
        corners: [{ x: 0, y: 0, z: 0 }],
      },
    });
    const phaseAt = (from: number, to: number, contact: string | null): IMassGroup.IPhase => ({
      phase: timed.schedule.phases.findIndex((one) => one.interval.start <= from && to <= one.interval.end),
      interval: { start: from, end: to }, bodies: [1], burdens: [],
      contacts: contact === null ? [] : [contactOf(contact)],
    });
    const turned = turnRoot(timed, [own], {
      body: 1, isLed: true, isAhead: false, until: end,
      phases: [phaseAt(0, leave, "stands"), phaseAt(leave, land, null), phaseAt(land, end, "lands")],
    }, () => false, () => true);
    assert.ok(turned.success, turned.success ? "" : JSON.stringify(turned.errors));
    const readOwnAt = (second: number, side: AutoMovieCompilerSide): ITurn => {
      const piece = side === "left"
        ? (second <= leave ? 0 : second <= land ? 1 : 2)
        : (second < leave ? 0 : second < land ? 1 : 2);
      const t0 = [0, leave, land][piece]!;
      const dt = second - t0;
      const q = [0, 1, 2, 3].map((c) => {
        const o = 16 * piece + 4 * c;
        return coeffs[o]! + dt * (coeffs[o + 1]! + dt * (coeffs[o + 2]! + dt * coeffs[o + 3]!));
      });
      const dq = [0, 1, 2, 3].map((c) => {
        const o = 16 * piece + 4 * c;
        return coeffs[o + 1]! + dt * (2 * coeffs[o + 2]! + 3 * dt * coeffs[o + 3]!);
      });
      const norm2 = q[0]! * q[0]! + q[1]! * q[1]! + q[2]! * q[2]! + q[3]! * q[3]!;
      const n = Math.sqrt(norm2);
      const rotation = { x: q[0]! / n, y: q[1]! / n, z: q[2]! / n, w: q[3]! / n };
      const k = (2 / norm2) * (180 / Math.PI);
      const angular = {
        x: k * (dq[0]! * q[3]! - q[0]! * dq[3]! - (dq[1]! * q[2]! - dq[2]! * q[1]!)),
        y: k * (dq[1]! * q[3]! - q[1]! * dq[3]! - (dq[2]! * q[0]! - dq[0]! * q[2]!)),
        z: k * (dq[2]! * q[3]! - q[2]! * dq[3]! - (dq[0]! * q[1]! - dq[1]! * q[0]!)),
      };
      return turned.value.read(second, side, { rotation, angular });
    };
    const eps = 1e-4;
    // Leave (0.65 left) and land (1.05 right) keep exact attitude & velocity while cancelling borne angular acceleration to 0.
    const leaveAt = readOwnAt(leave, "left");
    const leaveBefore = readOwnAt(leave - eps, "left");
    // The first easing cubic has nonzero jerk. Its secant measures the
    // acceleration half a step inside the contact. Extrapolate to the edge.
    const leaveHalf = readOwnAt(leave - eps / 2, "left");
    const alphaLeaveZ = (3 * leaveAt.angular.z - 4 * leaveHalf.angular.z + leaveBefore.angular.z) / eps;
    near(apart(leaveAt.rotation, tilted), 0, 1e-9, "leave attitude preserved");
    near(leaveAt.angular.z, 0, 1e-9, "leave angular velocity preserved");
    near(alphaLeaveZ, 0, 0.05, "leave unloaded-edge angular acceleration eased to 0");

    const landAt = readOwnAt(land, "right");
    const landAfter = readOwnAt(land + eps, "right");
    const landHalf = readOwnAt(land + eps / 2, "right");
    const alphaLandZ = (4 * landHalf.angular.z - 3 * landAt.angular.z - landAfter.angular.z) / eps;
    near(apart(landAt.rotation, tilted), 0, 1e-9, "land attitude preserved");
    near(landAt.angular.z, 0, 1e-9, "land angular velocity preserved");
    near(alphaLandZ, 0, 0.05, "land unloaded-edge angular acceleration eased to 0");
  });
});
