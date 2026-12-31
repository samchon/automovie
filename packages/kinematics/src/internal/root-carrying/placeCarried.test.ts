import { AutoMovieGeometryModel } from "@automovie/geometry";
import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMovieResolvedPose,
  IAutoMovieRig,
  IAutoMovieStagedMotion,
} from "@automovie/interface";
import { AutoMoviePhysicsClearancePreparing, AutoMoviePhysicsClearanceProof } from "@automovie/physics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsFramePlaying } from "../../services/AutoMovieKinematicsFramePlaying";
import { AutoMovieKinematicsLinkTravel } from "../../services/AutoMovieKinematicsLinkTravel";
import { placeFramesIn } from "../frame-moving/placeFramesIn";
import { partModelRig } from "../rig-making/partModelRig";
import { admitRig } from "../staging-reading/admitRig";
import { acceptStaged } from "../test/acceptStaged";
import { playStated } from "../test/playStated";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { turnBy } from "../test/trial/turnBy";
import { withTimed } from "../test/trial/withTimed";
import { placeCarried } from "./placeCarried";

const IDENTITY = TRIAL_ORIGIN;

/** Build a part leaf whose site `grip` and port `peg` move along local +X from 0.1 m to 0.2 m via `IAutoMoviePartForm`. */
function makeMovingOffsetPart(rotatedPort: boolean = false): IAutoMoviePartLeaf {
  const extrude = (xMax: number) => ({
    type: "extrusion" as const,
    depth: 0.04,
    outer: [
      { x: 0, y: -0.02 },
      { x: xMax, y: -0.02 },
      { x: xMax, y: 0.02 },
      { x: 0, y: 0.02 },
    ],
  });
  const portRot: readonly [number, number, number, number] = rotatedPort
    ? [0, 0, Math.SQRT1_2, Math.SQRT1_2]
    : [0, 0, 0, 1];
  return {
    type: "leaf",
    element: {
      shape: extrude(0.1),
      weight: { type: "measured", kg: 1 },
      color: "#808080",
      roughness: 0.5,
    },
    ports: {
      base: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
      peg: { frame: { xyz: [0.1, 0, 0], xyzw: portRot }, accepts: "both" },
    },
    sites: {
      grip: {
        frame: { xyz: [0.1, 0, 0], xyzw: [0, 0, 0, 1] },
        surface: { type: "round", radius: 0.01 },
      },
    },
    form: {
      control: "shift",
      follows: { solid: true, ports: true, mass: "kept" },
      rows: [
        { at: 0 },
        {
          at: 1,
          shape: extrude(0.2),
          sites: { grip: [0.2, 0, 0] },
          ports: { peg: [0.2, 0, 0] },
        },
      ],
    },
  };
}

