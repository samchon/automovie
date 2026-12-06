import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineComposition,
  AutoMovieEngineFilmTolerance,
  AutoMovieEnginePhysicalHullFaces,
  AutoMovieEnginePhysics,
  AutoMovieEnginePlanarGeometry,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidSocket,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMoviePropBox,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieSoftAnchor,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanReach,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import assert from "node:assert/strict";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { qclose } from "../../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * A seated wearer threads the full foot into one independently held cloth sock.
 *
 * Scenarios:
 * 1. A tapered, closed toe chamber admits a seated toe-first pass at exact film cues.
 * 2. The heel finishes inside the shell, with the opposite foot and seat retained.
 * 3. The flexing cuff particle stays pinned to the assistant's displayed grip.
 * 4. The same cuff narrowed across the foot, or closed by a shallow toe cap, refuses.
 * 5. The pin transfers at the terminal pose and stays in the ankle frame as the holder withdraws.
 * 6. A translated wearer takes the same native pin at the terminal pose, carries it on the exact film cue and clears the displayed cloth at reordered film times.
 * 7. Off-step transfers, acceleration, an incompatible receiving pose and a physical replacement of the wearer refuse preparation.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the supported body, cuff, heel and closed chamber outcomes.
 * @evidence contracts/development/testing.md#behavioral-verification Drives Reach.thread through a prepared Performance and reads its public bones, particles and cuff.
 * @evidence contracts/development/testing.md#independent-expectations Compares measured bone sockets and native shape bounds against the actual placed rim and the sewn fixture's side surfaces.
 */
