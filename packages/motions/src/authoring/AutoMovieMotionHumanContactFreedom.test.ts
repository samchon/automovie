import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionContactFreedom,
  IAutoMovieMotionContactFreedomCone,
  IAutoMovieMotionContactFreedomRing,
  IAutoMovieMotionContactFreedomSlab,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanContactFreedom } from "@automovie/motions";
import assert from "node:assert/strict";
import { test } from "node:test";

import { nclose } from "../../../../test/src/features/internal/nclose";
import { qclose } from "../../../../test/src/features/internal/qclose";
import { vclose } from "../../../../test/src/features/internal/vclose";

test(
  "preserves the free turn and constrains the permitted rim or cone",
  () => {
    function flip(v: IAutoMovieVector3): IAutoMovieVector3 {
      return { x: -v.x, y: v.y, z: v.z };
    }

    function rimPoint(degrees: number): IAutoMovieVector3 {
      const radians: number = (degrees * Math.PI) / 180;
      return {
        x: -0.19 * Math.sin(radians),
        y: 0.19 * (Math.cos(radians) - 1),
        z: 0,
      };
    }

    function angleFrom(q: IAutoMovieQuaternion, line: IAutoMovieVector3): number {
      const v: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(q, line);
      const dot: number = v.x * line.x + v.y * line.y + v.z * line.z;
      return (Math.acos(Math.max(-1, Math.min(1, dot))) * 180) / Math.PI;
    }

    const identity: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
    const site: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

    const ring: IAutoMovieMotionContactFreedomRing = {
      type: "ring",
      axis: { x: 0, y: 0, z: 1 },
      inward: { x: 0, y: -1, z: 0 },
      radius: 0.19,
    };
    const aboutRing: (degrees: number) => IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareAxisAngle(ring.axis);
    const turned30: IAutoMovieQuaternion = aboutRing(30);
    const heldRing: ReturnType<
      typeof AutoMovieMotionHumanContactFreedom.prepareRotation
    > = AutoMovieMotionHumanContactFreedom.prepareRotation(ring);
    const pointOnRing: ReturnType<
      typeof AutoMovieMotionHumanContactFreedom.preparePoint
    > = AutoMovieMotionHumanContactFreedom.preparePoint(site, identity, ring);
    assert.ok(
      qclose(heldRing(identity, turned30), turned30, 1e-12) &&
      vclose(pointOnRing(site, turned30), rimPoint(30), 1e-12),
      "ring: a turn about the axis is free and slides the contact",
    );
    const bounded: IAutoMovieMotionContactFreedomRing = {
      ...ring,
      arc: { from: -12, to: 20 },
    };
    assert.ok(
      qclose(
        AutoMovieMotionHumanContactFreedom.prepareRotation(bounded)(
          identity,
          turned30,
        ),
        aboutRing(20),
        1e-12,
      ) &&
      vclose(
        AutoMovieMotionHumanContactFreedom.preparePoint(
          site,
          identity,
          bounded,
        )(site, turned30),
        rimPoint(20),
        1e-12,
      ),
      "ring: the arc bounds the slide",
    );
    const aboutX: (degrees: number) => IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 });
    const rolled: IAutoMovieQuaternion = aboutX(25);
    assert.ok(
      qclose(heldRing(identity, rolled), rolled, 1e-12) &&
      vclose(pointOnRing(site, rolled), site, 1e-12),
      "ring: a roll about the rim is free",
    );
    const held: readonly IAutoMovieVector3[] | undefined =
      AutoMovieMotionHumanContactFreedom.residualAxes(ring);
    const ringAxis: AutoMovieMotionHumanContactFreedom.ITurnAxis | undefined =
      AutoMovieMotionHumanContactFreedom.turnAxis(bounded);
    assert.ok(
      held !== undefined &&
      held.length === 1 &&
      vclose(held[0]!, { x: 0, y: -1, z: 0 }, 1e-12) &&
      ringAxis !== undefined &&
      vclose(ringAxis.axis, { x: 0, y: 0, z: 1 }, 1e-12) &&
      ringAxis.from === -12 &&
      ringAxis.to === 20,
      "ring: only the direction to the centre is held",
    );

    const cone: IAutoMovieMotionContactFreedomCone = {
      type: "cone",
      axis: { x: 0, y: 0, z: 1 },
      from: 20,
      to: 60,
    };
    const heldCone: ReturnType<
      typeof AutoMovieMotionHumanContactFreedom.prepareRotation
    > = AutoMovieMotionHumanContactFreedom.prepareRotation(cone);
    for (const [slope, expected] of [
      [40, 40],
      [70, 60],
      [10, 20],
    ] as const) {
      const result: IAutoMovieQuaternion = heldCone(identity, aboutX(slope));
      assert.ok(
        nclose(angleFrom(result, { x: 0, y: 0, z: 1 }), expected, 1e-9) &&
        qclose(result, aboutX(expected), 1e-9),
        `cone: a ${slope}° slope is held at ${expected}°`,
      );
    }
    const onLine: IAutoMovieQuaternion = heldCone(identity, identity);
    assert.ok(
      qclose(
        onLine,
        AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(20),
        1e-12,
      ),
      "cone: a hand on the line is pushed to the least slope",
    );
    const twistedHand: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      aboutX(40),
      aboutRing(50),
    );
    assert.ok(
      qclose(heldCone(identity, twistedHand), twistedHand, 1e-9) &&
      vclose(
        AutoMovieMotionHumanContactFreedom.preparePoint(
          site,
          identity,
          cone,
        )({ x: 1, y: 1, z: 1 }, twistedHand),
        site,
        1e-12,
      ),
      "cone: the turn about the line is free and the point stays",
    );
    const coneAxis: AutoMovieMotionHumanContactFreedom.ITurnAxis | undefined =
      AutoMovieMotionHumanContactFreedom.turnAxis(cone);
    assert.ok(
      coneAxis !== undefined &&
      vclose(coneAxis.axis, { x: 0, y: 0, z: 1 }, 1e-12) &&
      coneAxis.from === -180 &&
      coneAxis.to === 180 &&
      AutoMovieMotionHumanContactFreedom.residualAxes(cone)?.length === 0,
      "cone: the fit may spin fully and has no fixed residual axis",
    );

    const slab: IAutoMovieMotionContactFreedomSlab = {
      type: "slab",
      normal: { x: 0, y: 1, z: 0 },
      turn: { from: -30, to: 45 },
      bias: 10,
    };
    const mirror: ReturnType<
      typeof AutoMovieMotionHumanContactFreedom.prepareMirror
    > = AutoMovieMotionHumanContactFreedom.prepareMirror(flip);
    const mirroredSlab: IAutoMovieMotionContactFreedom = mirror(slab);
    const mirroredRing: IAutoMovieMotionContactFreedom = mirror({
      ...bounded,
      inward: { x: 1, y: 0, z: 0 },
    });
    const mirroredCone: IAutoMovieMotionContactFreedom = mirror({
      ...cone,
      axis: { x: 1, y: 0, z: 0 },
    });
    assert.ok(
      AutoMovieMotionHumanContactFreedom.turnAxis(slab)?.start === 10 &&
      AutoMovieMotionHumanContactFreedom.turnAxis({ ...slab, bias: 0 })
        ?.start === 0 &&
      mirroredSlab.type === "slab" &&
      mirroredSlab.bias === -10 &&
      mirroredSlab.turn?.from === -45 &&
      mirroredSlab.turn.to === 30 &&
      mirroredRing.type === "ring" &&
      mirroredRing.arc?.from === -20 &&
      mirroredRing.arc.to === 12 &&
      vclose(mirroredRing.inward, { x: -1, y: 0, z: 0 }, 1e-12) &&
      vclose(mirroredRing.axis, { x: 0, y: 0, z: 1 }, 1e-12) &&
      mirroredCone.type === "cone" &&
      mirroredCone.from === 20 &&
      mirroredCone.to === 60 &&
      vclose(mirroredCone.axis, { x: -1, y: 0, z: 0 }, 1e-12),
      "bias starts the fit and mirrors",
    );
  },
);
