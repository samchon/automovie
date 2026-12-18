import type {
  IAutoMovieMotionHumanBallPlayHold,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { checkGrounded, checkPossession, checkTransfers, prepareGripProbes } from "./checkBallYard";

const holds: IAutoMovieMotionHumanBallPlayHold[] = [
  { kind: "hold", subject: "th", hands: ["right"], start: 0, end: 1, caught: false },
  { kind: "hold", subject: "ca", hands: ["left", "right"], start: 1.5, end: 2, caught: true },
  { kind: "hold", subject: "ki", hands: ["left", "right"], start: 2.6, end: 3, caught: true },
];
const flights = [
  { subject: "th", launch: 1, capturedAt: 1.5 },
  { subject: "ca", launch: 2, capturedAt: 2.6 },
  { subject: "ki", launch: 3, capturedAt: undefined },
];

function point(x: number): IAutoMovieVector3 {
  return { x, y: 1, z: 0 };
}

test("a fast continuous pass survives the event check but a jump on either side fails", () => {
  checkTransfers(holds, flights, 4, (t) => point(8 * t));
  for (const changed of [(t: number) => t >= 1, (t: number) => t > 2.6, (t: number) => t > 3])
    assert.throws(() => checkTransfers(holds, flights, 4, (t) =>
      point(8 * t + (changed(t) ? 0.02 : 0))), /jumps/);
});

test("a catch belongs to the named receiver at the authored intercept", () => {
  assert.throws(() => checkTransfers([holds[0]!, holds[2]!, holds[1]!], flights, 4, point), /custody/);
  assert.throws(() => checkTransfers(holds, [flights[0]!, { ...flights[1]!, capturedAt: 2.5 }, flights[2]!], 4, point),
    /interception time/);
});

test("the kicker lets the ball go once, at the end of his hold", () => {
  assert.throws(() => checkTransfers(holds, flights.slice(0, 2), 4, point), /launches/);
  assert.throws(() => checkTransfers(holds, [flights[0]!, flights[1]!, { ...flights[2]!, capturedAt: 3.5 }], 4, point),
    /taken again/);
  assert.throws(() => checkTransfers([holds[0]!, holds[1]!, { ...holds[2]!, end: Infinity }], flights, 4, point),
    /outside its hold/);
});

test("the ball rests on the yard through the whole cheer", () => {
  const lying = (y: number) => (): IAutoMovieVector3 => ({ x: 0, y, z: 0 });
  checkGrounded(3, 5, 6, 0.1, lying(0.1), "fixture");
  assert.throws(() => checkGrounded(3, 5, 6, 0.1, lying(0.11), "fixture"), /floats/);
  assert.throws(() => checkGrounded(3, 5, 6, 0.1, lying(0.08), "fixture"), /sinks/);
  // One frame of a late bounce is enough.
  assert.throws(() => checkGrounded(3, 5, 6, 0.1, (t) => lying(t === 5.5 ? 0.2 : 0.1)(), "fixture"), /floats/);
  assert.throws(() => checkGrounded(5, 5, 6, 0.1, lying(0.1), "fixture"), /not let go/);
});

const identity = { x: 0, y: 0, z: 0, w: 1 };
const quarterTurn = { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 };
const pad: IAutoMoviePhysicalShape = {
  kind: "sphere", radius: 0.01, id: "pad", material: "skin",
  transform: { position: { x: 0, y: 0, z: 0 }, rotation: identity },
};
const shapes = [pad];
const probes = prepareGripProbes([{ shapes }]);

function frame(x: number, y = 1, rotation = identity): IAutoMovieRigidTransform {
  return { position: { x, y, z: 0 }, rotation };
}

function possession() {
  const left = frame(-0.11);
  const right = frame(0.11);
  return {
    ball: frame(0),
    hands: {
      left: { wrist: left, segments: [{ bone: "leftHand" as const, pose: left, shapes }] },
      right: {
        wrist: right,
        segments: [
          { bone: "rightHand" as const, pose: right, shapes },
          { bone: "rightIndexDistal" as const, pose: frame(0, 1.15), shapes },
        ],
      },
    },
  };
}

function carry(edit: (pose: ReturnType<typeof possession>, time: number) => void): void {
  checkPossession(holds[2]!, 3, [2.61], 0.1, probes, (t) => {
    const pose = possession();
    edit(pose, t);
    return pose;
  }, "fixture");
}

test("both palms stay on the ball through cues between frames and the final carry", () => {
  carry(() => {});
  assert.throws(() => carry(({ hands }, t) => {
    if (t === 2.61) hands.right.segments[0]!.pose = frame(0.12);
  }), /right hand.*misses/);
  assert.throws(() => carry(({ hands }, t) => {
    if (t === 3) hands.left.wrist = frame(-0.1);
  }), /left hand.*slips/);
  assert.throws(() => carry(({ hands }, t) => {
    if (t === 2.75) hands.right.segments[0]!.pose = frame(0.107);
  }), /penetrates/);
});

test("a finger cannot replace the original palm contact while the wrist stays put", () => {
  assert.throws(() => carry(({ hands }, t) => {
    if (t === 2.61) {
      hands.right.segments[0]!.pose = frame(0.13);
      hands.right.segments[1]!.pose = frame(0, 1.11);
    }
  }), /rightHand slips/);
});

test("turning the ball under fixed palms slips but turning the entire grip preserves contact", () => {
  assert.throws(() => carry(({ ball }, t) => {
    if (t === 3) ball.rotation = quarterTurn;
  }), /slips.*surface/);
  carry(({ ball, hands }, t) => {
    if (t === 3) {
      ball.rotation = quarterTurn;
      hands.left.wrist = hands.left.segments[0]!.pose = frame(0, 0.89, quarterTurn);
      hands.right.wrist = hands.right.segments[0]!.pose = frame(0, 1.11, quarterTurn);
      hands.right.segments[1]!.pose = frame(-0.15, 1, quarterTurn);
    }
  });
});