export async function test_motions_authoring_reach_thread_sock(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const wearer: IAutoMovieMotionHumanPerformer = {
    subject: "wearer",
    body,
    at: origin,
    yaw: 0,
    proficiency: { type: "level", level: "trained" },
  };
  const sit = {
    name: "seat",
    params: {},
    template(context: IAutoMovieMotionHumanActionContext): IAutoMovieMotionHumanPrepared {
      const measured = AutoMovieMotionHumanBase.prepareSeating(context, {
        seat: {
          at: {
            x: 0,
            y: body.measure.ankleHeight + body.measure.shank - body.measure.thighRadius,
            z: body.rest[AutoMovieEngineBoneIndex.leftFoot]!.z - 0.1,
          },
          yaw: 0,
          depth: 0.45,
        },
      });
      const phases = AutoMovieMotionHumanPhases.sequence(context, {
        phases: [
          { name: "sitting", length: measured.end, fixed: true, event: false },
        ],
      });
      return AutoMovieMotionHumanAuthoring.prepare(context, {
        phases,
        base: measured.part,
        parts: [],
      });
    },
  };
  const neutral: AutoMovieMotionHumanPerformance = new AutoMovieMotionHumanPerformance(
    {
      seed: "held sock",
      performers: [wearer],
      props: [],
      composition: AutoMovieMotionHumanChain.subject(wearer.subject).play(sit).node,
    },
  );
  const start: number = neutral.end;
  const seated: IAutoMovieResolvedBones = neutral.bones(wearer.subject)(start);
  const hip: IAutoMovieVector3 = seated[AutoMovieEngineBoneIndex.leftUpperLeg]!.worldPosition;
  const knee: IAutoMovieVector3 = seated[AutoMovieEngineBoneIndex.leftLowerLeg]!.worldPosition;
  const ankle: IAutoMovieVector3 = seated[AutoMovieEngineBoneIndex.leftFoot]!.worldPosition;
  const radius: number = (vector.distance(hip, knee) + vector.distance(knee, ankle)) * 0.91;
  const lift: number = 0.19;
  const forward: number = Math.sqrt(
    radius ** 2 - (ankle.y + lift - hip.y) ** 2 - (ankle.x - hip.x) ** 2,
  );
  const finalAnkle: IAutoMovieVector3 = {
    x: ankle.x,
    y: ankle.y + lift,
    z: hip.z + forward,
  };
  const finalToe: IAutoMovieVector3 = vector.add(
    finalAnkle,
    vector.subtract(socket(seated, body, "toeLeft"), ankle),
  );
  const tilt: number = 7.5;
  const rotation = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(
    tilt,
  );
  const axis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    rotation,
    { x: 0, y: 0, z: 1 },
  );
  const centre: IAutoMovieVector3 = vector.addScaled(
    finalToe,
    axis,
    -0.88 * body.measure.footLength,
  );
  const frame: IAutoMovieRigidTransform = { position: centre, rotation };
  const project: ReturnType<typeof AutoMovieEngineRigidTransform.prepareLocalPoint> =
    AutoMovieEngineRigidTransform.prepareLocalPoint(frame);
  const relative: ReturnType<typeof AutoMovieEngineRigidTransform.prepareRelative> =
    AutoMovieEngineRigidTransform.prepareRelative(frame);
  const place: ReturnType<typeof AutoMovieEngineRigidTransform.preparePoint> =
    AutoMovieEngineRigidTransform.preparePoint(frame);
  const ready: number = 0.8;
  const opening: number = ready + 0.32;
  const clear: number = opening + 0.49;
  const dt: number = 0.04;
  const end: number = Math.ceil((start + clear + 0.17) / dt) * dt;
  const dwell: number = end - start - clear;
  const transportDuration: number = 1.2;
  const speed: number = 0.015625;
  const grip: IAutoMovieVector3 = socket(
    neutral.bones(wearer.subject)(0),
    body,
    "gripRight",
  );
  const rings: readonly ISockRing[] = [
    { depth: 0, width: 0.132, height: 0.203 },
    { depth: 0.11, width: 0.131, height: 0.20 },
    { depth: 0.25, width: 0.118, height: 0.162 },
    { depth: 0.348, width: 0.085, height: 0.12 },
  ];

  function sew(sections: readonly ISockRing[]): ISockFixture {
    const positions: IAutoMovieVector3[] = sections.flatMap(
      ({ depth: z, width, height }): IAutoMovieVector3[] => [
        place({ x: -width, y: -height, z }),
        place({ x: width, y: -height, z }),
        place({ x: width, y: height, z }),
        place({ x: -width, y: height, z }),
      ],
    );
    const indices: number[] = [];
    for (let ring: number = 0; ring < sections.length - 1; ++ring) {
      for (let vertex: number = 0; vertex < 4; ++vertex) {
        const a: number = 4 * ring + vertex;
        const b: number = 4 * ring + (vertex + 1) % 4;
        indices.push(a, b, b + 4, a, b + 4, a + 4);
      }
    }
    const cap: number = positions.length - 4;
    indices.push(cap, cap + 1, cap + 2, cap, cap + 2, cap + 3);
    const marker: IAutoMovieVector3 = positions[2]!;
    const helper: IAutoMovieMotionHumanPerformer = {
      ...wearer,
      subject: "holder",
      at: vector.subtract(marker, grip),
    };
    const corner: IAutoMovieVector3 = positions[3]!;
    const guide: IAutoMovieMotionHumanProp = {
      subject: "fabric-guide",
      frame: { position: corner, rotation: identity },
      points: {},
      motion(time: number): IAutoMovieRigidTransform {
        const push: number = 0.007 * Math.min(1, Math.max(0, (time - start) / clear));
        return {
          position: place({ ...project(corner), y: sections[0]!.height - push }),
          rotation: identity,
        };
      },
    };
    const anchors: IAutoMovieSoftAnchor[] = positions.map((_, particle): IAutoMovieSoftAnchor => ({
      id: `seam-${particle}`, particle, position: null,
      ...(particle === 2 ? {
        binding: { kind: "actor-bone", actor: helper.subject, bone: "rightHand", offset: body.surfaces.sockets.gripRight.point },
      } : particle === 3 ? {
        binding: { kind: "node", node: guide.subject, offset: origin },
      } : {}),
    }));
    return {
      helper,
      guide,
      sock: {
        subject: "sock",
        frame: { position: origin, rotation: identity },
        points: {},
        soft: {
          type: "indexed-cloth",
          version: 1,
          id: "knit-sock",
          units: "meter",
          rest: positions.flatMap(vector.toTuple),
          mass: positions.map((): number => 0.004),
          indices,
          rims: { cuff: 2 },
          anchors,
          states: [],
          colliders: [],
          wind: null,
          selfCollision: false,
          solver: {
            fixedStepDuration: dt,
            gravity: { x: 0, y: -2, z: 0 },
            drag: 0.06,
            iterations: 4,
            stretchCompliance: 0.004,
            referenceSpeed: 0.025,
            maxSteps: 256,
          },
        },
      },
    };
  }

  function perform(
    { helper, guide, sock }: ISockFixture,
    source?: AutoMovieMotionHumanPerformance,
    withdraw: boolean = false,
    transport?: "linear" | "accelerating" | "jump",
  ): AutoMovieMotionHumanPerformance {
    const particles = source?.soft(sock.subject);
    const holding = AutoMovieMotionHumanChain.subject(helper.subject).play({
      name: "hold",
      params: {},
      template(context: IAutoMovieMotionHumanActionContext): IAutoMovieMotionHumanPrepared {
        const phases = AutoMovieMotionHumanPhases.sequence(context, {
          phases: [{ name: "hold", length: end, fixed: true, event: false }],
        });
        return AutoMovieMotionHumanAuthoring.prepare(context, {
          phases,
          base: AutoMovieMotionHumanBase.entered(context, { phases }),
          parts: [],
        });
      },
    });
    const helperTrack = withdraw
      ? holding.play({
          name: "withdraw",
          params: {},
          template(context: IAutoMovieMotionHumanActionContext): IAutoMovieMotionHumanPrepared {
            const phases = AutoMovieMotionHumanPhases.sequence(context, {
              phases: [
                { name: "withdraw", length: 1, fixed: true, event: false },
                { name: "point", length: 0.2, fixed: true, event: false },
              ],
            });
            const shoulder: IAutoMovieVector3 = vector.add(
              helper.at,
              neutral.bones(wearer.subject)(0)[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition,
            );
            const raised = AutoMovieMotionHumanReach.point(context, {
              phases,
              times: { point: "point" },
              side: "right",
              target: {
                type: "world",
                transform: {
                  position: { ...shoulder, z: shoulder.z + 0.9 },
                  rotation: identity,
                },
              },
            });
            return AutoMovieMotionHumanAuthoring.prepare(context, {
              phases,
              base: AutoMovieMotionHumanBase.entered(context, { phases }),
              parts: [raised],
            });
          },
        })
      : holding;
    const threading = AutoMovieMotionHumanChain.subject(wearer.subject).play(sit).play({
      name: "thread", params: {},
      template(context: IAutoMovieMotionHumanActionContext): IAutoMovieMotionHumanPrepared {
        const phases = AutoMovieMotionHumanPhases.sequence(context, {
          phases: [
            { name: "approach", length: ready, fixed: true, event: false },
            { name: "ready", length: opening - ready, fixed: true, event: false },
            { name: "opening", length: clear - opening, fixed: true, event: false },
            { name: "clear", length: dwell, fixed: true, event: false },
          ],
        });
        return AutoMovieMotionHumanAuthoring.prepare(context, {
          phases, base: AutoMovieMotionHumanBase.entered(context, { phases }),
          parts: particles === undefined ? [] : [AutoMovieMotionHumanReach.thread(context, {
            phases, times: { opening: "opening", clear: "clear" }, limb: "leftLeg",
            garment: sock.subject, opening: "cuff",
            material: { ready: "ready", end: source!.end, sock: { particles } },
          })],
        });
      },
    });
    const wearerTrack = transport === undefined ? threading : threading.until({ type: "share", ratio: 1 }).play({
      name: "transport", anchor: "wearing", params: {},
      template(context: IAutoMovieMotionHumanActionContext): IAutoMovieMotionHumanPrepared {
        const phases = AutoMovieMotionHumanPhases.sequence(context, {
          phases: [{ name: "carry", length: transportDuration, fixed: true }],
        });
        const entered = AutoMovieMotionHumanBase.entered(context, { phases });
        return AutoMovieMotionHumanAuthoring.prepare(context, {
          phases, parts: [],
          accepts: { thread: [{ kind: "inertialize", window: { start: 1, end: 1 }, entry: 0, blend: 0 }] },
          base: {
            ...entered,
            contacts: [],
            tracks: entered.tracks.map((track) => {
              if (track.type !== "root") return track;
              const [x, y, z] = track.position.coefficients;
              return {
                ...track,
                position: {
                  times: [0, phases.end], width: 3,
                  ...(transport === "accelerating"
                    ? { degree: 3, coefficients: [x!, 0, speed / phases.end, 0, y!, 0, 0, 0, z!, 0, 0, 0] }
                    : { degree: 1, coefficients: [x! + (transport === "jump" ? 0.05 : 0), speed, y!, 0, z!, 0] }),
                },
              };
            }),
          },
        });
      },
    });
    return new AutoMovieMotionHumanPerformance({
      seed: "held sock",
      performers: [wearer, helper],
      props: [sock, guide],
      composition: AutoMovieEngineComposition.parallel(
        helperTrack.node,
        wearerTrack.node,
      ),
    });
  }

  const findings: string[] = [];
  const narrow: ISockFixture = sew([
    { ...rings[0]!, width: 0.022 },
    ...rings.slice(1),
  ]);
  const shallow: ISockFixture = sew(rings.slice(0, 2));
  for (const [name, variant] of [
    ["narrow cuff", narrow],
    ["shallow toe cap", shallow],
  ] as const) {
    const staged: AutoMovieMotionHumanPerformance = perform(variant);
    try {
      perform(variant, staged);
      findings.push(`the ${name} admitted the passage`);
    } catch (error) {
      if (!(error instanceof AutoMovieMotionHumanRefusal) || error.kind !== "affordance" ||
          error.axis !== "opening" || !error.reason.includes("clearance"))
        findings.push(`the ${name} refused for a different cause: ${String(error)}`);
    }
  }

  const garment: ISockFixture = sew(rings);
  const before: AutoMovieMotionHumanPerformance = perform(garment);
  let film: AutoMovieMotionHumanPerformance;
  try {
    film = perform(garment, before);
  } catch (error) {
    const fitted: unknown = error instanceof AutoMovieMotionHumanRefusal
      ? error.value
      : undefined;
    throw new Error(
      [...findings, String(error), JSON.stringify({ hip, knee, ankle, finalAnkle, centre, fitted })].join(
        "\n",
      ),
      { cause: error },
    );
  }
  const show = film.bones(wearer.subject);
  const holder = film.bones(garment.helper.subject);
  const read = film.soft(garment.sock.subject);
  const source = before.soft(garment.sock.subject);
  const readRim = film.softRim(garment.sock.subject, "cuff");
  const site: number = AutoMovieEngineFilmTolerance.SITE;
  const footShapes = body.colliders.segments.flatMap(
    ({ bone, offset, rotation, shapes }) => {
      if (bone !== "leftFoot" && bone !== "leftToes") return [];
      const index: number = AutoMovieEngineBoneIndex[bone];
      return shapes.map((shape) => ({
        bone,
        index,
        local: { position: offset, rotation },
        bounds: AutoMovieEnginePhysics.preparePhysicalShapeBounds(shape),
        clearance: AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance(
          shape,
        ),
      }));
    },
  );
  const samples: number[] = [
    start,
    start + ready,
    start + opening,
    start + clear,
    end,
  ];
  for (let i: number = 1; i < 48; ++i) samples.push(start + (end - start) * i / 48);
  for (const time of samples) {
    const posed: IAutoMovieResolvedBones = show(time);
    const toe: IAutoMovieVector3 = project(socket(posed, body, "toeLeft"));
    const heel: IAutoMovieVector3 = project(socket(posed, body, "heelLeft"));
    const rim: IAutoMovieVector3[] = readRim(time);
    const cloth: readonly number[] = read(time);
    const prior: readonly number[] = source(time);
    if (!vclose(socket(posed, body, "seat"), socket(seated, body, "seat"), site) ||
        !vclose(socket(posed, body, "heelRight"), socket(seated, body, "heelRight"), site) ||
        !vclose(socket(posed, body, "toeRight"), socket(seated, body, "toeRight"), site))
      findings.push(`the seat or opposite foot moved at ${time} s`);
    if (!vclose(rim[0]!, socket(holder(time), body, "gripRight"), site) ||
        !cloth.every((value, index): boolean => nclose(value, prior[index]!, site)))
      findings.push(`the wearer changed the separately pinned cloth at ${time} s`);
    if (time === start + ready && (heel.z >= 0 || toe.z >= 0))
      findings.push("the foot entered before the ready cue");
    if (time === start + opening && (!nclose(toe.z, 0, site) || heel.z >= -site ||
        !AutoMovieEnginePlanarGeometry.pointInPolygon(toe, rim.map(project))))
      findings.push("the toe did not cross the held cuff before the heel");
    if (time >= start + clear && (heel.z <= 0 || toe.z >= rings[rings.length - 1]!.depth))
      findings.push(`the heel or toe is outside the sock chamber at ${time} s`);
    for (const piece of footShapes) {
      const bone: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.bone(
        posed[piece.index]!,
      );
      const pose: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.prepareCompose(bone)(
        piece.local,
      );
      const clearance = piece.clearance(pose);
      if (rim.some((point, index): boolean => clearance(point, rim[(index + 1) % rim.length]!) <= 0))
        findings.push(`${piece.bone} intersects the actual cuff at ${time} s`);
      const box: IAutoMoviePropBox = piece.bounds(relative(pose));
      if (time >= start + clear && !withinRings(box, rings))
        findings.push(`${piece.bone} is outside a sewn chamber wall at ${time} s`);
    }
  }
  const seam: number = 9;
  if (Math.abs(read(start)[seam + 1]! - read(end)[seam + 1]!) <= AutoMovieEngineFilmTolerance.REFINEMENT)
    findings.push("the guided cuff corner did not deform the material during the action");

  const domain: IAutoMovieMotionHumanProp.ISoftDomain | undefined = garment.sock.soft;
  assert.ok(domain !== undefined && !("lattice" in domain));
  const transferTime: number = film.end;
  const transferred: AutoMovieMotionHumanPerformance = perform(
    {
      ...garment,
      sock: {
        ...garment.sock,
        soft: {
          ...domain,
          cuffHandoff: {
            at: transferTime,
            rim: "cuff",
            anchors: ["seam-2"],
            wearer: wearer.subject,
            side: "left",
          },
        },
      },
    },
    before,
    true,
  );
  const transferredBones = transferred.bones(wearer.subject);
  const transferredHolder = transferred.bones(garment.helper.subject);
  const transferredCloth = transferred.soft(garment.sock.subject);
  const transferredRim = transferred.softRim(garment.sock.subject, "cuff");
  const beforeRelease: readonly number[] = read(transferTime);
  const transferTolerance: number = AutoMovieEngineFilmTolerance.REFINEMENT;
  const incomingPin: IAutoMovieVector3 = readRim(transferTime)[0]!;
  const incomingFoot: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.bone(
    show(transferTime)[AutoMovieEngineBoneIndex.leftFoot]!,
  );
  const offset: IAutoMovieVector3 = AutoMovieEngineRigidTransform.prepareLocalPoint(incomingFoot)(
    incomingPin,
  );
  const heldTime: number = transferred.end;
  if (vector.distance(socket(transferredHolder(heldTime), body, "gripRight"), incomingPin) <= 2 * site)
    findings.push("the assistant did not leave the cuff after ownership changed");
  const outOfOrder: readonly number[] = [
    heldTime,
    transferTime,
    transferTime - domain.solver.fixedStepDuration / 2,
    heldTime,
  ];
  const clearanceSegments = prepareClothClearanceSegments(body);
  for (const time of outOfOrder) {
    const particles: readonly number[] = transferredCloth(time);
    const previous: readonly number[] = time < transferTime
      ? read(time)
      : beforeRelease;
    if (!particles.every((value, index): boolean => nclose(value, previous[index]!, transferTolerance)))
      findings.push(`the material moved across the ownership seam at ${time} s`);
    if (time < transferTime) continue;
    const posed: IAutoMovieResolvedBones = transferredBones(time);
    const foot: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.bone(
      posed[AutoMovieEngineBoneIndex.leftFoot]!,
    );
    const expected: IAutoMovieVector3 = AutoMovieEngineRigidTransform.preparePoint(foot)(
      offset,
    );
    if (!vclose(transferredRim(time)[0]!, expected, transferTolerance) ||
        !vclose(socket(posed, body, "heelLeft"), socket(show(transferTime), body, "heelLeft"), transferTolerance))
      findings.push(`the cuff or heel did not hold the placed ankle frame at ${time} s`);
    verifyClothClearance(
      particles,
      domain.indices,
      posed,
      clearanceSegments,
      time,
      findings,
    );
  }

  const carryCue = { of: "wearing", event: "carry" } as const;
  const cuff = (at: IAutoMovieMotionHumanProp.ICuffHandoff["at"]): ISockFixture => ({
    ...garment,
    sock: {
      ...garment.sock,
      soft: {
        ...domain,
        cuffHandoff: {
          at,
          rim: "cuff",
          anchors: ["seam-2"],
          wearer: wearer.subject,
          side: "left",
          motion: "constant-velocity",
        },
      },
    },
  });
  const moving: AutoMovieMotionHumanPerformance = perform(
    cuff(carryCue),
    before,
    true,
    "linear",
  );
  assert.equal(moving.time(carryCue), transferTime);
  const movingBones = moving.bones(wearer.subject);
  const movingHolder = moving.bones(garment.helper.subject);
  const movingCloth = moving.soft(garment.sock.subject);
  const movingRim = moving.softRim(garment.sock.subject, "cuff");
  const exactPin: IAutoMovieVector3 = movingRim(transferTime)[0]!;
  const holdingHand = moving.preparePerformer(garment.helper.subject).prepareBones(
    ["rightHand"],
  );
  const heldAtSeam: IAutoMovieVector3 = socket(
    holdingHand(transferTime),
    body,
    "gripRight",
  );
  if (!vector.equals(exactPin, heldAtSeam) || !vector.equals(exactPin, transferredRim(transferTime)[0]!))
    findings.push(`the translating seam changed the holder's exact first native target: ${JSON.stringify({ exactPin, heldAtSeam, stationaryPin: transferredRim(transferTime)[0] })}`);
  const finalCloth: readonly number[] = movingCloth(moving.end);
  const filmTimes: number[] = [
    moving.end,
    transferTime,
    transferTime - dt / 2,
    transferTime + dt / 2,
  ];
  for (let frame: number = 1; frame / 24 < moving.end - transferTime; ++frame)
    filmTimes.push(transferTime + frame / 24);
  filmTimes.push(moving.end, transferTime, moving.end);
  for (const time of filmTimes) {
    const particles: readonly number[] = movingCloth(time);
    const posed: IAutoMovieResolvedBones = movingBones(time);
    const pin: IAutoMovieVector3 = movingRim(time)[0]!;
    const hand: IAutoMovieVector3 = socket(
      movingHolder(time),
      body,
      "gripRight",
    );
    if (time <= transferTime && (!particles.every((value, i): boolean => nclose(value, read(time)[i]!, transferTolerance)) ||
        !vclose(pin, hand, transferTolerance)))
      findings.push(`the translating transfer altered the incoming material at ${time} s`);
    if (time < transferTime) continue;
    const foot: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.bone(
      posed[AutoMovieEngineBoneIndex.leftFoot]!,
    );
    const displacement: IAutoMovieVector3 = {
      x: speed * (time - transferTime),
      y: 0,
      z: 0,
    };
    if (!vclose(foot.position, vector.add(incomingFoot.position, displacement), transferTolerance) ||
        !qclose(foot.rotation, incomingFoot.rotation) ||
        !vclose(pin, vector.add(incomingPin, displacement), transferTolerance) ||
        !vclose(pin, AutoMovieEngineRigidTransform.preparePoint(foot)(offset), transferTolerance))
      findings.push(`the native cuff did not follow the translated displayed ankle at ${time} s`);
    if (time === moving.end && (vector.distance(pin, hand) <= 2 * site ||
        !particles.every((value, i): boolean => nclose(value, finalCloth[i]!, transferTolerance))))
      findings.push("the withdrawing holder retained the cuff or a repeated seek changed the native cloth");
    verifyClothClearance(
      particles,
      domain.indices,
      posed,
      clearanceSegments,
      time,
      findings,
    );
  }
  const refused = (axis: string, reason: string): ((error: unknown) => boolean) =>
    (error): boolean => error instanceof AutoMovieMotionHumanRefusal &&
      error.kind === "affordance" && error.axis === `sock.soft.cuffHandoff.${axis}` && error.reason.includes(reason);
  assert.throws(
    () =>
      perform(cuff({ ...carryCue, offset: dt / 2 }), undefined, true, "linear"),
    refused("at", "native cloth step"),
  );
  assert.throws(
    () => perform(cuff(carryCue), undefined, true, "accelerating"),
    refused("wearer", "constant-velocity display"),
  );
  assert.throws(
    () => perform(cuff(carryCue), undefined, true, "jump"),
    refused("at", "incoming ankle"),
  );
  await assert.rejects(
    moving.simulate({ start: transferTime + 0.2, end: transferTime + 0.4, subjects: [wearer.subject], released: [wearer.subject] }, { kind: "simulated" }),
    (error: unknown): boolean => error instanceof AutoMovieMotionHumanRefusal &&
      error.kind === "affordance" && error.axis === "window" && error.reason.includes("trajectory carrying sock"),
  );
  assert.deepEqual(findings, []);
}

