import { nclose } from "@automovie/config";
import {
  AutoMovieGeometryCubicPieceOperations as Cubic,
  AutoMovieGeometryModel,
  AutoMovieGeometryRigidTransform,
} from "@automovie/geometry";
import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMovieResolvedRig,
  IAutoMovieRigidTransform,
  IAutoMovieStaging,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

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
        Cubic.readStagedCurve(curve, second, side, valBuf);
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
});
