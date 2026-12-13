import assert from "node:assert/strict";
import { describe, test } from "vitest";
import {
  AutoMovieEngineCompositionContact,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanSegment,
  IAutoMoviePose,
  IAutoMovieResolveContactEvents,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareHumanColliderPlacement } from "../collider-placement/prepareHumanColliderPlacement";
import { arrestHumanStrikes } from "./arrestHumanStrikes";
import { computeBodyReach } from "./arrest-human-strikes/computeBodyReach";
import { encloseCurveRange } from "./arrest-human-strikes/encloseCurveRange";
import { prepareBodyBounds } from "./arrest-human-strikes/prepareBodyBounds";

describe("human strike scan swept bounds (#4774)", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");

  test("computeBodyReach encloses every placed collider point from posture.root in posed stances", () => {
    const reach: number = computeBodyReach(body);
    assert.ok(reach > 0.5 && reach < 2.5);

    const readBones: ReturnType<typeof preparePoseBones> = preparePoseBones(body);
    const placeColliders: ReturnType<typeof prepareHumanColliderPlacement> =
      prepareHumanColliderPlacement(body);
    const root: IAutoMovieVector3 = { x: 2.5, y: 0.9, z: -1.3 };
    const pose: IAutoMoviePose = {
      skeleton: body.skeleton.id,
      root: {
        translation: root,
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      },
      joints: [
        { bone: "rightUpperArm", flexion: 120, abduction: 30, twist: 0 },
        { bone: "leftUpperLeg", flexion: 75, abduction: 15, twist: 0 },
      ],
    };
    const bones: IAutoMovieResolvedBones = readBones(pose);
    for (const placed of placeColliders(bones)) {
      for (const shape of placed.shapes) {
        const centre: IAutoMovieVector3 =
          AutoMovieEngineRigidTransform.preparePoint(placed.pose)(
            shape.transform.position,
          );
        const distance: number = AutoMovieEngineVector3.distance(centre, root);
        assert.ok(
          distance <= reach,
          `${placed.bone}/${shape.id} distance ${distance} exceeds reach ${reach}`,
        );
      }
    }
  });

  test("encloseCurveRange bounds a cubic root curve conservatively without sampling", () => {
    // x(t) = t^3 - t on [0, 1] has minimum -2/(3*sqrt(3)) ~= -0.3849 at t = 1/sqrt(3).
    // y(t) = 0.9 + 0.2*t, z(t) = -2 + t^2.
    const curve: IAutoMovieMotionHumanPreparedCurve = {
      degree: 3,
      width: 3,
      times: [0, 1],
      coefficients: [
        0, -1, 0, 1,
        0.9, 0.2, 0, 0,
        -2, 0, 1, 0,
      ],
    };
    const box: IAutoMovieResolveContactEvents.IBounds | undefined =
      encloseCurveRange(curve, 0, 1);
    assert.ok(box !== undefined);
    for (let i: number = 0; i <= 100; ++i) {
      const t: number = i / 100;
      const x: number = t * t * t - t;
      const y: number = 0.9 + 0.2 * t;
      const z: number = -2 + t * t;
      assert.ok(x >= box.min.x - 1e-12 && x <= box.max.x + 1e-12);
      assert.ok(y >= box.min.y - 1e-12 && y <= box.max.y + 1e-12);
      assert.ok(z >= box.min.z - 1e-12 && z <= box.max.z + 1e-12);
    }
  });

  test("isolated fighter islands skip distant bodies completely and match unbounded events bit-exact", () => {
    const reach: number = computeBodyReach(body);
    const standingPose: IAutoMoviePose = {
      skeleton: body.skeleton.id,
      root: null,
      joints: [],
    };
    function stillPerson(
      subject: string,
      x: number,
    ): Pick<
      IAutoMovieMotionHumanSegment.IPerson,
      "performer" | "initial" | "standing" | "ready" | "layers" | "overlays"
    > {
      return {
        performer: {
          subject,
          body,
          at: { x, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
        initial: {
          root: { x, y: 0, z: 0 },
          yaw: 0,
          pitch: 0,
          roll: 0,
          joints: {},
          limbs: {},
        },
        standing: standingPose,
        overlays: [],
        layers: [],
      };
    }

    const distantAtCounts: number[] = [];
    function makeBody(
      subject: string,
      x: number,
      withBounds: boolean,
      counterIndex?: number,
    ): IAutoMovieResolveContactEvents.IBody {
      const person: ReturnType<typeof stillPerson> = stillPerson(subject, x);
      const boundsReader: (
        from: number,
        to: number,
      ) => IAutoMovieResolveContactEvents.IBounds | undefined = prepareBodyBounds(
        person,
        [],
        (): boolean => true,
        reach,
      );
      const center: IAutoMovieVector3 = { x, y: 1.0, z: 0 };
      const radius: number = 0.25;
      function distance(point: IAutoMovieVector3): number {
        return AutoMovieEngineVector3.distance(point, center) - radius;
      }
      return {
        id: subject,
        ...(withBounds ? { bounds: boundsReader } : {}),
        at(): IAutoMovieResolveContactEvents.IBodyFrame {
          if (counterIndex !== undefined)
            distantAtCounts[counterIndex] =
              (distantAtCounts[counterIndex] ?? 0) + 1;
          return { distance };
        },
        distance(point: IAutoMovieVector3): number {
          if (counterIndex !== undefined)
            distantAtCounts[counterIndex] =
              (distantAtCounts[counterIndex] ?? 0) + 1;
          return distance(point);
        },
        speed:
          (): IAutoMovieResolveContactEvents.Speed =>
          (): number =>
            0,
      };
    }

    function makeWeapon(
      withBounds: boolean,
    ): IAutoMovieResolveContactEvents.IWeapon {
      const radius: number = 0.05;
      const speed: number = 2;
      function position(t: number): IAutoMovieVector3 {
        return {
          x: 0.2 + speed * t,
          y: 1.0,
          z: 0,
        };
      }
      return {
        id: "striker|0:fist",
        owner: "striker",
        radius,
        start: 0,
        end: 1,
        position,
        ...(withBounds
          ? {
              bounds(
                from: number,
                to: number,
              ): IAutoMovieResolveContactEvents.IBounds {
                const mid: number = (from + to) / 2;
                const p: IAutoMovieVector3 = position(mid);
                const pad: number =
                  radius + speed * ((to - from) / 2) * (1 + 4 * Number.EPSILON);
                return {
                  min: { x: p.x - pad, y: p.y - pad, z: p.z - pad },
                  max: { x: p.x + pad, y: p.y + pad, z: p.z + pad },
                };
              },
            }
          : {}),
        speed:
          (): IAutoMovieResolveContactEvents.Speed =>
          (): number =>
            speed,
      };
    }

    const boundedBodies: IAutoMovieResolveContactEvents.IBody[] = [
      makeBody("striker", 0, true),
      makeBody("target", 1.0, true),
      ...Array.from(
        { length: 16 },
        (_: unknown, i: number): IAutoMovieResolveContactEvents.IBody =>
          makeBody(`bystander-${i}`, 20 + i * 5, true, i),
      ),
    ];
    const unboundedBodies: IAutoMovieResolveContactEvents.IBody[] = [
      makeBody("striker", 0, false),
      makeBody("target", 1.0, false),
      ...Array.from(
        { length: 16 },
        (_: unknown, i: number): IAutoMovieResolveContactEvents.IBody =>
          makeBody(`bystander-${i}`, 20 + i * 5, false),
      ),
    ];

    const boundedEvents: readonly IAutoMovieResolveContactEvents.IEvent[] =
      AutoMovieEngineCompositionContact.prepareResolveEvents({
        weapons: [makeWeapon(true)],
        bodies: boundedBodies,
        step: 1 / 60,
      })(0, 1);
    const unboundedEvents: readonly IAutoMovieResolveContactEvents.IEvent[] =
      AutoMovieEngineCompositionContact.prepareResolveEvents({
        weapons: [makeWeapon(false)],
        bodies: unboundedBodies,
        step: 1 / 60,
      })(0, 1);

    assert.deepStrictEqual(boundedEvents, unboundedEvents);
    assert.equal(boundedEvents.length, 1);
    assert.equal(boundedEvents[0]!.against, "target");
    assert.equal(
      distantAtCounts.reduce((sum: number, n: number): number => sum + n, 0),
      0,
    );

    // Scaling guard: N=10 vs N=200 distant non-overlapping bystanders perform
    // zero narrow evaluations on every bystander and identical work on fighters.
    function runCrowd(bystanderCount: number): readonly [number, number] {
      let fighterReads: number = 0;
      let bystanderReads: number = 0;
      const striker: IAutoMovieResolveContactEvents.IBody = makeBody("striker", 0, true);
      const targetBase: IAutoMovieResolveContactEvents.IBody = makeBody("target", 1.0, true);
      const target: IAutoMovieResolveContactEvents.IBody = {
        ...targetBase,
        at(t: number, stops: IAutoMovieResolveContactEvents.IStops): IAutoMovieResolveContactEvents.IBodyFrame {
          ++fighterReads;
          return targetBase.at!(t, stops);
        },
      };
      const bystanders: IAutoMovieResolveContactEvents.IBody[] = Array.from(
        { length: bystanderCount },
        (_: unknown, i: number): IAutoMovieResolveContactEvents.IBody => {
          const base: IAutoMovieResolveContactEvents.IBody = makeBody(
            `crowd-${i}`,
            25 + i * 4,
            true,
          );
          return {
            ...base,
            at(t: number, stops: IAutoMovieResolveContactEvents.IStops): IAutoMovieResolveContactEvents.IBodyFrame {
              ++bystanderReads;
              return base.at!(t, stops);
            },
            distance(
              point: IAutoMovieVector3,
              t: number,
              stops: IAutoMovieResolveContactEvents.IStops,
            ): number {
              ++bystanderReads;
              return base.distance(point, t, stops);
            },
          };
        },
      );
      const events: readonly IAutoMovieResolveContactEvents.IEvent[] =
        AutoMovieEngineCompositionContact.prepareResolveEvents({
          weapons: [makeWeapon(true)],
          bodies: [striker, target, ...bystanders],
          step: 1 / 60,
        })(0, 1);
      assert.deepStrictEqual(events, boundedEvents);
      return [fighterReads, bystanderReads];
    }

    const [fighter10, crowd10]: readonly [number, number] = runCrowd(10);
    const [fighter200, crowd200]: readonly [number, number] = runCrowd(200);
    assert.equal(crowd10, 0);
    assert.equal(crowd200, 0);
    assert.equal(fighter200, fighter10);

    // Zero-overlap guard: a weapon outside every body's swept bounds executes
    // zero narrow-phase body reads across all 50 bodies.
    let zeroOverlapReads: number = 0;
    const remoteBodies: IAutoMovieResolveContactEvents.IBody[] = Array.from(
      { length: 50 },
      (_: unknown, i: number): IAutoMovieResolveContactEvents.IBody => {
        const base: IAutoMovieResolveContactEvents.IBody = makeBody(
          `remote-${i}`,
          50 + i * 4,
          true,
        );
        return {
          ...base,
          at(t: number, stops: IAutoMovieResolveContactEvents.IStops): IAutoMovieResolveContactEvents.IBodyFrame {
            ++zeroOverlapReads;
            return base.at!(t, stops);
          },
          distance(
            point: IAutoMovieVector3,
            t: number,
            stops: IAutoMovieResolveContactEvents.IStops,
          ): number {
            ++zeroOverlapReads;
            return base.distance(point, t, stops);
          },
        };
      },
    );
    const remoteEvents: readonly IAutoMovieResolveContactEvents.IEvent[] =
      AutoMovieEngineCompositionContact.prepareResolveEvents({
        weapons: [makeWeapon(true)],
        bodies: remoteBodies,
        step: 1 / 60,
      })(0, 1);
    assert.equal(remoteEvents.length, 0);
    assert.equal(zeroOverlapReads, 0);
  });

  test("arrestHumanStrikes skips weapon windows cut away before they begin", () => {
    const standingPose: IAutoMoviePose = {
      skeleton: body.skeleton.id,
      root: null,
      joints: [],
    };
    const motion: IAutoMovieMotionHumanPrepared = {
      end: 1.0,
      events: [],
      contacts: [],
      tracks: [],
      inputs: [],
      claims: [],
      defaults: [],
      variations: [],
      holds: [],
      wears: [],
      mounts: [],
      drives: [],
      launches: [],
      cues: [],
      weapons: [
        {
          id: "rightArm.upperArm",
          bone: "rightUpperArm",
          tip: { x: 0, y: -0.2, z: 0 },
          tail: { x: 0, y: 0, z: 0 },
          radius: 0.05,
          start: 0.6,
          end: 0.8,
          speed: 3,
        },
      ],
      modifiers: [],
      limits: [],
      forces: [],
      flights: 0,
      interrupts: {},
    };
    const posture = {
      root: { x: 0, y: 0, z: 0 },
      yaw: 0,
      pitch: 0,
      roll: 0,
      joints: {},
      limbs: {},
    };
    const shown = { posture, fits: { leaf: [], carried: {} } };
    const segment: IAutoMovieMotionHumanSegment = {
      id: "cut-strike",
      index: 0,
      name: "punch",
      params: {},
      offset: 1.0,
      entryTime: 1.0,
      entry: 0,
      end: 1.4, // Cut before weapon window [1.6, 1.8] even begins.
      motion,
      context: {} as IAutoMovieMotionHumanSegment["context"],
      composed: {
        motion,
        read: () => shown,
        representative: (seconds: number): number => seconds,
        own: () => posture,
        leaf: () => shown,
      },
      stops: [],
    };
    const person = {
      performer: {
        subject: "bea",
        body,
        at: { x: 0, y: 0, z: 0 },
        yaw: 0,
        proficiency: { type: "level", level: "trained" as const },
      },
      initial: posture,
      standing: standingPose,
      segments: [segment],
      holds: [],
      overlays: [],
      layers: [],
    } as unknown as IAutoMovieMotionHumanSegment.IPerson;
    const state = {
      people: [person],
    } as unknown as IHumanPerformanceState;
    assert.deepStrictEqual(arrestHumanStrikes(state), []);
  });
});
