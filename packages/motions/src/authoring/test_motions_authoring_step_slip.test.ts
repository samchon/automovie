import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineGravity,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionGround,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanSegment,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPose,
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanStep,
} from "@automovie/motions";
import { strict as assert } from "node:assert";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { qclose } from "../../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Continue a displayed two-foot stance under gravity and Coulomb friction.
 *
 * Scenarios:
 *
 * 1. A walker settles on an incline, then both soles and the pelvis slide
 *    downhill together from rest, keeping sole attitudes and bearing windows.
 * 2. Greater friction holds the same stance and the slip command refuses.
 * 3. The same stance misses a parallel plane below its displayed soles.
 * 4. A second placed slip keeps the displayed stance and its nonzero downhill
 *    rate across the seam, then accelerates on the same ground.
 * 5. A placed uphill translation slows, reaches zero at the published time,
 *    and slides back downhill without changing its stance. A shorter window
 *    ends on the ascent. After the turn a successor receives the downhill rate.
 * 6. Adjacent slides accept an uphill and cross-slope entry, keeping both
 *    rates across the seam and turning the grade component through zero.
 * 7. The same diagonal entry on a frictionless plane preserves its transverse
 *    speed through the grade reversal.
 * 8. A planted or stationary predecessor, a missing bearing, a different or
 *    rotated plane, a clock gap and a too-short continuation are refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the entry and continuation motions and the friction, pose, plane, clock and drift refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Places both public Step commands in one film, reads the world bones and bearing windows, and exercises the incompatible entries through the same composition.
 * @evidence contracts/development/testing.md#independent-expectations Resolves the straight slide from its constant acceleration and the diagonal path from the analytic spin-free Coulomb integral, comparing world positions, both seam rates, sole attitudes and plane gaps.
 */