describe("Moving sites and rigid grip composition (#8173)", (): void => {
  test("composes H G S^-1 and exact p' = h' - omega x (R s) - R s' for +90 deg Z turn and moving local offset", (): void => {
    const assembled = AutoMovieGeometryModel.assemblePart({
      id: "moving-offset",
      root: { part: makeMovingOffsetPart(false) },
    });
    assert.ok(assembled.success, JSON.stringify(assembled.success ? [] : assembled.errors));
    const made = partModelRig(assembled.value);
    assert.ok(made.success, JSON.stringify(made.success ? [] : made.errors));

    const holderRig: IAutoMovieRig = createBlockRig({
      id: "holder",
      half: { x: 0.1, y: 0.1, z: 0.1 },
      mass: 2,
      sites: [],
    });
    const unrelatedRig: IAutoMovieRig = createBlockRig({
      id: "bystander",
      half: { x: 0.1, y: 0.1, z: 0.1 },
      mass: 1,
      sites: [],
    });
    const staging = {
      ...TRIAL_SETTING,
      gravity: { x: 0, y: 0, z: 0 },
      id: "moving-offset-carry",
      end: atMoment("end"),
      bodies: [
        placeBody("holder", holderRig, {
          place: { position: { x: 1, y: 2, z: 0 }, rotation: turnBy("z", 90) },
        }),
        placeBody("part", made.value, { place: IDENTITY }),
        placeBody("bystander", unrelatedRig, {
          place: { position: { x: -5, y: 0, z: 0 }, rotation: IDENTITY.rotation },
        }),
      ],
      statements: [
        momentAt("begin", 0),
        momentAt("end", 1),
        {
          type: "relation" as const,
          id: "grip",
          during: spanOf(atMoment("begin"), atMoment("end")),
          meet: "frames" as const,
          a: onBody("holder"),
          b: onBody("part", "grip"),
        },
      ],
    };

    withTimed(staging, (timed) => {
      const relation = timed.staging.statements.findIndex(
        ({ statement }) => statement.id === "grip",
      );
      assert.ok(relation >= 0);
      const partRig = timed.staging.bodies[1]!.rig;
      const slideCoords = partRig.coordinates.flatMap((c, index) =>
        c.link > 0 ? [index] : [],
      );
      assert.ok(slideCoords.length > 0, "form site must ride a synthetic follower link");

      // Test both s = (0.1, 0, 0) (delta = 0) and s = (0.2, 0, 0) (delta = 0.1),
      // with holder target h = (1, 2, 0), R = +90 deg Z, h' = (0.3, -0.2, 0), omega = (0, 0, 90 deg/s),
      // and local site velocity s' = (0.1, 0, 0) m/s.
      const cases = [
        { delta: 0, sx: 0.1, expectedOriginY: 1.9 },
        { delta: 0.1, sx: 0.2, expectedOriginY: 1.8 },
      ] as const;
      for (const { delta, sx, expectedOriginY } of cases) {
        for (const startRootVelNull of [false, true] as const) {
          const values = Float64Array.from(partRig.coordinates, ({ rest }, i) =>
            slideCoords.includes(i) ? rest + delta : rest,
          );
          const rates = Float64Array.from(partRig.coordinates, (_, i) =>
            slideCoords.includes(i) ? 0.1 : 0,
          );
          const pose: IAutoMovieResolvedPose = {
            bodies: [
              {
                body: 0,
                root: { position: { x: 1, y: 2, z: 0 }, rotation: turnBy("z", 90) },
                values: new Float64Array(0),
                velocity: {
                  linear: { x: 0.3, y: -0.2, z: 0 },
                  angular: { x: 0, y: 0, z: 90 },
                },
                rates: new Float64Array(0),
              },
              {
                body: 1,
                root: IDENTITY,
                values,
                velocity: startRootVelNull
                  ? null
                  : { linear: { x: 0, y: 0, z: 0 }, angular: { x: 0, y: 0, z: 0 } },
                rates,
              },
              {
                body: 2,
                root: { position: { x: -5, y: 0, z: 0 }, rotation: IDENTITY.rotation },
                values: new Float64Array(0),
                velocity: { linear: { x: 0, y: 0, z: 0 }, angular: { x: 0, y: 0, z: 0 } },
                rates: new Float64Array(0),
              },
            ],
          };

          const placed = placeCarried({
            passes: timed.passes,
            staging: timed.staging,
            reads: timed.reads,
            seconds: timed.schedule.seconds,
            second: 0.5,
            side: "right",
            carried: [{ body: 1, statement: relation }],
            kept: [],
            pose,
          });
          assert.ok(placed.success, JSON.stringify(placed.success ? [] : placed.errors));
          const partBody = placed.value.bodies[1]!;
          const bystanderBody = placed.value.bodies[2]!;
          // Unrelated rig stays untouched.
          assert.deepEqual(bystanderBody.root.position, { x: -5, y: 0, z: 0 });
          // Origin p = h - R s: for R = +90 deg Z, R(sx, 0, 0) = (0, sx, 0), so p = (1, 2 - sx, 0).
          near(partBody.root.position.x, 1, 1e-12, `origin x for sx=${sx}`);
          near(partBody.root.position.y, expectedOriginY, 1e-12, `origin y for sx=${sx}`);
          near(partBody.root.position.z, 0, 1e-12, `origin z for sx=${sx}`);

          // Analytic velocity p' = h' - omega x (R s) - R s':
          // omega = (0, 0, pi/2) rad/s, R s = (0, sx, 0) => omega x (R s) = (-sx * pi/2, 0, 0)
          // R s' = (0, 0.1, 0)
          // => p' = (0.3 + sx * pi/2, -0.2 - 0.1, 0).
          assert.ok(partBody.velocity !== null);
          const omegaRad = Math.PI / 2;
          near(partBody.velocity.linear.x, 0.3 + sx * omegaRad, 1e-12, `vx for sx=${sx}`);
          near(partBody.velocity.linear.y, -0.3, 1e-12, `vy for sx=${sx}`);
          near(partBody.velocity.linear.z, 0, 1e-12, `vz for sx=${sx}`);
          near(partBody.velocity.angular.z, 90, 1e-12, `wz for sx=${sx}`);

          // Independent forward composition from published pose verifies exact closure (zero double motion).
          const forward = placeFramesIn({
            passes: timed.passes,
            staging: timed.staging,
            pose: placed.value,
            frames: timed.staging.statements[relation]!.frames.slice(0, 2),
            relations: [],
          });
          assert.ok(forward.success);
          const [worldHolder, worldGrip] = forward.value;
          near(worldGrip!.at.position.x, worldHolder!.at.position.x, 1e-12, "forward x");
          near(worldGrip!.at.position.y, worldHolder!.at.position.y, 1e-12, "forward y");
          near(worldGrip!.at.position.z, worldHolder!.at.position.z, 1e-12, "forward z");
          near(worldGrip!.velocity!.linear.x, worldHolder!.velocity!.linear.x, 1e-12, "forward vx");
          near(worldGrip!.velocity!.linear.y, worldHolder!.velocity!.linear.y, 1e-12, "forward vy");
          near(worldGrip!.velocity!.linear.z, worldHolder!.velocity!.linear.z, 1e-12, "forward vz");
        }
      }
    });
  });

  test("handles nested holders, two transfers, holder swap, fixed participant, rotated port, radial clearance signs, and frozen capture without live parent reads", (): void => {
    const childLeaf: IAutoMoviePartLeaf = {
      type: "leaf",
      element: {
        shape: { type: "box", width: 0.04, height: 0.04, depth: 0.04 },
        weight: { type: "measured", kg: 0.5 },
        color: "#666666",
        roughness: 0.5,
      },
      ports: {
        base: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
      },
      sites: {
        tip: { frame: { xyz: [0, 0.02, 0], xyzw: [0, 0, 0, 1] }, surface: { type: "round", radius: 0.01 } },
      },
    };
    const assembly: IAutoMoviePartAssembly = {
      type: "assembly",
      base: "carrier",
      uses: {
        carrier: { part: makeMovingOffsetPart(true) },
        mounted: { part: childLeaf },
      },
      joins: {
        attach: {
          type: "fixed",
          from: { use: "carrier", name: "peg" },
          to: { use: "mounted", name: "base" },
        },
      },
      controls: { shift: { use: "carrier", name: "shift" } },
      sites: {
        grip: { use: "carrier", name: "grip" },
        tip: { use: "mounted", name: "tip" },
      },
    };
    const compiled = AutoMovieGeometryModel.assemblePart({
      id: "rotated-port-assembly",
      root: { part: assembly },
    });
    assert.ok(compiled.success, JSON.stringify(compiled.success ? [] : compiled.errors));
    const rig = partModelRig(compiled.value);
    assert.ok(rig.success, JSON.stringify(rig.success ? [] : rig.errors));
    const shiftTarget = rig.value.controls?.shift?.target;
    assert.ok(shiftTarget !== undefined && shiftTarget.length > 0, "assembly must expose shift control target");
    const admitted = admitRig(rig.value);
    assert.ok(admitted.success && admitted.value !== null);

    // 1. Nested holder chain (fixed base -> carrierA -> carrierB -> payload), plus two transfers (swap carrierA -> carrierB at t = 0.5).
    const blockRig = createBlockRig({ id: "block", half: { x: 0.05, y: 0.05, z: 0.05 }, mass: 1, sites: [] });
    const played = playStated({
      end: 1,
      instants: { swap: 0.5 },
      bodies: [
        { id: "fixedBase", rig: blockRig, fixed: true, place: [0, 0, 0] },
        { id: "carrierA", rig: blockRig, place: [[0, 1], 0, 0], by: { relation: "baseA", body: "fixedBase" } },
        { id: "carrierB", rig: blockRig, place: [[1, -1], 0.2, 0], by: { relation: "baseB", body: "fixedBase" } },
        { id: "payload", rig: rig.value, place: [0, 0, 0], by: { relation: "holdA", body: "carrierA" } },
        { id: "unrelated", rig: blockRig, place: [10, 0, 0] },
      ],
      statements: [
        { type: "relation", id: "baseA", during: spanOf(atMoment("start")), meet: "frames", a: onBody("fixedBase"), b: onBody("carrierA") },
        { type: "relation", id: "baseB", during: spanOf(atMoment("start")), meet: "frames", a: onBody("fixedBase"), b: onBody("carrierB") },
        { type: "relation", id: "holdA", during: spanOf(atMoment("start"), atMoment("swap")), meet: "frames", a: onBody("carrierA"), b: onBody("payload", "grip") },
        { type: "relation", id: "holdB", during: spanOf(atMoment("swap")), meet: "frames", a: onBody("carrierB"), b: onBody("payload", "grip") },
      ],
    });

    // Build a holder-swap motion with payload held by carrierA on [0, 0.5] and carrierB on [0.5, 1],
    // while `payload` drives its `shift` form control (0 -> 1) and both lowered follower slides
    // (`grip` site and rotated `peg` port) according to each slide's actual rig table coupling rows.
    const payloadBody = played.motion.bodies[3]!;
    const slideIndices = payloadBody.rig.coordinates.flatMap((c, i) => (c.link > 0 ? [i] : []));
    assert.equal(slideIndices.length, 2, "moving form must expose separate site and port follower slides");
    const shiftIndex = payloadBody.rig.coordinates.findIndex((c) => c.of === shiftTarget);
    assert.ok(shiftIndex >= 0);
    const shiftControlCurve = {
      kind: "scalar" as const,
      width: 1 as const,
      times: Float64Array.of(0, 1),
      coefficients: Float64Array.of(0, 1, 0, 0),
    };
    const swapCurves = [...played.motion.curves, shiftControlCurve];
    const shiftControlIdx = swapCurves.length - 1;
    const followerCurveIdx = new Map<number, number>();
    const followerEndValues: number[] = [];
    for (const slideCoord of slideIndices) {
      const table = payloadBody.rig.couplings.find(
        (c): c is Extract<(typeof payloadBody.rig.couplings)[number], { readonly type: "table" }> =>
          c.type === "table" && c.follower === slideCoord,
      );
      assert.ok(table !== undefined && table.rows.length >= 4, `missing table coupling for follower slide ${slideCoord}`);
      assert.equal(table.rows[0], 0);
      assert.equal(table.rows[table.rows.length - 2], 1);
      const startVal = table.rows[1]!;
      const endVal = table.rows[table.rows.length - 1]!;
      followerEndValues.push(endVal);
      swapCurves.push({
        kind: "scalar" as const,
        width: 1 as const,
        times: Float64Array.of(0, 1),
        coefficients: Float64Array.of(startVal, endVal - startVal, 0, 0),
      });
      followerCurveIdx.set(slideCoord, swapCurves.length - 1);
    }
    // Unrotated `grip` slides +0.1 m along +X; +90 deg Z rotated `peg` slides -0.1 m along rotated +Y (= +0.1 m in carrier +X).
    followerEndValues.sort((a, b) => a - b);
    near(followerEndValues[0]!, -0.1, 1e-12, "rotated port follower end");
    near(followerEndValues[1]!, 0.1, 1e-12, "unrotated site follower end");
    const swappedMotion: IAutoMovieStagedMotion = {
      ...played.motion,
      curves: swapCurves,
      bodies: played.motion.bodies.map((b, idx) =>
        idx !== 3
          ? b
          : {
              ...b,
              coordinates: Int32Array.from(b.coordinates, (c, i) =>
                i === shiftIndex
                  ? shiftControlIdx
                  : (followerCurveIdx.get(i) ?? c),
              ),
              placements: [
                { ...b.placements[0]!, type: "held" as const, body: 1, link: 0, relation: 2, interval: { start: 0, end: 0.5 } },
                { ...b.placements[0]!, type: "held" as const, body: 2, link: 0, relation: 3, interval: { start: 0.5, end: 1 } },
              ],
            },
      ),
    };

    // Independent forward check at both sides of transfer (0.5 left vs right) & rotated port child (`tip`):
    // carrierA at t = 0.5 is x = 0.5, y = 0; carrierB at t = 0.5 is x = 0.5, y = 0.2.
    // Rotated port (+90 deg Z) turns child `tip` local (0, 0.02, 0) to (-0.02, 0, 0) in carrier frame,
    // and table shift at t = 0.5 adds +0.05 once -> grip x = 0.1 + 0.05 = 0.15, tip x = 0.15 - 0.02 = 0.13.
    const liveReader = acceptStaged(AutoMovieKinematicsFramePlaying.prepare({
      motion: swappedMotion,
      frames: [onBody("payload", "grip"), onBody("payload", "tip"), onBody("unrelated")],
      tolerance: 0.001,
    }));
    const [gripLeft, tipLeft, unrelatedLeft] = liveReader.read({ second: 0.5, side: "left" });
    const [gripRight, tipRight, unrelatedRight] = liveReader.read({ second: 0.5, side: "right" });
    assert.ok(gripLeft && tipLeft && gripRight && tipRight && unrelatedLeft && unrelatedRight);
    near(gripLeft.at.position.x, 0.5 + 0.15, 1e-9, "left transfer grip x");
    near(gripLeft.at.position.y, 0, 1e-9, "left transfer grip y");
    near(tipLeft.at.position.x, 0.5 + 0.13, 1e-9, "left transfer rotated-port tip x");
    near(gripRight.at.position.x, 0.5 + 0.15, 1e-9, "right transfer grip x");
    near(gripRight.at.position.y, 0.2, 1e-9, "right transfer grip y");
    near(tipRight.at.position.x, 0.5 + 0.13, 1e-9, "right transfer rotated-port tip x");
    // Unrelated rig stays strictly at x = 10 across transfers.
    near(unrelatedLeft.at.position.x, 10, 1e-12, "unrelated left x");
    near(unrelatedRight.at.position.x, 10, 1e-12, "unrelated right x");

    // 2. Frozen capture (`held` frame at swap = 0.5) must NOT read live parent curves after capture.
    let liveCurveReads = 0;
    const countedCurves = swapCurves.map((c, idx) =>
      idx === swappedMotion.bodies[1]!.placements[0]!.place
        ? {
            ...c,
            get coefficients() {
              ++liveCurveReads;
              return c.coefficients;
            },
          }
        : c,
    );
    const frozenReader = acceptStaged(AutoMovieKinematicsFramePlaying.prepare({
      motion: { ...swappedMotion, curves: countedCurves },
      frames: [{ type: "held", frame: onBody("payload", "grip"), at: atMoment("swap") }],
      tolerance: 0.001,
    }));
    const readsAtPrepare = liveCurveReads;
    for (const second of [0.25, 0.75, 1.0]) {
      const [frozen] = frozenReader.read({ second, side: "right" });
      assert.ok(frozen !== null && frozen !== undefined);
      near(frozen.at.position.x, 0.5 + 0.15, 1e-9, `frozen x at ${second}`);
      near(frozen.at.position.y, 0, 1e-9, `frozen y at ${second}`);
      near(frozen.velocity.linear.x, 0, 1e-12, `frozen vx at ${second}`);
    }
    assert.equal(liveCurveReads, readsAtPrepare, "frozen capture must perform zero live parent curve reads after prepare");

    // 3. Both radial clearance signs (positive clear vs negative penetration) on the form-followed solid.
    const probeObstacle = (obstacleX: number, gap: number) => {
      const probeRig = createBlockRig({ id: "probe", half: { x: 0.02, y: 0.02, z: 0.02 }, mass: 1, sites: [] });
      const scene = playStated({
        end: 1,
        statements: [],
        bodies: [
          { id: "part", rig: rig.value, place: [0, 0, 0] },
          { id: "probe", rig: probeRig, fixed: true, place: [obstacleX, 0, 0] },
        ],
      }).motion;
      const burnCoord = scene.bodies[0]!.rig.coordinates.findIndex((c) => c.of === shiftTarget);
      assert.ok(burnCoord >= 0);
      const growCurve = { kind: "scalar" as const, width: 1 as const, times: Float64Array.of(0, 1), coefficients: Float64Array.of(0, 1, 0, 0) };
      const growingMotion: IAutoMovieStagedMotion = {
        ...scene,
        curves: [...scene.curves, growCurve],
        bodies: scene.bodies.map((b, i) =>
          i !== 0 ? b : { ...b, coordinates: Int32Array.from(b.coordinates, (c, ci) => (ci === burnCoord ? scene.curves.length : c)) },
        ),
      };
      const travel = acceptStaged(AutoMovieKinematicsLinkTravel.prepare({
        movement: { type: "motion", motion: growingMotion },
        bodies: Int32Array.of(0, 1),
        interval: { start: 0, end: 1 },
      }));
      assert.ok(travel.shapes !== undefined);
      const prep = acceptStaged(AutoMoviePhysicsClearancePreparing.prepare({ links: travel.links }));
      const prove = AutoMoviePhysicsClearanceProof.prepare()(prep);
      const res = acceptStaged(prove({
        pairs: [{ type: "apart", a: travel.first[0]!, b: travel.first[1]!, gap }],
        domain: [{ from: 1, to: 1 }],
        place: travel.place,
        vary: travel.vary,
        bend: travel.bend,
        slack: 1e-6,
        resolution: Float64Array.of(0.001),
        until: "whole",
        most: 32,
        shapes: travel.shapes,
      }));
      return res[0]!;
    };
    // At t = 1 the form extends to x = 0.20 m; obstacle half-width is 0.02 m:
    // obstacleX = 0.25 -> clear gap +0.03 m; obstacleX = 0.19 -> penetration -0.03 m.
    // A zero-gap proof may stop at any separating lower bound. Ask for the
    // full gap and then exceed it by twice the slack to require a witness.
    const clearRes = probeObstacle(0.25, 0.03);
    assert.equal(clearRes.type, "clear");
    near(clearRes.least, 0.03, 1e-6, "proven radial gap");
    const short = probeObstacle(0.25, 0.030002);
    assert.equal(short.type, "below");
    near(short.spans[0]!.worst!.distance, 0.03, 1e-6, "positive radial gap witness");
    const overlapRes = probeObstacle(0.19, 0);
    assert.equal(overlapRes.type, "below");
    near(overlapRes.spans[0]!.worst!.distance, -0.03, 1e-6, "negative radial gap witness");
  });
});