/** Prepare the limb's fixed shape geometry before reading displayed poses. */
function prepareClothClearanceSegments(
  body: IAutoMovieMotionHumanBody,
): ISockClearanceSegment[] {
  return body.colliders.segments.flatMap(
    ({ bone, offset, rotation, shapes }): ISockClearanceSegment[] => {
      if (bone !== "leftLowerLeg" && bone !== "leftFoot" && bone !== "leftToes")
        return [];
      return [
        {
          bone,
          index: AutoMovieEngineBoneIndex[bone],
          local: { position: offset, rotation },
          shapes: shapes.map((shape) => AutoMovieEnginePhysics.prepareShapeContact(shape)),
        },
      ];
    },
  );
}

/** Compare native shin, foot and toe solids with each displayed material face. */
function verifyClothClearance(
  particles: readonly number[],
  indices: readonly number[],
  posed: IAutoMovieResolvedBones,
  segments: readonly ISockClearanceSegment[],
  time: number,
  findings: string[],
): void {
  const solids = segments.flatMap(({ bone, index, local, shapes }) => {
    const pose: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.prepareCompose(
      AutoMovieEngineRigidTransform.bone(posed[index]!),
    )(local);
    return shapes.map((geometry) => ({
      bone,
      pose,
      geometry,
      bounds: geometry.bounds(pose),
    }));
  });
  const skin: number = AutoMovieEngineFilmTolerance.REFINEMENT / 2;
  for (let face: number = 0; face < indices.length; face += 3) {
    const vertices: IAutoMovieVector3[] = indices.slice(face, face + 3).map(
      (particle): IAutoMovieVector3 => ({
        x: particles[3 * particle]!,
        y: particles[3 * particle + 1]!,
        z: particles[3 * particle + 2]!,
      }),
    );
    const centre: IAutoMovieVector3 = vector.mean(vertices);
    const [a, b, c] = vertices;
    const normal: IAutoMovieVector3 = vector.normalize(
      vector.cross(vector.subtract(b!, a!), vector.subtract(c!, a!)),
    );
    const prism = AutoMovieEnginePhysicalHullFaces.build(
      vertices.flatMap((point): IAutoMovieVector3[] => {
        const local: IAutoMovieVector3 = vector.subtract(point, centre);
        return [
          vector.addScaled(local, normal, skin),
          vector.addScaled(local, normal, -skin),
        ];
      }),
    );
    const cloth = AutoMovieEnginePhysics.prepareShapeContact({
      id: "cuff-face",
      material: "cloth",
      kind: "hull",
      transform: { position: origin, rotation: identity },
      points: prism.vertices,
      hull: { ...prism, buried: 0 },
    });
    const facePose: IAutoMovieRigidTransform = {
      position: centre,
      rotation: identity,
    };
    const faceBounds: IAutoMoviePropBox = cloth.bounds(facePose);
    for (const { bone, pose, geometry, bounds } of solids) {
      const distance: number = AutoMovieEnginePhysics.readShapePairContact(
        geometry,
        cloth,
        pose,
        facePose,
        [bounds, faceBounds],
      ).distance;
      if (distance <= 0) findings.push(`${bone} overlaps cloth face ${face / 3} at ${time} s by ${-distance} m`);
    }
  }
}