export async function test_motions_authoring_step_slip(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const actor: string = "walker";
  const degrees: number = 10;
  const angle: number = degrees * Math.PI / 180;
  const slope: number = Math.tan(angle);
  const apron: number = 0.25;
  const duration: number = 0.6;
  const extension: number = 0.4;
  const friction: number = 0.06;
  const reaction: IAutoMovieVector3 = {
    x: 0,
    y: Math.cos(angle),
    z: -Math.sin(angle),
  };
  const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const downhill: IAutoMovieVector3 = {
    x: 0,
    y: -Math.sin(angle),
    z: -Math.cos(angle),
  };
  const plane: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: apron },
    rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(
      -degrees,
    ),
  };
  const ground: IAutoMovieMotionGround = {
    height: (_x, z): number => Math.max(0, z - apron) * slope,
    normal: (_x, z): IAutoMovieVector3 => z <= apron ? up : reaction,
  };
  const acceleration: number = AutoMovieEngineGravity.STANDARD *
    (Math.sin(angle) - friction * Math.cos(angle));
  const expectedRate: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    downhill,
    acceleration * duration,
  );
  const show: AutoMovieMotionHumanPerformance = film(friction, plane, {});
  const slip: IAutoMovieMotionHumanSegment | undefined = show.segments(actor)
    .find(({ name }): boolean => name === "slip");
  assert.ok(slip);
  const read: (t: number) => IAutoMovieResolvedBones = show.bones(actor);
  const opening: IAutoMovieResolvedBones = read(slip.offset);
  const next: IAutoMovieMotionHumanSegment | undefined = show.segments(actor)
    .find(({ name }): boolean => name === "continuation");
  assert.ok(next);
  assert.equal(next.entryTime, slip.end);
  for (const second of [duration, duration / 3, 0, duration / 2]) {
    const shown: IAutoMovieResolvedBones = read(slip.offset + second);
    const shift: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      downhill,
      acceleration * second ** 2 / 2,
    );
    for (const name of ["hips", "leftFoot", "rightFoot"] as const) {
      const index: number = AutoMovieEngineBoneIndex[name];
      assert.ok(
        vclose(
          shown[index]!.worldPosition,
          AutoMovieEngineVector3.add(opening[index]!.worldPosition, shift),
          AutoMovieEngineFilmTolerance.REFINEMENT,
        ),
        `${name} displacement at ${second} s`,
      );
    }
    for (const side of ["Left", "Right"] as const) {
      const foot = shown[AutoMovieEngineBoneIndex[side === "Left"
        ? "leftFoot"
        : "rightFoot"]]!;
      assert.ok(
        vclose(
          AutoMovieEngineQuaternion.rotateVector(foot.worldRotation, up),
          reaction,
          1e-3,
        ),
      );
      for (const part of ["heel", "toe"] as const) {
        const socket = body.surfaces.sockets[`${part}${side}`];
        const point: IAutoMovieVector3 = AutoMovieEngineKinematics
          .prepareResolveAutoMovieHumanoidSurfacePoint(socket)(shown[AutoMovieEngineBoneIndex[socket.bone]]!);
        assert.ok(
          Math.abs(point.y - ground.height(point.x, point.z)) <= AutoMovieEngineFilmTolerance.SITE,
        );
      }
    }
  }
  const time: number = duration / 8;
  const hip = (t: number): IAutoMovieVector3 => read(
    slip.offset + t,
  )[AutoMovieEngineBoneIndex.hips]!.worldPosition;
  const late: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    hip(duration),
    hip(duration - time),
  );
  const prior: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    hip(duration - time),
    hip(duration - 2 * time),
  );
  assert.ok(
    vclose(
      AutoMovieEngineVector3.scale(
        AutoMovieEngineVector3.subtract(
          AutoMovieEngineVector3.scale(late, 3),
          prior,
        ),
        0.5 / time,
      ),
      AutoMovieEngineVector3.scale(downhill, acceleration * duration),
      AutoMovieEngineFilmTolerance.REFINEMENT,
    ),
  );
  for (const segment of [slip, next]) {
    assert.deepEqual(
      segment.motion.contacts.map(({ part, kind, start, end }) => [
        part,
        kind,
        start,
        end,
      ]),
      [
        ["leftFoot", "bear", 0, 1],
        ["rightFoot", "bear", 0, 1],
      ],
    );
    for (const { support } of segment.motion.contacts) {
      assert.ok(support.kind === "ground" && support.frame !== undefined);
      assert.ok(
        vclose(
          support.frame.position,
          plane.position,
          AutoMovieEngineFilmTolerance.REFINEMENT,
        ),
      );
      assert.ok(qclose(support.frame.rotation, plane.rotation, 1e-10));
    }
  }
  assert.ok(
    slip.motion.events.some(
      ({ name, time }): boolean => name === "slip" && time === 0,
    ),
  );
  assert.ok(next.motion.events.every(({ name }): boolean => name !== "slip"));

  const seam: IAutoMovieResolvedBones = read(next.offset);
  const window: number = extension / 8;
  for (const name of ["hips", "leftFoot", "rightFoot"] as const) {
    const index: number = AutoMovieEngineBoneIndex[name];
    const point = (t: number): IAutoMovieVector3 => read(
      next.offset + t,
    )[index]!.worldPosition;
    for (const side of [-1, 1]) {
      assert.ok(
        vclose(oneSidedRate(point, 0, side * window), expectedRate, 1e-6),
        `${name} rate on side ${side} of the seam`,
      );
    }
    for (const second of [extension, extension / 2, 0, extension / 4]) {
      const shown: IAutoMovieResolvedBone = read(next.offset + second)[index]!;
      const distance: number = acceleration * (duration * second + second ** 2 / 2);
      assert.ok(
        vclose(
          shown.worldPosition,
          AutoMovieEngineVector3.addScaled(
            seam[index]!.worldPosition,
            downhill,
            distance,
          ),
          1e-6,
        ),
        `${name} continuation at ${second} s`,
      );
      assert.ok(
        qclose(shown.worldRotation, opening[index]!.worldRotation, 1e-10),
        `${name} attitude at ${second} s`,
      );
    }
  }

  const uphillSpeed: number = acceleration * duration;
  const uphillBraking: number = AutoMovieEngineGravity.STANDARD *
    (Math.sin(angle) + friction * Math.cos(angle));
  const turnTime: number = uphillSpeed / uphillBraking;
  for (const length of [undefined, turnTime / 2]) {
    const uphill: AutoMovieMotionHumanPerformance = film(friction, plane, {
      uphill: true,
      ...(length === undefined ? {} : { length }),
    });
    const segments: readonly IAutoMovieMotionHumanSegment[] = uphill.segments(
      actor,
    );
    const predecessor = segments.find(
      ({ name }): boolean => name === "uphillEntry",
    );
    const continuation = segments.find(
      ({ name }): boolean => name === "continuation",
    );
    assert.ok(predecessor && continuation);
    assert.equal(continuation.entryTime, predecessor.end);
    const end: number = length ?? extension;
    const turn = continuation.motion.events.filter(
      ({ name }): boolean => name === "slipTurn",
    );
    assert.equal(turn.length, length === undefined ? 1 : 0);
    if (length === undefined) {
      assert.ok(Math.abs(turn[0]!.time - turnTime) < 1e-9);
      const successor = segments.find(
        ({ name }): boolean => name === "afterTurn",
      );
      assert.ok(successor);
      assert.equal(successor.entryTime, continuation.end);
      const outgoing = AutoMovieEngineVector3.scale(
        downhill,
        acceleration * (end - turnTime),
      );
      assert.ok(
        vclose(successor.context.entry.velocity.linear, outgoing, 1e-6),
      );
      for (const side of ["left", "right"] as const)
        assert.ok(vclose(successor.context.entry.feet[side].velocity, outgoing, 1e-6));
    }
    assert.deepEqual(
      continuation.motion.contacts.map(({ part, kind, start, end: to }) => [
        part,
        kind,
        start,
        to,
      ]),
      [
        ["leftFoot", "bear", 0, 1],
        ["rightFoot", "bear", 0, 1],
      ],
    );
    for (const { support } of continuation.motion.contacts) {
      assert.ok(support.kind === "ground" && support.frame !== undefined);
      assert.ok(
        vclose(
          support.frame.position,
          plane.position,
          AutoMovieEngineFilmTolerance.REFINEMENT,
        ),
      );
      assert.ok(qclose(support.frame.rotation, plane.rotation, 1e-10));
    }
    const displayed: (t: number) => IAutoMovieResolvedBones = uphill.bones(
      actor,
    );
    const start: IAutoMovieResolvedBones = displayed(continuation.offset);
    const samples: readonly number[] = length === undefined
      ? [end, turnTime / 2, turnTime + (end - turnTime) / 2, 0, turnTime]
      : [end, 0, end / 2];
    for (const name of ["hips", "leftFoot", "rightFoot"] as const) {
      const index: number = AutoMovieEngineBoneIndex[name];
      const point = (t: number): IAutoMovieVector3 => displayed(
        continuation.offset + t,
      )[index]!.worldPosition;
      const incoming: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
        expectedRate,
        -1,
      );
      for (const step of [-end / 8, end / 8])
        assert.ok(vclose(oneSidedRate(point, 0, step), incoming, 1e-6), `${name} uphill seam`);
      if (length === undefined) {
        const step: number = (end - turnTime) / 8;
        for (const side of [-1, 1])
          assert.ok(vclose(oneSidedRate(point, turnTime, side * step), { x: 0, y: 0, z: 0 }, 1e-6),
            `${name} zero rate on side ${side} of the turn`);
      }
      for (const second of samples) {
        const ascending: number = Math.min(second, turnTime);
        const descending: number = Math.max(0, second - turnTime);
        const distance: number = -uphillSpeed * ascending + uphillBraking * ascending ** 2 / 2 +
          acceleration * descending ** 2 / 2;
        const shown: IAutoMovieResolvedBone = displayed(
          continuation.offset + second,
        )[index]!;
        assert.ok(
          vclose(
            shown.worldPosition,
            AutoMovieEngineVector3.addScaled(
              start[index]!.worldPosition,
              downhill,
              distance,
            ),
            1e-6,
          ),
          `${name} turning continuation at ${second} s`,
        );
        assert.ok(
          qclose(shown.worldRotation, start[index]!.worldRotation, 1e-10),
        );
      }
    }
  }

  const across: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
  const initialGrade: number = -uphillSpeed;
  const initialAcross: number = 0.32;
  const initialSpeed: number = Math.hypot(initialGrade, initialAcross);
  const initialMotion: IAutoMovieVector3 = inPlane(initialAcross, initialGrade);
  const pull: number = AutoMovieEngineGravity.STANDARD * Math.sin(angle);
  for (const coefficient of [friction, 0]) {
    const grip: number = AutoMovieEngineGravity.STANDARD * coefficient * Math.cos(angle);
    // Reparameterize by dτ = dt/|v|. Then |v| + v_grade and
    // |v| - v_grade have exponentials with rates pull - grip and -pull - grip,
    // and the cross-slope velocity has rate -grip on that parameter.
    const plus: number = initialSpeed + initialGrade;
    const minus: number = initialSpeed - initialGrade;
    const plusRate: number = pull - grip;
    const minusRate: number = -pull - grip;
    const parameter = (tau: number) => ({
      seconds: (plus * integral(plusRate, tau) + minus * integral(minusRate, tau)) / 2,
      translation: inPlane(
        initialAcross * (plus * integral(plusRate - grip, tau) + minus * integral(minusRate - grip, tau)) / 2,
        (plus ** 2 * integral(2 * plusRate, tau) - minus ** 2 * integral(2 * minusRate, tau)) / 4,
      ),
      velocity: inPlane(
        initialAcross * Math.exp(-grip * tau),
        (plus * Math.exp(plusRate * tau) - minus * Math.exp(minusRate * tau)) / 2,
      ),
    });
    const exit = parameter(1.2);
    const tolerance: number = AutoMovieEngineFilmTolerance.REFINEMENT;
    const rateTolerance: number = tolerance / exit.seconds;
    const diagonal: AutoMovieMotionHumanPerformance = film(coefficient, plane, {
      velocity: initialMotion,
      length: exit.seconds,
      successor: true,
    });
    const acts: readonly IAutoMovieMotionHumanSegment[] = diagonal.segments(
      actor,
    );
    const predecessor = acts.find(({ name }): boolean => name === "slip");
    const continuation = acts.find(
      ({ name }): boolean => name === "continuation",
    );
    const successor = acts.find(({ name }): boolean => name === "afterTurn");
    assert.ok(predecessor && continuation && successor);
    assert.equal(continuation.entryTime, predecessor.end);
    assert.equal(successor.entryTime, continuation.end);
    assert.ok(
      continuation.motion.events.every(
        ({ name }): boolean => name !== "slipTurn" && name !== "slip",
      ),
    );
    assert.ok(AutoMovieEngineVector3.dot(exit.velocity, downhill) > 0);
    assert.ok(AutoMovieEngineVector3.dot(exit.velocity, across) > 0);
    assert.ok(
      vclose(
        continuation.context.entry.velocity.linear,
        initialMotion,
        rateTolerance,
      ),
    );
    assert.ok(
      vclose(
        successor.context.entry.velocity.linear,
        exit.velocity,
        rateTolerance,
      ),
    );
    assert.deepEqual(
      continuation.motion.contacts.map(({ part, kind, start, end }) => [
        part,
        kind,
        start,
        end,
      ]),
      [
        ["leftFoot", "bear", 0, 1],
        ["rightFoot", "bear", 0, 1],
      ],
    );
    for (const { support } of continuation.motion.contacts) {
      assert.ok(support.kind === "ground" && support.frame !== undefined);
      assert.ok(vclose(support.frame.position, plane.position, tolerance));
      assert.ok(qclose(support.frame.rotation, plane.rotation, 1e-10));
    }
    for (const side of ["left", "right"] as const) {
      assert.ok(
        vclose(
          continuation.context.entry.feet[side].velocity,
          initialMotion,
          rateTolerance,
        ),
      );
      assert.ok(
        vclose(
          successor.context.entry.feet[side].velocity,
          exit.velocity,
          rateTolerance,
        ),
      );
    }

    const displayed: (t: number) => IAutoMovieResolvedBones = diagonal.bones(
      actor,
    );
    const before: IAutoMovieResolvedBones = displayed(continuation.offset);
    for (const bone of ["hips", "leftFoot", "rightFoot"] as const) {
      const index: number = AutoMovieEngineBoneIndex[bone];
      const place = (t: number): IAutoMovieVector3 => displayed(
        continuation.offset + t,
      )[index]!.worldPosition;
      for (const step of [-0.001, 0.001])
        assert.ok(vclose(oneSidedRate(place, 0, step), initialMotion, rateTolerance), `${bone} transverse seam`);
    }
    for (const tau of [1.2, 0.18, 0.84, 0, 0.52, 1.04]) {
      const { seconds, translation } = parameter(tau);
      const shown: IAutoMovieResolvedBones = displayed(
        continuation.offset + seconds,
      );
      for (const name of ["hips", "leftFoot", "rightFoot"] as const) {
        const index: number = AutoMovieEngineBoneIndex[name];
        assert.ok(
          vclose(
            shown[index]!.worldPosition,
            AutoMovieEngineVector3.add(
              before[index]!.worldPosition,
              translation,
            ),
            tolerance,
          ),
          `${name} at ${seconds} s`,
        );
        assert.ok(
          qclose(
            shown[index]!.worldRotation,
            before[index]!.worldRotation,
            1e-10,
          ),
        );
      }
      for (const side of ["Left", "Right"] as const) {
        const foot = shown[AutoMovieEngineBoneIndex[side === "Left"
          ? "leftFoot"
          : "rightFoot"]]!;
        assert.ok(
          vclose(
            AutoMovieEngineQuaternion.rotateVector(foot.worldRotation, up),
            reaction,
            tolerance,
          ),
        );
        for (const part of ["heel", "toe"] as const) {
          const socket = body.surfaces.sockets[`${part}${side}`];
          const index: number = AutoMovieEngineBoneIndex[socket.bone];
          const point = AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
            socket,
          );
          const gap: number = AutoMovieEngineVector3.dot(
            AutoMovieEngineVector3.subtract(
              point(shown[index]!),
              plane.position,
            ),
            reaction,
          );
          const originalGap: number = AutoMovieEngineVector3.dot(
            AutoMovieEngineVector3.subtract(
              point(before[index]!),
              plane.position,
            ),
            reaction,
          );
          assert.ok(
            gap >= -AutoMovieEngineFilmTolerance.RIGID && gap <= AutoMovieEngineFilmTolerance.SITE,
          );
          assert.ok(
            Math.abs(gap - originalGap) <= 1e-8,
            `${part}${side} stays on the plane`,
          );
        }
      }
    }
  }

  for (const [coefficient, surface, kind, axis] of [
    [0.6, plane, "affordance", "friction"],
    [
      friction,
      { ...plane, position: { ...plane.position, y: -0.04 } },
      "base",
      "slip",
    ],
  ] as const) {
    const refusal = captureRefusal(AutoMovieMotionHumanRefusal, () =>
      film(coefficient, surface).segments(actor),
    );
    assert.equal(refusal?.kind, kind);
    assert.equal(refusal?.axis, axis);
  }
  for (const [continuation, kind, axis, reason] of [
    [{ afterReady: true }, "base", "slip", /both soles bearing/],
    [
      { plane: { ...plane, position: { ...plane.position, y: -0.04 } } },
      "affordance",
      "ground",
      /same fixed bearing plane/,
    ],
    [
      {
        velocity: initialMotion,
        plane: {
          ...plane,
          rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(
            -degrees - 1,
          ),
        },
      },
      "affordance",
      "ground",
      /same fixed bearing plane/,
    ],
    [{ gap: 0.02 }, "parameter", "end", /must meet/],
    [{ length: 0.001 }, "parameter", "end", /pose-rate window/],
    [
      { velocity: { x: 0, y: 0, z: 0 } },
      "base",
      "velocity",
      /resolvable tangential speed/,
    ],
    [
      { velocity: initialMotion, missingRightBear: true },
      "base",
      "slip",
      /both soles bearing/,
    ],
  ] as const) {
    const refusal = captureRefusal(AutoMovieMotionHumanRefusal, () =>
      film(friction, plane, continuation).segments(actor),
    );
    assert.ok(refusal);
    assert.equal(refusal.kind, kind);
    assert.equal(refusal.axis, axis);
    assert.match(refusal.reason, reason);
  }

  function inPlane(cross: number, grade: number): IAutoMovieVector3 {
    return AutoMovieEngineVector3.addScaled(
      AutoMovieEngineVector3.scale(downhill, grade),
      across,
      cross,
    );
  }

  function integral(exponent: number, tau: number): number {
    return Math.expm1(exponent * tau) / exponent;
  }

  function oneSidedRate(
    point: (t: number) => IAutoMovieVector3,
    time: number,
    step: number,
  ): IAutoMovieVector3 {
    const start: IAutoMovieVector3 = point(time);
    const near: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      point(time + step),
      start,
    );
    const far: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      point(time + 2 * step),
      start,
    );
    return AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.subtract(
        AutoMovieEngineVector3.scale(near, 4),
        far,
      ),
      1 / (2 * step),
    );
  }

  function film(
    coefficient: number,
    surface: IAutoMovieRigidTransform,
    continuation?: IContinuation,
  ): AutoMovieMotionHumanPerformance {
    const ready: AutoMovieMotionHumanChain = AutoMovieMotionHumanChain.subject(actor)
        .play({
          name: "ready", params: {},
          template: (context) => {
            const walk = AutoMovieMotionHumanStep.prepareLocomote(context, {
              mode: "walk", speed: 0.85, path: [{ x: 0, y: 0, z: 1.5 }], ground,
            });
            const phases = AutoMovieMotionHumanPhases.sequence(context, { phases: [
              { name: "walk", length: walk.end, fixed: true },
              { name: "settle", length: 0.3, fixed: true },
            ] });
            return AutoMovieMotionHumanAuthoring.prepare(context, {
              phases, base: walk.place({ phases, start: "start", end: "settle" }), parts: [],
            });
          },
        });
    const first: AutoMovieMotionHumanChain = continuation?.afterReady === true
      ? ready
      : ready.play({
          anchor: "firstSlip", name: continuation?.uphill === true ? "uphillEntry" : "slip", params: {},
          template: (context) => {
            const phases = AutoMovieMotionHumanPhases.sequence(context, {
              phases: [{ name: "slide", length: duration, fixed: true }],
            });
            const uphill: boolean = continuation?.uphill === true;
            if (uphill || continuation?.velocity !== undefined)
              return AutoMovieMotionHumanAuthoring.prepare(context, {
                phases,
                base: {
                  ...AutoMovieMotionHumanBase.entered(context, { phases }),
                  contacts: (["leftFoot", "rightFoot"] as const)
                    .filter((part): boolean => part === "leftFoot" || continuation?.missingRightBear !== true)
                    .map((part): IAutoMovieMotionHumanPreparedContact => ({
                    kind: "bear", part, support: { kind: "ground", frame: surface }, start: 0, end: 1,
                  })),
                },
                parts: [translatingRoot(context, phases,
                  continuation?.velocity ?? AutoMovieEngineVector3.scale(expectedRate, -1))],
              });
            return AutoMovieMotionHumanAuthoring.prepare(context, {
              phases,
              base: AutoMovieMotionHumanStep.slip(context, { phases, plane: surface, friction: coefficient }),
              parts: [],
            });
          },
        });
    const chain: AutoMovieMotionHumanChain = continuation === undefined
      ? first
      : first.play({
          name: "continuation",
          params: {},
          template: (context) =>
            continueSlip(
              context,
              continuation.length ?? extension,
              continuation.plane ?? plane,
              coefficient,
            ),
        });
    const finished: AutoMovieMotionHumanChain = continuation?.successor === true ||
      (continuation?.uphill === true && continuation.length === undefined)
      ? chain.play({
          name: "afterTurn", params: {},
          template: (context) => continueSlip(context, extension, plane, coefficient),
        })
      : chain;
    return new AutoMovieMotionHumanPerformance({
      seed: "placed-foothold-slip",
      performers: [{ subject: actor, body, at: { x: 0, y: 0, z: 0 }, yaw: 0,
        proficiency: { type: "level", level: "trained" } }],
      composition: continuation?.gap === undefined ? finished.node : finished.sync({
        of: "firstSlip", event: "slip", offset: duration + continuation.gap,
      }).node,
    });
  }

  function continueSlip(
    context: IAutoMovieMotionHumanActionContext,
    length: number,
    surface: IAutoMovieRigidTransform,
    coefficient: number,
  ): IAutoMovieMotionHumanPrepared {
    const phases = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [{ name: "continue", length, fixed: true }],
    });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanStep.slip(context, {
        phases,
        plane: surface,
        friction: coefficient,
        entry: "sliding",
      }),
      parts: [],
    });
  }

  function translatingRoot(
    context: IAutoMovieMotionHumanActionContext,
    phases: IAutoMovieMotionHumanPhases<"slide" | "start" | "end">,
    velocity: IAutoMovieVector3,
  ): IAutoMovieMotionHumanPreparedPart {
    const { translation, rotation } = context.entry.pose.root!;
    return AutoMovieMotionHumanPose.root(context, {
      phases,
      frame: "world",
      keys: [
        { time: "start", root: { position: translation, rotation } },
        {
          time: "end",
          root: {
            position: AutoMovieEngineVector3.addScaled(
              translation,
              velocity,
              duration / 2,
            ),
            rotation,
          },
          velocity,
        },
      ],
    });
  }
}

interface IContinuation {
  plane?: IAutoMovieRigidTransform;
  length?: number;
  gap?: number;
  velocity?: IAutoMovieVector3;
  uphill?: true;
  afterReady?: true;
  successor?: true;
  missingRightBear?: true;
}
