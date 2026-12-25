import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameDerived,
  IAutoMovieResolvedStaging,
  IAutoMovieRig,
  IAutoMovieStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { EXCAVATOR_DIGS_STAGING } from "../internal/test/EXCAVATOR_DIGS_STAGING";
import { HORSE_TROTS_STAGING } from "../internal/test/HORSE_TROTS_STAGING";
import { PERSON_LIFTS_STAGING } from "../internal/test/PERSON_LIFTS_STAGING";
import { acceptStaged } from "../internal/test/acceptStaged";
import { readStaged } from "../internal/test/readStaged";
import { AutoMovieKinematicsFrameReading } from "./AutoMovieKinematicsFrameReading";
import { AutoMovieKinematicsRigAdmission } from "./AutoMovieKinematicsRigAdmission";
import { AutoMovieKinematicsTreeSweep } from "./AutoMovieKinematicsTreeSweep";

describe("Where a frame is", (): void => {
  const place = (declared: IAutoMovieStaging, frames: (find: (site: string) => IAutoMovieResolvedFrame) => readonly IAutoMovieResolvedFrame[]): IAutoMovieStagingResult<readonly AutoMovieKinematicsFrameReading.IPlaced[]> => {
    const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged(declared));
    const links = staging.bodies.map((body, index) => acceptStaged(AutoMovieKinematicsTreeSweep.sweep({
      rig: body.rig, want: {},
      pose: {
        body: index, root: declared.bodies[index]?.start?.place ?? { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        values: Float64Array.from(body.rig.coordinates, (one) => one.rest), velocity: null, rates: null,
      },
    })));
    const find = (site: string): IAutoMovieResolvedFrame => {
      const number: number = staging.bodies[1]?.rig.sites.findIndex((one) => one.id === site) ?? -1;
      const on = staging.bodies[1]?.rig.rig.sites?.find((one) => one.id === site)?.on;
      assert.ok(on?.type === "link");
      return { type: "fixed", body: 1, link: staging.bodies[1]?.rig.sites[number]?.link ?? -1, site: number, transform: on.frame };
    };
    return AutoMovieKinematicsFrameReading.place({ bodies: staging.bodies, relations: [], loose: [], frames: frames(find), links, bases: null, kept: [], tolerance: staging.staging.tolerance.distance });
  };

  test("a frame between two sites lies in their middle, on any rig", (): void => {
    const cases: readonly (readonly [staging: IAutoMovieStaging, one: string, two: string])[] = [
      [PERSON_LIFTS_STAGING, "left-sole", "right-sole"], [HORSE_TROTS_STAGING, "fore-left-hoof", "hind-right-hoof"], [EXCAVATOR_DIGS_STAGING, "track-left", "track-right"],
    ];
    for (const [declared, one, two] of cases) {
      const [first, second, middle] = acceptStaged(place(declared, (find) => {
        const of = [find(one), find(two)];
        return [...of, { type: "derived", of, bodies: new Int32Array(), statements: new Int32Array(), moment: -1, rule: { type: "between", members: [one, two].map((frame) => ({ frame: { type: "body", body: "x", frame }, weight: 1 })) } }];
      }));
      assert.ok(first && second && middle);
      for (const axis of ["x", "y", "z"] as const)
        assert.ok(Math.abs(middle.at.position[axis] - (first.at.position[axis] + second.at.position[axis]) / 2) < 1e-9);
      assert.equal(middle.velocity, null);
    }
  });

  test("place evaluates offset, aligned, aimed, carried, mass, held, and projected frames across unrelated rigs, scales, and orientations", (): void => {
    const yaw = AutoMovieGeometryQuaternion.fromAxisAngleVector({ x: 0, y: Math.PI / 3, z: 0 });
    const pitch = AutoMovieGeometryQuaternion.fromAxisAngleVector({ x: -Math.PI / 6, y: 0, z: 0 });
    const tilted = AutoMovieGeometryQuaternion.normalize(AutoMovieGeometryQuaternion.multiply(yaw, pitch));
    for (const scale of [0.01, 1, 100]) {
      const groundRig: IAutoMovieRig = {
        type: "rig",
        id: `slab-${scale}`,
        materials: [{ id: "earth", friction: 0.8, restitution: 0, compliance: 0, damping: 0 }],
        links: [{
          id: "floor",
          mass: null,
          solids: [{
            id: "top",
            kind: "box",
            material: "earth",
            halfExtents: { x: 10 * scale, y: scale, z: 10 * scale },
            transform: { position: { x: 0, y: -scale, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          }],
        }],
      };
      const blockRig: IAutoMovieRig = {
        type: "rig",
        id: `carrier-${scale}`,
        links: [{
          id: "base",
          solids: [],
          mass: {
            mass: 12 * scale,
            centre: { x: 0.2 * scale, y: 0.5 * scale, z: -0.1 * scale },
            moments: { x: scale * scale, y: scale * scale, z: scale * scale },
            products: { x: 0, y: 0, z: 0 },
          },
        }],
        sites: [{ id: "pin", on: { type: "link", id: "base", frame: { position: { x: scale, y: 2 * scale, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } }, surface: { type: "point" } }],
      };
      const [ground, carrier] = [
        acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: groundRig })),
        acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: blockRig })),
      ];
      const rootA = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
      const rootB = { position: { x: 3 * scale, y: 4 * scale, z: -2 * scale }, rotation: tilted };
      const links = [
        acceptStaged(AutoMovieKinematicsTreeSweep.sweep({ rig: ground, want: {}, pose: { body: 0, root: rootA, values: new Float64Array(0), velocity: null, rates: null } })),
        acceptStaged(AutoMovieKinematicsTreeSweep.sweep({ rig: carrier, want: { mass: true }, pose: { body: 1, root: rootB, values: new Float64Array(0), velocity: null, rates: null } })),
      ];
      const origin: IAutoMovieResolvedFrame = { type: "fixed", body: -1, link: -1, site: -1, transform: rootA };
      const pin: IAutoMovieResolvedFrame = { type: "fixed", body: 1, link: 0, site: 0, transform: { position: { x: scale, y: 2 * scale, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } };
      const offsetFrame: IAutoMovieResolvedFrameDerived = {
        type: "derived", of: [pin], bodies: new Int32Array(), statements: new Int32Array(), moment: -1,
        rule: { type: "offset", from: { type: "world" }, by: { position: { x: 0, y: scale, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
      };
      const alignedFrame: IAutoMovieResolvedFrameDerived = {
        type: "derived", of: [origin, pin], bodies: new Int32Array(), statements: new Int32Array(), moment: -1,
        rule: { type: "aligned", place: { type: "world" }, attitude: { type: "world" } },
      };
      const aimedFrame: IAutoMovieResolvedFrameDerived = {
        type: "derived", of: [origin, pin], bodies: new Int32Array(), statements: new Int32Array(), moment: -1,
        rule: { type: "aimed", from: { type: "world" }, toward: { type: "world" }, axis: { x: 0, y: 0, z: 1 }, upright: { axis: { x: 0, y: 1, z: 0 }, toward: { x: 0, y: 1, z: 0 } } },
      };
      const carriedFrame: IAutoMovieResolvedFrameDerived = {
        type: "derived", of: [origin, pin, offsetFrame], bodies: new Int32Array(), statements: new Int32Array(), moment: -1,
        rule: { type: "carried", frame: { type: "world" }, from: { type: "world" }, to: { type: "world" } },
      };
      const massFrame: IAutoMovieResolvedFrameDerived = {
        type: "derived", of: [], bodies: Int32Array.of(1), statements: new Int32Array(), moment: -1,
        rule: { type: "mass", bodies: ["carrier"] },
      };
      const heldFrame: IAutoMovieResolvedFrameDerived = {
        type: "derived", of: [pin], bodies: new Int32Array(), statements: new Int32Array(), moment: 0,
        rule: { type: "held", frame: { type: "world" }, at: { type: "instant", id: "start" } },
      };
      const projectedFrame: IAutoMovieResolvedFrameDerived = {
        type: "derived", of: [pin], bodies: Int32Array.of(0), statements: new Int32Array(), moment: -1,
        rule: { type: "projected", from: { type: "world" }, onto: ["floor"], direction: { x: 0, y: -1, z: 0 } },
      };
      const keptAt = { position: { x: -scale, y: scale, z: scale }, rotation: yaw };
      const placed = acceptStaged(AutoMovieKinematicsFrameReading.place({
        bodies: [{ rig: ground }, { rig: carrier }],
        relations: [],
        loose: [],
        frames: [pin, offsetFrame, alignedFrame, aimedFrame, carriedFrame, massFrame, heldFrame, projectedFrame],
        links,
        bases: null,
        kept: [{ frame: heldFrame, at: keptAt }],
        tolerance: 1e-4 * scale,
      }));
      const [pPin, pOffset, pAligned, pAimed, pCarried, pMass, pHeld, pProj] = placed;
      assert.ok(pPin && pOffset && pAligned && pAimed && pCarried && pMass && pHeld && pProj);
      // Offset moves along rotated +Y by scale.
      const offsetDelta = AutoMovieGeometryVector3.subtract(pOffset.at.position, pPin.at.position);
      const expectedStep = AutoMovieGeometryQuaternion.rotateVector(tilted, { x: 0, y: scale, z: 0 });
      assert.ok(AutoMovieGeometryVector3.distance(offsetDelta, expectedStep) < 1e-9 * scale);
      // Aligned keeps origin position and pin rotation.
      assert.ok(AutoMovieGeometryVector3.length(pAligned.at.position) < 1e-12 * scale);
      assert.ok(Math.abs(AutoMovieGeometryQuaternion.dot(pAligned.at.rotation, tilted)) > 1 - 1e-12);
      // Aimed +Z points from origin toward pin.
      const aimedZ = AutoMovieGeometryQuaternion.rotateVector(pAimed.at.rotation, { x: 0, y: 0, z: 1 });
      const dirToPin = AutoMovieGeometryVector3.normalize(pPin.at.position);
      assert.ok(AutoMovieGeometryVector3.dot(aimedZ, dirToPin) > 1 - 1e-9);
      // Carried moves origin by the world displacement between pin and offset (same attitude `tilted`).
      assert.ok(AutoMovieGeometryVector3.distance(pCarried.at.position, expectedStep) < 1e-9 * scale);
      // Mass frame matches rotated centre of mass of carrier.
      const expectedMass = AutoMovieGeometryVector3.add(rootB.position, AutoMovieGeometryQuaternion.rotateVector(tilted, { x: 0.2 * scale, y: 0.5 * scale, z: -0.1 * scale }));
      assert.ok(AutoMovieGeometryVector3.distance(pMass.at.position, expectedMass) < 1e-9 * scale);
      // Held recalls kept transform verbatim.
      assert.deepEqual(pHeld.at, keptAt);
      // Projected lands on top surface y = 0 directly below pin.
      assert.ok(Math.abs(pProj.at.position.y) < 1e-6 * scale);
      assert.ok(Math.abs(pProj.at.position.x - pPin.at.position.x) < 1e-6 * scale);
      assert.ok(Math.abs(pProj.at.position.z - pPin.at.position.z) < 1e-6 * scale);
    }
  });

  test("delay shifts delayed frames by their lag, clamps before body arrival, and leaves other frames at the asked second", (): void => {
    const fixedBodyA: IAutoMovieResolvedFrame = { type: "fixed", body: 0, link: 0, site: -1, transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } };
    const fixedBodyB: IAutoMovieResolvedFrame = { type: "fixed", body: 1, link: 0, site: -1, transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } };
    for (const timeScale of [0.05, 1, 50]) {
      const lag = 0.4 * timeScale;
      const startB = 1.0 * timeScale;
      const delayed: IAutoMovieResolvedFrameDerived = {
        type: "derived",
        of: [{ type: "derived", of: [fixedBodyA, fixedBodyB], bodies: new Int32Array(), statements: new Int32Array(), moment: -1, rule: { type: "aligned", place: { type: "world" }, attitude: { type: "world" } } }],
        bodies: new Int32Array(),
        statements: new Int32Array(),
        moment: -1,
        rule: { type: "delayed", frame: { type: "world" }, seconds: lag },
      };
      const nonDelayed: IAutoMovieResolvedFrameDerived = {
        type: "derived", of: [fixedBodyA], bodies: new Int32Array(), statements: new Int32Array(), moment: -1,
        rule: { type: "offset", from: { type: "world" }, by: { position: { x: 1, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
      };
      const firstOf = (body: number): number => (body === 1 ? startB : 0);
      // Before startB + lag, the frame waits at startB on the right side.
      const waiting = AutoMovieKinematicsFrameReading.delay(delayed, startB + 0.5 * lag, "left", 0, firstOf);
      assert.equal(waiting.stands, true);
      assert.equal(waiting.side, "right");
      assert.ok(Math.abs(waiting.second - startB) < 1e-12 * timeScale);
      // After startB + lag, it reads at second - lag with the requested side.
      const active = AutoMovieKinematicsFrameReading.delay(delayed, startB + 2 * lag, "left", 0, firstOf);
      assert.equal(active.stands, false);
      assert.equal(active.side, "left");
      assert.ok(Math.abs(active.second - (startB + lag)) < 1e-12 * timeScale);
      // A non-delayed frame stays at the asked second and side.
      const plain = AutoMovieKinematicsFrameReading.delay(nonDelayed, 2 * timeScale, "right", 0, firstOf);
      assert.deepEqual(plain, { second: 2 * timeScale, side: "right", stands: false });
    }
  });
});