/** The sewn box sections taper monotonically toward the closed toe end. */
function withinRings({ min, max }: IAutoMoviePropBox, rings: readonly ISockRing[]): boolean {
  const next: number = rings.findIndex(({ depth }): boolean => depth >= max.z);
  if (min.z <= 0 || next <= 0) return false;
  const before: ISockRing = rings[next - 1]!;
  const after: ISockRing = rings[next]!;
  const share: number = (max.z - before.depth) / (after.depth - before.depth);
  const width: number = before.width + share * (after.width - before.width);
  const height: number = before.height + share * (after.height - before.height);
  return min.x > -width && max.x < width && min.y > -height && max.y < height;
}

function socket(bones: IAutoMovieResolvedBones, body: IAutoMovieMotionHumanBody, name: AutoMovieHumanoidSocket): IAutoMovieVector3 {
  const site = body.surfaces.sockets[name];
  return AutoMovieEngineRigidTransform.preparePoint(
    AutoMovieEngineRigidTransform.bone(bones[AutoMovieEngineBoneIndex[site.bone]]!),
  )(site.point);
}

interface ISockClearanceSegment {
  bone: string;
  index: number;
  local: IAutoMovieRigidTransform;
  shapes: readonly ReturnType<typeof AutoMovieEnginePhysics.prepareShapeContact>[];
}

interface ISockFixture {
  helper: IAutoMovieMotionHumanPerformer;
  guide: IAutoMovieMotionHumanProp;
  sock: IAutoMovieMotionHumanProp;
}

interface ISockRing {
  depth: number;
  width: number;
  height: number;
}

const vector: typeof AutoMovieEngineVector3 = AutoMovieEngineVector3;
const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const identity: IAutoMovieRigidTransform["rotation"] = { ...origin, w: 1 };
