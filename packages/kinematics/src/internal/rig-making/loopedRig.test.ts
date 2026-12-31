import { nclose } from "@automovie/config";
import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryModel,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
} from "@automovie/geometry";
import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMovieQuaternion,
  IAutoMovieResolvedRig,
  IAutoMovieRig,
  IAutoMovieRigidTransform,
  IAutoMovieStaging,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

import { AutoMovieKinematicsMotionPlaying } from "../../services/AutoMovieKinematicsMotionPlaying";
import { AutoMovieKinematicsMovementWriting } from "../../services/AutoMovieKinematicsMovementWriting";
import { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { AutoMovieKinematicsRigAdmission } from "../../services/AutoMovieKinematicsRigAdmission";
import { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import { LOOPED_EXCAVATOR_RIG } from "../test/LOOPED_EXCAVATOR_RIG";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { baseOf } from "../test/trial/baseOf";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { playRounds } from "../test/trial/playRounds";
import { spanOf } from "../test/trial/spanOf";
import { partModelRig } from "./partModelRig";

type Turns = readonly [boom: number, stick: number, bucket: number];

/** The boom's turn that levels the line from its foot to the bucket, the stick stretched. */
const LEVEL_LINE: number = 7.213;
const STRETCHED: Turns = [LEVEL_LINE, -21.5, 21.5 - LEVEL_LINE];

function admitted(): IAutoMovieResolvedRig {
  const result = AutoMovieKinematicsRigAdmission.admit({ rig: LOOPED_EXCAVATOR_RIG });
  assert.ok(result.success);
  return result.value;
}

interface IStand {
  readonly link: (id: string) => IAutoMovieVector3;
  readonly site: (id: string) => IAutoMovieVector3;
  readonly mass: AutoMovieKinematicsTreeSweep.IMass;
}

/** Places of links and sites while three joints have given turns and all others rest. */
function stand(rig: IAutoMovieResolvedRig, [boom, stick, bucket]: Turns): IStand {
  const turns: Readonly<Record<string, number>> = { boom, stick, bucket };
  const swept = AutoMovieKinematicsTreeSweep.sweep({
    rig,
    pose: {
      body: 0,
      root: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      values: Float64Array.from(rig.coordinates.map((coordinate) => turns[coordinate.of] ?? coordinate.rest)),
      velocity: null,
      rates: null,
    },
    want: { mass: true },
  });
  assert.ok(swept.success);
  const { frames, mass } = swept.value;
  const link = (id: string): IAutoMovieRigidTransform => {
    const offset: number = 7 * rig.links.findIndex((one) => one.id === id);
    const at = (index: number): number => frames[offset + index]!;
    return { position: { x: at(0), y: at(1), z: at(2) }, rotation: { x: at(3), y: at(4), z: at(5), w: at(6) } };
  };
  const site = (id: string): IAutoMovieVector3 => {
    const on = rig.rig.sites!.find((one) => one.id === id)!.on;
    assert.ok(on.type === "link");
    return AutoMovieGeometryRigidTransform.prepareCompose(link(on.id))(on.frame).position;
  };
  return { link: (id: string): IAutoMovieVector3 => link(id).position, site, mass: mass! };
}

const between = (a: IAutoMovieVector3, b: IAutoMovieVector3): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

describe("A machine with loops as a rig", (): void => {
  test("is admitted with all its links, coordinates and mass", (): void => {
    const rig: IAutoMovieResolvedRig = admitted();
    assert.equal(rig.links.length, 17);
    assert.equal(rig.coordinates.length, 16);
    assert.equal(rig.couplings.length, 6);
    assert.equal(rig.mass, 21_657);
  });

  test("reaches what the maker publishes", (): void => {
    const rig: IAutoMovieResolvedRig = admitted();
    const edge = (turns: Turns): IAutoMovieVector3 => stand(rig, turns).site("edge");
    assert.ok(nclose(edge(STRETCHED).z, 9.993, 0.01));
    // The stretched arm swings down about its foot until the teeth touch the ground.
    const foot: number = stand(rig, STRETCHED).link("boom").y;
    const down: number = (Math.asin(foot / edge(STRETCHED).z) * 180) / Math.PI;
    const touching: IAutoMovieVector3 = edge([LEVEL_LINE - down, STRETCHED[1], STRETCHED[2]]);
    assert.ok(nclose(touching.y, 0, 0.01));
    assert.ok(nclose(touching.z, 9.829, 0.01));
    assert.ok(nclose(edge([-46.8, -43.2, 0]).y, -6.781, 0.01));
    assert.ok(nclose(edge([55.5, -21.5, 28.5]).y, 9.488, 0.01));
  });

  test("keeps the place of its tool at rest", (): void => {
    const { position } = LOOPED_EXCAVATOR_RIG.ends!.find((end) => end.id === "tool")!.rest;
    assert.ok(between(stand(admitted(), [20, -80, -60]).site("edge"), position) < 0.001);
  });

  test("closes each loop at both ends of the stroke", (): void => {
    const rig: IAutoMovieResolvedRig = admitted();
    const boom = (turn: number): number => {
      const placed = stand(rig, [turn, -80, -60]);
      return between(placed.link("boomBarrel"), placed.site("boomPin")) - 1.871;
    };
    assert.ok(nclose(boom(-46.8), 0, 0.005) && nclose(boom(55.5), 1.235, 0.005));
    const stick = (turn: number): number => {
      const placed = stand(rig, [20, turn, -60]);
      return between(placed.link("stickBarrel"), placed.site("stickEar")) - 2.085;
    };
    assert.ok(nclose(stick(-21.5), 0, 0.005) && nclose(stick(-148.2), 1.54, 0.005));
  });

  test("closes the linkage of the bucket at both ends of the stroke", (): void => {
    const rig: IAutoMovieResolvedRig = admitted();
    const slide = (turn: number): number => {
      const placed = stand(rig, [20, -80, turn]);
      const pivot: IAutoMovieVector3 = placed.link("rocker");
      const ear: IAutoMovieVector3 = placed.site("bucketEar");
      // The tip lies where the circles of rocker and coupler cross, on the side of the rod.
      const apart: number = between(pivot, ear);
      const along: number = (0.58 * 0.58 - 0.498 * 0.498 + apart * apart) / (2 * apart);
      const aside: number = Math.sqrt(0.58 * 0.58 - along * along);
      const y: number = (ear.y - pivot.y) / apart;
      const z: number = (ear.z - pivot.z) / apart;
      const tip: IAutoMovieVector3 = { x: 0, y: pivot.y + along * y + aside * z, z: pivot.z + along * z - aside * y };
      return between(placed.link("bucketBarrel"), tip) - 1.774;
    };
    assert.ok(nclose(slide(28.5), 0, 0.005) && nclose(slide(-146.5), 1.065, 0.005));
  });

  test("stands over its tracks at full reach", (): void => {
    const { mass, centre } = stand(admitted(), STRETCHED).mass;
    assert.ok(nclose(mass, 21_657, 1));
    assert.ok(nclose(centre.z, 0.385, 0.001));
  });

  test("poses a loop that a part declares (#8840)", (): void => {
    // Planar four-bar in the XZ plane (+Y hinge axes): crank 40 mm, coupler 120 mm,
    // rocker 80 mm, ground 100 mm. Orient rest ports to the exact closed assembly at theta = 0 deg.
    const crankLen: number = 0.04;
    const couplerLen: number = 0.12;
    const rockerLen: number = 0.08;
    const groundX: number = 0.1;
    const d0: number = groundX - crankLen;
    const a0: number = (d0 * d0 + rockerLen * rockerLen - couplerLen * couplerLen) / (2 * d0);
    const px0: number = groundX - a0;
    const pz0: number = -Math.sqrt(rockerLen * rockerLen - a0 * a0);
    const couplerAngle0: number = Math.atan2(-pz0, px0 - crankLen);
    const rockerAngle0: number = Math.atan2(-pz0, px0 - groundX);
    const rotY = (rad: number): readonly [number, number, number, number] => [
      0,
      Math.sin(rad / 2),
      0,
      Math.cos(rad / 2),
    ];
    const bar = (
      len: number,
      endRot: readonly [number, number, number, number] = [0, 0, 0, 1],
    ): IAutoMoviePartLeaf => ({
      type: "leaf",
      element: {
        shape: { type: "box", width: len, height: 0.01, depth: 0.01 },
        weight: { type: "measured", kg: 0.2 },
        color: "#777777",
        roughness: 0.5,
      },
      ports: {
        start: { frame: { xyz: [-len / 2, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
        end: { frame: { xyz: [len / 2, 0, 0], xyzw: endRot }, accepts: "both" },
      },
      sites: {
        tip: { frame: { xyz: [len / 2, 0, 0], xyzw: [0, 0, 0, 1] }, surface: { type: "point" } },
      },
    });
    const basePlate: IAutoMoviePartLeaf = {
      type: "leaf",
      element: {
        shape: { type: "box", width: groundX, height: 0.01, depth: 0.01 },
        weight: { type: "measured", kg: 1 },
        color: "#444444",
        roughness: 0.5,
      },
      ports: {
        pivotA: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
        pivotB: { frame: { xyz: [groundX, 0, 0], xyzw: rotY(rockerAngle0) }, accepts: "both" },
      },
    };
    const fourBar: IAutoMoviePartAssembly = {
      type: "assembly",
      base: "ground",
      uses: {
        ground: { part: basePlate },
        crank: { part: bar(crankLen, rotY(couplerAngle0)) },
        coupler: { part: bar(couplerLen) },
        rocker: { part: bar(rockerLen) },
      },
      joins: {
        crankPin: {
          type: "hinge",
          from: { use: "ground", name: "pivotA" },
          to: { use: "crank", name: "start" },
          range: "endless",
          drive: "independent",
        },
        couplerPin: {
          type: "hinge",
          from: { use: "crank", name: "end" },
          to: { use: "coupler", name: "start" },
          range: [-180, 180],
          drive: "follower",
        },
        rockerPin: {
          type: "hinge",
          from: { use: "ground", name: "pivotB" },
          to: { use: "rocker", name: "start" },
          range: [-180, 180],
          drive: "follower",
        },
      },
      sites: {
        couplerTip: { use: "coupler", name: "tip" },
        rockerTip: { use: "rocker", name: "tip" },
      },
      controls: {
        crank: { joint: "crankPin" },
        coupler: { joint: "couplerPin" },
        rocker: { joint: "rockerPin" },
      },
      rig: {
        couplings: [
          {
            type: "loop",
            id: "closeFourBar",
            a: "couplerTip",
            b: "rockerTip",
            hold: {
              x: { type: "held", value: 0 },
              y: { type: "held", value: 0 },
              z: { type: "held", value: 0 },
              turnX: { type: "open" },
              turnY: { type: "open" },
              turnZ: { type: "open" },
            },
          },
        ],
      },
    };

    const compiled = AutoMovieGeometryModel.assemblePart({ id: "four-bar", root: { part: fourBar } });
    assert.ok(compiled.success, JSON.stringify(compiled));
    const made = partModelRig(compiled.value);
    assert.ok(made.success, JSON.stringify(made));
    const resolved = AutoMovieKinematicsRigAdmission.admit({ rig: made.value });
    assert.ok(resolved.success, JSON.stringify(resolved));
    assert.equal(resolved.value.couplings.length, 1);
    assert.equal(resolved.value.couplings[0]!.type, "loop");
    const crankControl = made.value.controls?.crank;
    const crankJoint: string = crankControl?.target ?? "";
    const crankAxis: string | undefined = crankControl?.axisId;
    assert.ok(crankJoint.length > 0);

    // Play the admitted part-declared four-bar through Kinematics staging while driving crank 0 -> 45 -> 90 deg.
    const crankValue = (value: number) => ({
      of: crankJoint,
      ...(crankAxis === undefined ? {} : { axis: crankAxis }),
      value,
    });
    const staging: IAutoMovieStaging = {
      ...TRIAL_SETTING,
      id: "part-four-bar-play",
      end: atMoment("end"),
      bodies: [placeBody("fourBar", made.value, {}, true)],
      statements: [
        momentAt("begin", 0),
        momentAt("mid", 0.5),
        momentAt("end", 1),
        baseOf("drive", "fourBar", spanOf(atMoment("begin"), atMoment("end")), [
          { at: atMoment("begin"), values: [crankValue(0)] },
          { at: atMoment("mid"), values: [crankValue(45)] },
          { at: atMoment("end"), values: [crankValue(90)] },
        ]),
      ],
    };
    const played = playRounds(staging);
    assert.deepEqual(played.violations, [], played.detail);
    const piece = played.movement.pieces[0]!;
    const rig: IAutoMovieResolvedRig = resolved.value;
    const siteOf = (frames: Float64Array, id: string): IAutoMovieVector3 => {
      const site = rig.rig.sites!.find((one) => one.id === id)!;
      assert.ok(site.on.type === "link");
      const linkIndex: number = rig.links.findIndex((one) => one.id === site.on.id);
      const off: number = 7 * linkIndex;
      const linkFrame: IAutoMovieRigidTransform = {
        position: { x: frames[off]!, y: frames[off + 1]!, z: frames[off + 2]! },
        rotation: { x: frames[off + 3]!, y: frames[off + 4]!, z: frames[off + 5]!, w: frames[off + 6]! },
      };
      return AutoMovieGeometryRigidTransform.prepareCompose(linkFrame)(site.on.frame).position;
    };
    const crankCoord: number = rig.coordinates.findIndex((c) => c.of === crankJoint);
    const valBuf = new Float64Array(1);
    const observedCrank: number[] = [];
    const expectedAt: ReadonlyMap<number, number> = new Map([
      [0, 0],
      [0.5, 45],
      [1, 90],
    ]);
    for (const second of [0, 0.25, 0.5, 0.75, 1]) {
      const side = second === 1 ? "left" : "right";
      const values = Float64Array.from(rig.coordinates, (_, c) => {
        const curve = piece.coordinates[c];
        if (!curve) return piece.still[c]!;
        AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, side, valBuf);
        return valBuf[0]!;
      });
      const crankDeg: number = values[crankCoord]!;
      observedCrank.push(crankDeg);
      const authoredDeg: number | undefined = expectedAt.get(second);
      if (authoredDeg !== undefined) {
        assert.ok(
          nclose(crankDeg, authoredDeg, 0.1),
          `crank at t = ${second} s was ${crankDeg} deg instead of authored ${authoredDeg} deg`,
        );
      }
      const swept = AutoMovieKinematicsTreeSweep.sweep({
        rig,
        pose: {
          body: 0,
          root: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          values,
          velocity: null,
          rates: null,
        },
        want: {},
      });
      assert.ok(swept.success);
      const couplerTip: IAutoMovieVector3 = siteOf(swept.value.frames, "couplerTip");
      const rockerTip: IAutoMovieVector3 = siteOf(swept.value.frames, "rockerTip");
      // Loop closure across the entire crank travel.
      const closureGap: number = between(couplerTip, rockerTip);
      assert.ok(closureGap <= 0.001, `loop gap ${closureGap} m at t = ${second} s`);
      // Independent four-bar link lengths against the authored crank angle (at 0/45/90) or driven pose.
      const refDeg: number = authoredDeg ?? crankDeg;
      const thetaRad: number = (refDeg * Math.PI) / 180;
      const pivotA: IAutoMovieVector3 = {
        x: crankLen * Math.cos(thetaRad),
        y: 0,
        z: -crankLen * Math.sin(thetaRad),
      };
      const pivotB: IAutoMovieVector3 = { x: groundX, y: 0, z: 0 };
      assert.ok(nclose(between(pivotA, couplerTip), couplerLen, 0.001), `coupler length at ${second} s`);
      assert.ok(nclose(between(pivotB, rockerTip), rockerLen, 0.001), `rocker length at ${second} s`);
      // Branch orientation stays on the open -Z half-plane (consistent with rest P_z < 0).
      assert.ok(rockerTip.z < -0.05, `rocker branch left open -Z half-plane at ${second} s: z = ${rockerTip.z}`);
      if (authoredDeg === 90) {
        // At theta = 90 deg, d = sqrt(0.1^2 + 0.04^2) = sqrt(0.0116) m, open rocker angle is ~80.2569 deg.
        const rockerDeg: number = (Math.atan2(-rockerTip.z, rockerTip.x - groundX) * 180) / Math.PI;
        assert.ok(nclose(rockerDeg, 80.2569, 0.5), `rocker branch angle at 90 deg was ${rockerDeg}`);
      }
    }
    // Strictly increasing crank motion across the interior instants (0 < t=0.25 < 45 < t=0.75 < 90).
    assert.ok(
      observedCrank[1]! > 5 && observedCrank[1]! < 40 && observedCrank[3]! > 50 && observedCrank[3]! < 85,
      `crank did not move smoothly between authored keys: ${JSON.stringify(observedCrank)}`,
    );
  });

  test("tracks two-turn open and crossed four-bar branches, rejects impossible closure, and reads 100 shuffled instants without solving (#8851)", (): void => {
    const crankLen: number = 0.04;
    const rockerLen: number = 0.08;
    const groundX: number = 0.1;
    const rotY = (rad: number): readonly [number, number, number, number] => [
      0,
      Math.sin(rad / 2),
      0,
      Math.cos(rad / 2),
    ];
    const bar = (
      len: number,
      endRot: readonly [number, number, number, number] = [0, 0, 0, 1],
    ): IAutoMoviePartLeaf => ({
      type: "leaf",
      element: {
        shape: { type: "box", width: len, height: 0.01, depth: 0.01 },
        weight: { type: "measured", kg: 0.2 },
        color: "#777777",
        roughness: 0.5,
      },
      ports: {
        start: { frame: { xyz: [-len / 2, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
        end: { frame: { xyz: [len / 2, 0, 0], xyzw: endRot }, accepts: "both" },
      },
      sites: {
        tip: { frame: { xyz: [len / 2, 0, 0], xyzw: [0, 0, 0, 1] }, surface: { type: "point" } },
      },
    });
    const buildFourBar = (couplerLen: number, branchSign: -1 | 1): IAutoMoviePartAssembly => {
      const d0: number = groundX - crankLen;
      const a0: number = (d0 * d0 + rockerLen * rockerLen - couplerLen * couplerLen) / (2 * d0);
      const feasible: boolean = Math.abs(a0) <= rockerLen;
      const px0: number = feasible ? groundX - a0 : groundX - rockerLen;
      const pz0: number = feasible ? branchSign * Math.sqrt(Math.max(0, rockerLen * rockerLen - a0 * a0)) : 0;
      const couplerAngle0: number = feasible ? Math.atan2(-pz0, px0 - crankLen) : 0;
      const rockerAngle0: number = feasible ? Math.atan2(-pz0, px0 - groundX) : Math.PI;
      const basePlate: IAutoMoviePartLeaf = {
        type: "leaf",
        element: {
          shape: { type: "box", width: groundX, height: 0.01, depth: 0.01 },
          weight: { type: "measured", kg: 1 },
          color: "#444444",
          roughness: 0.5,
        },
        ports: {
          pivotA: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
          pivotB: { frame: { xyz: [groundX, 0, 0], xyzw: rotY(rockerAngle0) }, accepts: "both" },
        },
      };
      return {
        type: "assembly",
        base: "ground",
        uses: {
          ground: { part: basePlate },
          crank: { part: bar(crankLen, rotY(couplerAngle0)) },
          coupler: { part: bar(couplerLen) },
          rocker: { part: bar(rockerLen) },
        },
        joins: {
          crankPin: {
            type: "hinge",
            from: { use: "ground", name: "pivotA" },
            to: { use: "crank", name: "start" },
            range: "endless",
            drive: "independent",
          },
          couplerPin: {
            type: "hinge",
            from: { use: "crank", name: "end" },
            to: { use: "coupler", name: "start" },
            range: "endless",
            drive: "follower",
          },
          rockerPin: {
            type: "hinge",
            from: { use: "ground", name: "pivotB" },
            to: { use: "rocker", name: "start" },
            range: "endless",
            drive: "follower",
          },
        },
        sites: {
          couplerTip: { use: "coupler", name: "tip" },
          rockerTip: { use: "rocker", name: "tip" },
        },
        controls: {
          crank: { joint: "crankPin" },
          coupler: { joint: "couplerPin" },
          rocker: { joint: "rockerPin" },
        },
        rig: {
          couplings: [
            {
              type: "loop",
              id: "closeFourBar",
              a: "couplerTip",
              b: "rockerTip",
              hold: {
                x: { type: "held", value: 0 },
                y: { type: "held", value: 0 },
                z: { type: "held", value: 0 },
                turnX: { type: "open" },
                turnY: { type: "open" },
                turnZ: { type: "open" },
              },
            },
          ],
        },
      };
    };
    const siteWorld = (rig: IAutoMovieResolvedRig, values: Float64Array, id: string): IAutoMovieVector3 => {
      const swept = AutoMovieKinematicsTreeSweep.sweep({
        rig,
        pose: {
          body: 0,
          root: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          values,
          velocity: null,
          rates: null,
        },
        want: {},
      });
      assert.ok(swept.success);
      const site = rig.rig.sites!.find((one) => one.id === id)!;
      assert.ok(site.on.type === "link");
      const off: number = 7 * rig.links.findIndex((one) => one.id === site.on.id);
      const f: Float64Array = swept.value.frames;
      return AutoMovieGeometryRigidTransform.prepareCompose({
        position: { x: f[off]!, y: f[off + 1]!, z: f[off + 2]! },
        rotation: { x: f[off + 3]!, y: f[off + 4]!, z: f[off + 5]!, w: f[off + 6]! },
      })(site.on.frame).position;
    };

    // 1. Both open (branchSign = -1, P_z < 0, ~80.2569 deg at 90/450 deg) and
    //    crossed (branchSign = +1, P_z > 0, ~236.1403 deg at 90/450 deg) over 2 full crank turns (0 -> 720 deg).
    const couplerLen: number = 0.12;
    const quarterTimes: readonly number[] = [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4];
    for (const [branchSign, expectedRocker90] of [[-1, 80.2569], [1, 236.1403]] as const) {
      const compiled = AutoMovieGeometryModel.assemblePart({
        id: `four-bar-branch-${branchSign > 0 ? "crossed" : "open"}`,
        root: { part: buildFourBar(couplerLen, branchSign) },
      });
      assert.ok(compiled.success, JSON.stringify(compiled));
      const made = partModelRig(compiled.value);
      assert.ok(made.success, JSON.stringify(made));
      const admittedRig = AutoMovieKinematicsRigAdmission.admit({ rig: made.value });
      assert.ok(admittedRig.success, JSON.stringify(admittedRig));
      const rig: IAutoMovieResolvedRig = admittedRig.value;
      const crankControl = made.value.controls?.crank;
      const crankJoint: string = crankControl?.target ?? "";
      const crankAxis: string | undefined = crankControl?.axisId;
      assert.ok(crankJoint.length > 0);
      const crankCoord: number = rig.coordinates.findIndex((c) => c.of === crankJoint);
      const crankValue = (value: number) => ({
        of: crankJoint,
        ...(crankAxis === undefined ? {} : { axis: crankAxis }),
        value,
      });
      const staging: IAutoMovieStaging = {
        ...TRIAL_SETTING,
        id: `four-bar-2turn-${branchSign > 0 ? "crossed" : "open"}`,
        end: atMoment("k8"),
        bodies: [placeBody("fourBar", made.value, {}, true)],
        statements: [
          ...quarterTimes.map((t, i) => momentAt(`k${i}`, t)),
          baseOf(
            "drive",
            "fourBar",
            spanOf(atMoment("k0"), atMoment("k8")),
            quarterTimes.map((_, i) => ({ at: atMoment(`k${i}`), values: [crankValue(90 * i)] })),
          ),
        ],
      };
      const played = playRounds(staging);
      assert.deepEqual(played.violations, [], played.detail);
      const written = AutoMovieKinematicsMovementWriting.write(played.timed, played.movement, {
        name: staging.id,
        loose: [],
      });
      assert.ok(written.success && written.value !== null);
      const prepared = AutoMovieKinematicsMotionPlaying.prepare({ motion: written.value });
      assert.ok(prepared.success);
      const reader = prepared.value;

      // 100 shuffled instants compared bit-for-bit against sequential reads with ZERO pose solves on seek.
      const instants: readonly number[] = Array.from({ length: 100 }, (_, k) => (4 * k) / 99);
      const solveSpy = vi.spyOn(AutoMovieKinematicsPoseSolve, "solve");
      try {
        const sequential = instants.map((second) =>
          reader.read({ second, side: second === 4 ? "left" : "right", rates: true }),
        );
        for (let step: number = 0; step < 100; ++step) {
          const idx: number = (37 * step + 13) % 100;
          const second: number = instants[idx]!;
          const shuffled = reader.read({ second, side: second === 4 ? "left" : "right", rates: true });
          assert.deepEqual(shuffled, sequential[idx]);
        }
        assert.equal(solveSpy.mock.calls.length, 0, "prepared playback reads must never invoke pose solver");

        // Verify closure, link lengths, and preserved branch across all 9 quarter-turn landmarks (0..720 deg).
        for (let i: number = 0; i < quarterTimes.length; ++i) {
          const t: number = quarterTimes[i]!;
          const sample = reader.read({ second: t, side: t === 4 ? "left" : "right", rates: false });
          const body = sample.bodies[0];
          assert.ok(body?.type === "present");
          const expectedCrank: number = 90 * i;
          assert.ok(nclose(body.values[crankCoord]!, expectedCrank, 0.1));
          const couplerTip: IAutoMovieVector3 = siteWorld(rig, body.values, "couplerTip");
          const rockerTip: IAutoMovieVector3 = siteWorld(rig, body.values, "rockerTip");
          const gap: number = between(couplerTip, rockerTip);
          assert.ok(gap <= 0.001, `branch ${branchSign} gap ${gap} m at crank=${expectedCrank} deg`);
          const theta: number = (expectedCrank * Math.PI) / 180;
          const pivotA: IAutoMovieVector3 = { x: crankLen * Math.cos(theta), y: 0, z: -crankLen * Math.sin(theta) };
          const pivotB: IAutoMovieVector3 = { x: groundX, y: 0, z: 0 };
          assert.ok(nclose(between(pivotA, couplerTip), couplerLen, 0.001));
          assert.ok(nclose(between(pivotB, rockerTip), rockerLen, 0.001));
          assert.ok(
            branchSign < 0 ? rockerTip.z < -0.02 : rockerTip.z > 0.02,
            `branch ${branchSign} swapped at crank=${expectedCrank} deg: z=${rockerTip.z}`,
          );
          if (expectedCrank === 90 || expectedCrank === 450) {
            const rawDeg: number = (Math.atan2(-rockerTip.z, rockerTip.x - groundX) * 180) / Math.PI;
            const normDeg: number = rawDeg < 0 ? rawDeg + 360 : rawDeg;
            assert.ok(
              nclose(normDeg, expectedRocker90, 0.5),
              `branch ${branchSign} at ${expectedCrank} deg gave rocker ${normDeg} vs ${expectedRocker90}`,
            );
          }
        }
      } finally {
        solveSpy.mockRestore();
      }
    }

    // 2. Impossible four-bar control: coupler = 250 mm at 90 deg has minimum physical gap
    //    250 - 80 - sqrt(11600) ~= 62.2967 mm and must report loop violation rather than silently passing.
    const impossibleCoupler: number = 0.25;
    const impCompiled = AutoMovieGeometryModel.assemblePart({
      id: "four-bar-impossible",
      root: { part: buildFourBar(impossibleCoupler, -1) },
    });
    assert.ok(impCompiled.success, JSON.stringify(impCompiled));
    const impMade = partModelRig(impCompiled.value);
    assert.ok(impMade.success, JSON.stringify(impMade));
    const impAdmitted = AutoMovieKinematicsRigAdmission.admit({ rig: impMade.value });
    assert.ok(impAdmitted.success, JSON.stringify(impAdmitted));
    const impCrank = impMade.value.controls?.crank;
    assert.ok(impCrank && impCrank.target.length > 0);
    const impPlayed = playRounds({
      ...TRIAL_SETTING,
      id: "four-bar-impossible-play",
      end: atMoment("end"),
      bodies: [placeBody("fourBar", impMade.value, {}, true)],
      statements: [
        momentAt("begin", 0),
        momentAt("end", 1),
        baseOf("drive", "fourBar", spanOf(atMoment("begin"), atMoment("end")), [
          {
            at: atMoment("begin"),
            values: [{ of: impCrank.target, ...(impCrank.axisId === undefined ? {} : { axis: impCrank.axisId }), value: 90 }],
          },
          {
            at: atMoment("end"),
            values: [{ of: impCrank.target, ...(impCrank.axisId === undefined ? {} : { axis: impCrank.axisId }), value: 90 }],
          },
        ]),
      ],
    });
    assert.ok(impPlayed.violations.length > 0, "impossible 250 mm four-bar must report loop violations");
    const impPiece = impPlayed.movement.pieces[0]!;
    const valBuf = new Float64Array(1);
    const impValues = Float64Array.from(impAdmitted.value.coordinates, (_, c) => {
      const curve = impPiece.coordinates[c];
      if (!curve) return impPiece.still[c]!;
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, 0.5, "right", valBuf);
      return valBuf[0]!;
    });
    const impGap: number = between(
      siteWorld(impAdmitted.value, impValues, "couplerTip"),
      siteWorld(impAdmitted.value, impValues, "rockerTip"),
    );
    const minPhysicalGap: number = impossibleCoupler - rockerLen - Math.hypot(groundX, crankLen);
    assert.ok(impGap >= minPhysicalGap - 1e-4, `impossible gap ${impGap} m fell below physical lower bound ${minPhysicalGap} m`);
  });

  test("closes both opposite-sign branches of a degree-4 symmetric fold over 90..170 deg with origin-only contrast and 100 shuffled reads (#8851)", (): void => {
    const L: number = 0.1;
    const axisAngle = (ax: number, ay: number, az: number, rad: number): IAutoMovieQuaternion => {
      const s: number = Math.sin(rad / 2);
      return { x: ax * s, y: ay * s, z: az * s, w: Math.cos(rad / 2) };
    };
    const toTuple = (q: IAutoMovieQuaternion): readonly [number, number, number, number] => [q.x, q.y, q.z, q.w];
    const uVec: IAutoMovieVector3 = { x: Math.sqrt(3) / 2, y: 0, z: -0.5 };
    const vVec = (deltaDeg: number): IAutoMovieVector3 => {
      const rad: number = (deltaDeg * Math.PI) / 180;
      return { x: (Math.sqrt(3) / 2) * Math.cos(rad), y: (Math.sqrt(3) / 2) * Math.sin(rad), z: -0.5 };
    };
    const dot = (a: IAutoMovieVector3, b: IAutoMovieVector3): number => a.x * b.x + a.y * b.y + a.z * b.z;
    const cross = (a: IAutoMovieVector3, b: IAutoMovieVector3): IAutoMovieVector3 => ({
      x: a.y * b.z - a.z * b.y,
      y: a.z * b.x - a.x * b.z,
      z: a.x * b.y - a.y * b.x,
    });
    const analyticEdge = (deltaDeg: number, sign: -1 | 1): IAutoMovieVector3 => {
      const rad: number = (deltaDeg * Math.PI) / 180;
      const v = vVec(deltaDeg);
      const c: number = 0.25 + 0.75 * Math.cos(rad);
      const denom: number = 2 * (1 + c);
      const b: IAutoMovieVector3 = {
        x: (uVec.x + v.x) / denom,
        y: (uVec.y + v.y) / denom,
        z: (uVec.z + v.z) / denom,
      };
      const uv = cross(uVec, v);
      const uvLen: number = Math.hypot(uv.x, uv.y, uv.z);
      // Exact closed form avoids O(sqrt(eps)) cancellation in 1 - ||b||^2 at flat delta = 180 deg:
      // ||b||^2 = 1 / (2(1 + c)) => 1 - ||b||^2 = (1 + 2c) / (2(1 + c)) = 0.75 * (1 + cos(delta)) / (1 + c).
      const h: number = Math.sqrt(Math.max(0, (0.75 * (1 + Math.cos(rad))) / (1 + c)));
      if (uvLen === 0 || h === 0) return b;
      return {
        x: b.x + (sign * h * uv.x) / uvLen,
        y: b.y + (sign * h * uv.y) / uvLen,
        z: b.z + (sign * h * uv.z) / uvLen,
      };
    };

    // Flat home witness (delta = 180 deg): both opposite-sign branches coincide at (0, 0, -1),
    // while at c = 0 (cos(delta) = -1/3) their tips separate by sqrt(2) * L.
    const flatPlus = analyticEdge(180, 1);
    const flatMinus = analyticEdge(180, -1);
    assert.ok(between(flatPlus, flatMinus) < 1e-12);
    assert.ok(between(flatPlus, { x: 0, y: 0, z: -1 }) < 1e-12);
    const zeroCDeg: number = (Math.acos(-1 / 3) * 180) / Math.PI;
    assert.ok(nclose(between(analyticEdge(zeroCDeg, 1), analyticEdge(zeroCDeg, -1)), Math.SQRT2, 1e-12));

    // Spine port aligns +Y with +Z (Rx(+90 deg)); left hinge aligns +Y with u = (sqrt(3)/2, 0, -1/2) (Ry(+30) * Rz(-90)).
    const qSpine: IAutoMovieQuaternion = axisAngle(1, 0, 0, Math.PI / 2);
    const qLeft: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(
      axisAngle(0, 1, 0, Math.PI / 6),
      axisAngle(0, 0, 1, -Math.PI / 2),
    );
    const delta0: number = 90;
    const qRightWorld: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(
      axisAngle(0, 0, 1, (delta0 * Math.PI) / 180),
      qLeft,
    );
    const qRightLocal: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(
      AutoMovieGeometryQuaternion.inverse(qSpine),
      qRightWorld,
    );

    const buildFold = (sign: -1 | 1, holdTip: boolean): IAutoMoviePartAssembly => {
      const w0: IAutoMovieVector3 = analyticEdge(delta0, sign);
      const tipLeftLocal: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
        AutoMovieGeometryQuaternion.inverse(qLeft),
        { x: L * w0.x, y: L * w0.y, z: L * w0.z },
      );
      const tipRightLocal: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
        AutoMovieGeometryQuaternion.inverse(qRightWorld),
        { x: L * w0.x, y: L * w0.y, z: L * w0.z },
      );
      const leafPart = (tip: IAutoMovieVector3): IAutoMoviePartLeaf => ({
        type: "leaf",
        element: {
          shape: { type: "box", width: 0.02, height: 0.02, depth: 0.02 },
          weight: { type: "measured", kg: 0.1 },
          color: "#888888",
          roughness: 0.5,
        },
        ports: {
          hinge: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
        },
        sites: {
          origin: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, surface: { type: "point" } },
          tip: { frame: { xyz: [tip.x, tip.y, tip.z], xyzw: [0, 0, 0, 1] }, surface: { type: "point" } },
        },
      });
      const baseFrame: IAutoMoviePartLeaf = {
        type: "leaf",
        element: {
          shape: { type: "box", width: 0.02, height: 0.02, depth: 0.02 },
          weight: { type: "measured", kg: 1 },
          color: "#444444",
          roughness: 0.5,
        },
        ports: {
          spine: { frame: { xyz: [0, 0, 0], xyzw: toTuple(qSpine) }, accepts: "both" },
          leftHinge: { frame: { xyz: [0, 0, 0], xyzw: toTuple(qLeft) }, accepts: "both" },
        },
      };
      const rightCarrier: IAutoMoviePartLeaf = {
        type: "leaf",
        element: {
          shape: { type: "box", width: 0.02, height: 0.02, depth: 0.02 },
          weight: { type: "measured", kg: 0.2 },
          color: "#555555",
          roughness: 0.5,
        },
        ports: {
          spine: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
          rightHinge: { frame: { xyz: [0, 0, 0], xyzw: toTuple(qRightLocal) }, accepts: "both" },
        },
      };
      return {
        type: "assembly",
        base: "base",
        uses: {
          base: { part: baseFrame },
          rightCarrier: { part: rightCarrier },
          leftLeaf: { part: leafPart(tipLeftLocal) },
          rightLeaf: { part: leafPart(tipRightLocal) },
        },
        joins: {
          spineHinge: {
            type: "hinge",
            from: { use: "base", name: "spine" },
            to: { use: "rightCarrier", name: "spine" },
            range: [-180, 180],
            drive: "independent",
          },
          leftFold: {
            type: "hinge",
            from: { use: "base", name: "leftHinge" },
            to: { use: "leftLeaf", name: "hinge" },
            range: "endless",
            drive: "follower",
          },
          rightFold: {
            type: "hinge",
            from: { use: "rightCarrier", name: "rightHinge" },
            to: { use: "rightLeaf", name: "hinge" },
            range: "endless",
            drive: "follower",
          },
        },
        sites: {
          leftOrigin: { use: "leftLeaf", name: "origin" },
          rightOrigin: { use: "rightLeaf", name: "origin" },
          leftTip: { use: "leftLeaf", name: "tip" },
          rightTip: { use: "rightLeaf", name: "tip" },
        },
        controls: {
          spine: { joint: "spineHinge" },
          left: { joint: "leftFold" },
          right: { joint: "rightFold" },
        },
        rig: {
          couplings: [
            {
              type: "loop",
              id: holdTip ? "closeTip" : "closeOriginOnly",
              a: holdTip ? "leftTip" : "leftOrigin",
              b: holdTip ? "rightTip" : "rightOrigin",
              hold: {
                x: { type: "held", value: 0 },
                y: { type: "held", value: 0 },
                z: { type: "held", value: 0 },
                turnX: { type: "open" },
                turnY: { type: "open" },
                turnZ: { type: "open" },
              },
            },
          ],
        },
      };
    };
    const readSite = (rig: IAutoMovieResolvedRig, values: Float64Array, id: string): IAutoMovieVector3 => {
      const swept = AutoMovieKinematicsTreeSweep.sweep({
        rig,
        pose: {
          body: 0,
          root: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          values,
          velocity: null,
          rates: null,
        },
        want: {},
      });
      assert.ok(swept.success);
      const site = rig.rig.sites!.find((one) => one.id === id)!;
      assert.ok(site.on.type === "link");
      const off: number = 7 * rig.links.findIndex((one) => one.id === site.on.id);
      const f: Float64Array = swept.value.frames;
      return AutoMovieGeometryRigidTransform.prepareCompose({
        position: { x: f[off]!, y: f[off + 1]!, z: f[off + 2]! },
        rotation: { x: f[off + 3]!, y: f[off + 4]!, z: f[off + 5]!, w: f[off + 6]! },
      })(site.on.frame).position;
    };

    const alphaDeg = (deltaDeg: number): number => {
      const rad: number = (deltaDeg * Math.PI) / 180;
      return (2 * Math.atan2(2 * Math.cos(rad / 2), Math.sin(rad / 2)) * 180) / Math.PI;
    };
    const alpha90: number = alphaDeg(90);
    const dqLdDelta = (deltaDeg: number): number => -4 / (5 + 3 * Math.cos((deltaDeg * Math.PI) / 180));

    // 1. Both opposite-sign branches (+1 and -1) stay closed and follow analytic w(delta) over 90 -> 130 -> 170 deg,
    //    preserving the exact unlooped base driver, signed branch, interior accuracy, analytic sided rates,
    //    zero pose solves during BOTH compile and 100 shuffled reads.
    for (const sign of [1, -1] as const) {
      const compiled = AutoMovieGeometryModel.assemblePart({
        id: `degree4-fold-${sign > 0 ? "plus" : "minus"}`,
        root: { part: buildFold(sign, true) },
      });
      assert.ok(compiled.success, JSON.stringify(compiled));
      const made = partModelRig(compiled.value);
      assert.ok(made.success, JSON.stringify(made));
      const admittedRig = AutoMovieKinematicsRigAdmission.admit({ rig: made.value });
      assert.ok(admittedRig.success, JSON.stringify(admittedRig));
      const rig: IAutoMovieResolvedRig = admittedRig.value;
      const spineControl = made.value.controls?.spine;
      const leftControl = made.value.controls?.left;
      const rightControl = made.value.controls?.right;
      assert.ok(spineControl && spineControl.target.length > 0 && leftControl && rightControl);
      const spineCoord: number = rig.coordinates.findIndex((c) => c.of === spineControl.target);
      const leftCoord: number = rig.coordinates.findIndex((c) => c.of === leftControl.target);
      const rightCoord: number = rig.coordinates.findIndex((c) => c.of === rightControl.target);
      const spineValue = (value: number) => ({
        of: spineControl.target,
        ...(spineControl.axisId === undefined ? {} : { axis: spineControl.axisId }),
        value,
      });
      const staging: IAutoMovieStaging = {
        ...TRIAL_SETTING,
        tolerance: { distance: 0.0002, angle: 0.1, time: 0.001 },
        id: `degree4-play-${sign > 0 ? "plus" : "minus"}`,
        end: atMoment("end"),
        bodies: [placeBody("fold", made.value, {}, true)],
        statements: [
          momentAt("begin", 0),
          momentAt("mid", 0.5),
          momentAt("end", 1),
          baseOf("openFold", "fold", spanOf(atMoment("begin"), atMoment("end")), [
            { at: atMoment("begin"), values: [spineValue(0)] },
            { at: atMoment("mid"), values: [spineValue(40)] },
            { at: atMoment("end"), values: [spineValue(80)] },
          ]),
        ],
      };
      // Unlooped control with identical base driver to verify the loop preserves the authored driver exactly.
      const unloopedRig = { ...made.value, couplings: [] };
      const unloopedPlayed = playRounds({
        ...staging,
        id: `degree4-unlooped-${sign > 0 ? "plus" : "minus"}`,
        bodies: [placeBody("fold", unloopedRig, {}, true)],
      });
      assert.deepEqual(unloopedPlayed.violations, [], unloopedPlayed.detail);
      const unloopedWritten = AutoMovieKinematicsMovementWriting.write(
        unloopedPlayed.timed,
        unloopedPlayed.movement,
        { name: `degree4-unlooped-${sign > 0 ? "plus" : "minus"}`, loose: [] },
      );
      assert.ok(unloopedWritten.success && unloopedWritten.value !== null);
      const unloopedReader = AutoMovieKinematicsMotionPlaying.prepare({ motion: unloopedWritten.value });
      assert.ok(unloopedReader.success);

      const compileSolveSpy = vi.spyOn(AutoMovieKinematicsPoseSolve, "solve");
      let played: ReturnType<typeof playRounds>;
      try {
        played = playRounds(staging);
        assert.equal(
          compileSolveSpy.mock.calls.length,
          0,
          `spherical degree-4 fold branch ${sign} must close in followRing with 0 pose solves during compile`,
        );
      } finally {
        compileSolveSpy.mockRestore();
      }
      assert.deepEqual(played.violations, [], played.detail);
      const written = AutoMovieKinematicsMovementWriting.write(played.timed, played.movement, {
        name: staging.id,
        loose: [],
      });
      assert.ok(written.success && written.value !== null);
      const prepared = AutoMovieKinematicsMotionPlaying.prepare({ motion: written.value });
      assert.ok(prepared.success);
      const reader = prepared.value;

      const instants: readonly number[] = Array.from({ length: 100 }, (_, k) => k / 99);
      const solveSpy = vi.spyOn(AutoMovieKinematicsPoseSolve, "solve");
      try {
        const sequential = instants.map((second) =>
          reader.read({ second, side: second === 1 ? "left" : "right", rates: true }),
        );
        for (let step: number = 0; step < 100; ++step) {
          const idx: number = (41 * step + 7) % 100;
          const second: number = instants[idx]!;
          const shuffled = reader.read({ second, side: second === 1 ? "left" : "right", rates: true });
          assert.deepEqual(shuffled, sequential[idx]);
        }
        assert.equal(solveSpy.mock.calls.length, 0, "degree-4 fold prepared playback must never invoke pose solver");

        // Check both authored cuts (0, 0.5, 1) and held-out interiors (0.25, 0.75) against unlooped driver,
        // exact analytic branch w(delta), qL/qR angles, and exact analytic sided rates.
        for (const second of [0, 0.25, 0.5, 0.75, 1]) {
          const side = second === 1 ? "left" : "right";
          const sample = reader.read({ second, side, rates: true });
          const refSample = unloopedReader.value.read({ second, side, rates: true });
          const body = sample.bodies[0];
          const refBody = refSample.bodies[0];
          assert.ok(body?.type === "present" && refBody?.type === "present");
          assert.ok(
            Math.abs(body.values[spineCoord]! - refBody.values[spineCoord]!) <= 1e-12,
            `driver shifted from unlooped base at t=${second}: ${body.values[spineCoord]} vs ${refBody.values[spineCoord]}`,
          );
          const actualDelta: number = delta0 + body.values[spineCoord]!;
          if (second === 0 || second === 0.5 || second === 1) {
            const expectedDelta: number = second === 0 ? 90 : second === 0.5 ? 130 : 170;
            assert.ok(nclose(actualDelta, expectedDelta, 1e-9));
          }
          const leftTip = readSite(rig, body.values, "leftTip");
          const rightTip = readSite(rig, body.values, "rightTip");
          const leftOrigin = readSite(rig, body.values, "leftOrigin");
          const rightOrigin = readSite(rig, body.values, "rightOrigin");
          assert.ok(between(leftOrigin, rightOrigin) <= 1e-6);
          assert.ok(between(leftTip, rightTip) <= 0.0002, `fold branch ${sign} tip gap at t=${second} (delta=${actualDelta})`);
          const wExpected = analyticEdge(actualDelta, sign);
          const expectedTip: IAutoMovieVector3 = { x: L * wExpected.x, y: L * wExpected.y, z: L * wExpected.z };
          assert.ok(
            between(leftTip, expectedTip) <= 0.0002,
            `fold branch ${sign} drifted from analytic edge at t=${second} (delta=${actualDelta})`,
          );
          const expectedQL: number = sign > 0 ? alphaDeg(actualDelta) - alpha90 : 0;
          assert.ok(
            nclose(body.values[leftCoord]!, expectedQL, 0.05),
            `branch ${sign} qL at t=${second}: ${body.values[leftCoord]} vs ${expectedQL}`,
          );
          assert.ok(
            nclose(body.values[rightCoord]!, -expectedQL, 0.05),
            `branch ${sign} qR at t=${second}: ${body.values[rightCoord]} vs ${-expectedQL}`,
          );
          assert.ok(body.rates !== null && refBody.rates !== null);
          const spineRate: number = body.rates[spineCoord]!;
          assert.ok(Math.abs(spineRate - refBody.rates[spineCoord]!) <= 1e-12);
          const expectedQLRate: number = sign > 0 ? dqLdDelta(actualDelta) * spineRate : 0;
          // At fit cuts (0, 0.5, 1) rates match analytic formula tightly; interiors match cubic tangent.
          const rateTol: number = second === 0 || second === 0.5 || second === 1 ? 1e-6 : 0.2;
          assert.ok(
            Math.abs(body.rates[leftCoord]! - expectedQLRate) <= rateTol,
            `branch ${sign} qL rate at t=${second}: ${body.rates[leftCoord]} vs ${expectedQLRate}`,
          );
          assert.ok(
            Math.abs(body.rates[rightCoord]! + expectedQLRate) <= rateTol,
            `branch ${sign} qR rate at t=${second}: ${body.rates[rightCoord]} vs ${-expectedQLRate}`,
          );
          const signedVol: number = dot(cross(uVec, vVec(actualDelta)), leftTip);
          assert.equal(Math.sign(signedVol), sign, `fold branch ${sign} changed orientation at t=${second}`);
        }
      } finally {
        solveSpy.mockRestore();
      }
    }

    // 2. Origin-only pin contrast: pinning only the shared vertex O leaves the leaf tips unconstrained
    //    so driving spineHinge to delta = 170 deg separates leftTip and rightTip by > 50 mm.
    const originOnlyCompiled = AutoMovieGeometryModel.assemblePart({
      id: "degree4-fold-origin-only",
      root: { part: buildFold(1, false) },
    });
    assert.ok(originOnlyCompiled.success, JSON.stringify(originOnlyCompiled));
    const originOnlyMade = partModelRig(originOnlyCompiled.value);
    assert.ok(originOnlyMade.success, JSON.stringify(originOnlyMade));
    const originOnlyAdmitted = AutoMovieKinematicsRigAdmission.admit({ rig: originOnlyMade.value });
    assert.ok(originOnlyAdmitted.success, JSON.stringify(originOnlyAdmitted));
    const originSpine = originOnlyMade.value.controls?.spine;
    assert.ok(originSpine && originSpine.target.length > 0);
    const originPlayed = playRounds({
      ...TRIAL_SETTING,
      id: "degree4-origin-only-play",
      end: atMoment("end"),
      bodies: [placeBody("fold", originOnlyMade.value, {}, true)],
      statements: [
        momentAt("begin", 0),
        momentAt("end", 1),
        baseOf("openFold", "fold", spanOf(atMoment("begin"), atMoment("end")), [
          {
            at: atMoment("begin"),
            values: [{ of: originSpine.target, ...(originSpine.axisId === undefined ? {} : { axis: originSpine.axisId }), value: 0 }],
          },
          {
            at: atMoment("end"),
            values: [{ of: originSpine.target, ...(originSpine.axisId === undefined ? {} : { axis: originSpine.axisId }), value: 80 }],
          },
        ]),
      ],
    });
    assert.deepEqual(originPlayed.violations, [], originPlayed.detail);
    const originWritten = AutoMovieKinematicsMovementWriting.write(originPlayed.timed, originPlayed.movement, {
      name: "degree4-origin-only-play",
      loose: [],
    });
    assert.ok(originWritten.success && originWritten.value !== null);
    const originReader = AutoMovieKinematicsMotionPlaying.prepare({ motion: originWritten.value });
    assert.ok(originReader.success);
    const originEnd = originReader.value.read({ second: 1, side: "left", rates: false }).bodies[0];
    assert.ok(originEnd?.type === "present");
    const separatedGap: number = between(
      readSite(originOnlyAdmitted.value, originEnd.values, "leftTip"),
      readSite(originOnlyAdmitted.value, originEnd.values, "rightTip"),
    );
    assert.ok(separatedGap > 0.05, `origin-only pin should allow leaf tips to separate, got ${separatedGap} m`);
    // 3. Separate 9-key keyed-driver control at 0.001 m tolerance (preserved alongside the strict 3-key 0.0002 m baseOf regression above).
    for (const sign of [1, -1] as const) {
      const compiled = AutoMovieGeometryModel.assemblePart({
        id: `degree4-fold-keyed-${sign > 0 ? "plus" : "minus"}`,
        root: { part: buildFold(sign, true) },
      });
      assert.ok(compiled.success, JSON.stringify(compiled));
      const made = partModelRig(compiled.value);
      assert.ok(made.success, JSON.stringify(made));
      const admittedRig = AutoMovieKinematicsRigAdmission.admit({ rig: made.value });
      assert.ok(admittedRig.success, JSON.stringify(admittedRig));
      const rig: IAutoMovieResolvedRig = admittedRig.value;
      const spineControl = made.value.controls?.spine;
      assert.ok(spineControl && spineControl.target.length > 0);
      const spineCoord: number = rig.coordinates.findIndex((c) => c.of === spineControl.target);
      const spineValue = (value: number) => ({
        of: spineControl.target,
        ...(spineControl.axisId === undefined ? {} : { axis: spineControl.axisId }),
        value,
      });
      const foldSteps: readonly number[] = [0, 1, 2, 3, 4, 5, 6, 7, 8];
      const staging: IAutoMovieStaging = {
        ...TRIAL_SETTING,
        tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
        id: `degree4-keyed-play-${sign > 0 ? "plus" : "minus"}`,
        end: atMoment("f8"),
        bodies: [placeBody("fold", made.value, {}, true)],
        statements: [
          ...foldSteps.map((k) => momentAt(`f${k}`, k / 8)),
          {
            type: "keys",
            id: "openFold",
            body: "fold",
            pace: { type: "keyed" },
            keys: foldSteps.map((k) => ({ at: atMoment(`f${k}`), values: [spineValue(10 * k)] })),
          },
        ],
      };
      const played = playRounds(staging);
      assert.deepEqual(played.violations, [], played.detail);
      const written = AutoMovieKinematicsMovementWriting.write(played.timed, played.movement, {
        name: staging.id,
        loose: [],
      });
      assert.ok(written.success && written.value !== null);
      const prepared = AutoMovieKinematicsMotionPlaying.prepare({ motion: written.value });
      assert.ok(prepared.success);
      for (const [second, expectedDelta] of [[0, 90], [0.5, 130], [1, 170]] as const) {
        const sample = prepared.value.read({ second, side: second === 1 ? "left" : "right", rates: false });
        const body = sample.bodies[0];
        assert.ok(body?.type === "present");
        assert.ok(nclose(body.values[spineCoord]!, expectedDelta - delta0, 0.1));
        const leftTip = readSite(rig, body.values, "leftTip");
        const rightTip = readSite(rig, body.values, "rightTip");
        assert.ok(between(leftTip, rightTip) <= 0.001, `keyed fold branch ${sign} tip gap at delta=${expectedDelta}`);
        const wExpected = analyticEdge(expectedDelta, sign);
        const expectedTip: IAutoMovieVector3 = { x: L * wExpected.x, y: L * wExpected.y, z: L * wExpected.z };
        assert.ok(between(leftTip, expectedTip) <= 0.001, `keyed fold branch ${sign} drifted at delta=${expectedDelta}`);
        const signedVol: number = dot(cross(uVec, vVec(expectedDelta)), leftTip);
        assert.equal(Math.sign(signedVol), sign, `keyed fold branch ${sign} changed orientation at delta=${expectedDelta}`);
      }
    }
  });

  test("falls back to pose-solve for a nonconcurrent skew loop while preserving driver and rejecting impossible closure (#8851)", (): void => {
    // A orbit lies in z = 0 centered at (0, 0, 0) with unit radius 1 about +Z;
    // B orbit lies in y = 0 centered at (centerX, 0, 0) with unit radius 1 about +Y.
    // At centerX = 2 only (+1, 0, 0) is common (-X is spurious). At centerX = 2.5 closure is impossible.
    const buildSkewRig = (centerX: number): IAutoMovieRig => ({
      type: "rig",
      id: `skew-loop-${centerX}`,
      links: [
        { id: "base", mass: null, solids: [] },
        { id: "carrierA", mass: null, solids: [] },
        { id: "armA", mass: null, solids: [] },
        { id: "armB", mass: null, solids: [] },
      ],
      joints: [
        {
          id: "driveA",
          parent: "base",
          child: "carrierA",
          frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          motion: { type: "axes", axes: [{ id: "turn", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: { least: -180, most: 180 }, rest: 0 }] },
        },
        {
          id: "qA",
          parent: "carrierA",
          child: "armA",
          frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          motion: { type: "axes", axes: [{ id: "turn", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: { least: -180, most: 180 }, rest: 0 }] },
        },
        {
          id: "qB",
          parent: "base",
          child: "armB",
          frame: { position: { x: centerX, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          motion: { type: "axes", axes: [{ id: "turn", motion: "turn", direction: { x: 0, y: 1, z: 0 }, range: { least: -180, most: 180 }, rest: 0 }] },
        },
      ],
      sites: [
        { id: "tipA", surface: { type: "point" }, on: { type: "link", id: "armA", frame: { position: { x: 1, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } } },
        { id: "tipB", surface: { type: "point" }, on: { type: "link", id: "armB", frame: { position: { x: -1, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } } },
      ],
      couplings: [
        {
          type: "loop",
          id: "skewPin",
          a: "tipA",
          b: "tipB",
          hold: {
            x: { type: "held", value: 0 },
            y: { type: "held", value: 0 },
            z: { type: "held", value: 0 },
            turnX: { type: "open" },
            turnY: { type: "open" },
            turnZ: { type: "open" },
          },
        },
      ],
    });

    const skewRig = buildSkewRig(2);
    const admittedSkew = AutoMovieKinematicsRigAdmission.admit({ rig: skewRig });
    assert.ok(admittedSkew.success);
    const staging: IAutoMovieStaging = {
      ...TRIAL_SETTING,
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      id: "skew-fallback-feasible",
      end: atMoment("end"),
      bodies: [placeBody("skew", skewRig, {}, true)],
      statements: [
        momentAt("begin", 0),
        momentAt("mid", 0.5),
        momentAt("end", 1),
        {
          ...baseOf("driveSkew", "skew", spanOf(atMoment("begin"), atMoment("end")), [
            { at: atMoment("begin"), values: [{ of: "driveA", axis: "turn", value: 0 }] },
            { at: atMoment("mid"), values: [{ of: "driveA", axis: "turn", value: 30 }] },
            { at: atMoment("end"), values: [{ of: "driveA", axis: "turn", value: 60 }] },
          ]),
          correction: { by: [{ body: "skew", of: "qA", axis: "turn" }, { body: "skew", of: "qB", axis: "turn" }] },
        },
      ],
    };

    const compileSpy = vi.spyOn(AutoMovieKinematicsPoseSolve, "solve");
    let played: ReturnType<typeof playRounds>;
    try {
      played = playRounds(staging);
      assert.ok(compileSpy.mock.calls.length > 0, "nonconcurrent skew loop must fall back to pose-solve during compile");
    } finally {
      compileSpy.mockRestore();
    }
    assert.deepEqual(played.violations, [], played.detail);
    const written = AutoMovieKinematicsMovementWriting.write(played.timed, played.movement, {
      name: staging.id,
      loose: [],
    });
    assert.ok(written.success && written.value !== null);
    const prepared = AutoMovieKinematicsMotionPlaying.prepare({ motion: written.value });
    assert.ok(prepared.success);
    const reader = prepared.value;
    const seekSpy = vi.spyOn(AutoMovieKinematicsPoseSolve, "solve");
    try {
      for (const second of [0, 0.25, 0.5, 0.75, 1]) {
        const sample = reader.read({ second, side: second === 1 ? "left" : "right", rates: true });
        const body = sample.bodies[0];
        assert.ok(body?.type === "present");
        const d: number = body.values[0]!;
        assert.ok(nclose(body.values[1]!, -d, 0.1), `qA at t=${second}: ${body.values[1]} vs ${-d}`);
        assert.ok(nclose(body.values[2]!, 0, 0.1), `qB at t=${second}: ${body.values[2]} vs 0`);
      }
      assert.equal(seekSpy.mock.calls.length, 0, "skew fallback prepared playback must never invoke pose solver");
    } finally {
      seekSpy.mockRestore();
    }

    // Impossible skew closure: moving B center outward to x = 2.5 leaves >= 0.5 m physical gap.
    const impossibleSkew = playRounds({
      ...staging,
      id: "skew-fallback-impossible",
      bodies: [placeBody("skew", buildSkewRig(2.5), {}, true)],
    });
    assert.ok(impossibleSkew.violations.length > 0, "impossible outward skew loop must report violations");
  });
});
