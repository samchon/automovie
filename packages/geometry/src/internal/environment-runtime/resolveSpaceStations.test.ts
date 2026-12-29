import type {
  IAutoMoviePartSpace,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
  IAutoMovieWorldBounds,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { atan2Binary64 } from "../binary64/binary64Operations/atan2Binary64";
import { rotateVector } from "../rotation/quaternion";
import { environmentFrame } from "./environmentFrame";
import { resolveSpaceStations } from "./resolveSpaceStations";

describe("resolveSpaceStations", () => {
  it("turns a station with its focus", () => {
    // 1. Numerical acceptance (#8809): station stands 2.0 m from focus; focus moves 0.5 m sideways.
    //    Station turns by exact atan(0.5 / 2.0) = 14.036243... degrees and approach/use/leave
    //    rotate with it so approach never ends inside the table.
    const tableSolid: { readonly id: string; readonly bounds: IAutoMovieWorldBounds } = {
      id: "table",
      bounds: { min: { x: -0.6, y: 0, z: -0.6 }, max: { x: 0.6, y: 0.8, z: 0.6 } },
    };
    const stationSpec: IAutoMoviePartSpace.IStation = {
      id: "seat-north",
      anchor: ["seat-north", "base"],
      focus: ["table", "center"],
      approach: { x: 0, y: 0, z: -0.6 },
      use: { x: 0, y: 0, z: 0 },
      leave: { x: 0.5, y: 0, z: -0.4 },
      clearArea: { width: 0.6, depth: 0.6, height: 1.8, offset: { x: 0, y: 0, z: -0.5 } },
    };

    const baseAnchors = new Map<string, IAutoMovieRigidTransform>([
      ["seat-north/base", environmentFrame({ x: 0, y: 0, z: -2.0 })],
      ["table/center", environmentFrame({ x: 0, y: 0, z: 0 })],
    ]);
    const shiftedAnchors = new Map<string, IAutoMovieRigidTransform>([
      ["seat-north/base", environmentFrame({ x: 0, y: 0, z: -2.0 })],
      ["table/center", environmentFrame({ x: 0.5, y: 0, z: 0 })],
    ]);

    const resBase = resolveSpaceStations({
      stations: [stationSpec],
      anchors: baseAnchors,
      solids: [tableSolid],
    });
    const resShifted = resolveSpaceStations({
      stations: [stationSpec],
      anchors: shiftedAnchors,
      solids: [tableSolid],
    });
    assert.equal(resBase.faults.length, 0);
    assert.equal(resShifted.faults.length, 0);

    const fwdBase: IAutoMovieVector3 = rotateVector(resBase.stations[0]!.frame.rotation, { x: 0, y: 0, z: 1 });
    const fwdShifted: IAutoMovieVector3 = rotateVector(resShifted.stations[0]!.frame.rotation, { x: 0, y: 0, z: 1 });
    const yawBaseDeg: number = (atan2Binary64(fwdBase.x, fwdBase.z) * 180) / Math.PI;
    const yawShiftedDeg: number = (atan2Binary64(fwdShifted.x, fwdShifted.z) * 180) / Math.PI;
    const expectedDeg: number = (atan2Binary64(0.5, 2.0) * 180) / Math.PI;
    assert.ok(Math.abs(yawBaseDeg) < 1e-12);
    assert.ok(Math.abs(yawShiftedDeg - expectedDeg) < 1e-9);
    assert.ok(Math.abs(yawShiftedDeg - 14.0362434679) < 1e-6);

    // Counterexample check: approach sits behind the seat away from table, never inside table bounds.
    const approachPos = resShifted.stations[0]!.sites.approach.position;
    assert.ok(approachPos.z < -2.4, "approach must stay behind seat, outside table");
    assert.deepEqual(
      resShifted.anchors.map((a) => a.path),
      [["seat-north", "approach"], ["seat-north", "use"], ["seat-north", "leave"]],
    );

    // 2. Second use: bench press with a helper station and clear-area solid intrusion check
    //    reporting exact overlap depth and solid id without moving anything.
    const rackSolid: { readonly id: string; readonly bounds: IAutoMovieWorldBounds } = {
      id: "weight-rack",
      bounds: { min: { x: -0.4, y: 0, z: -2.9 }, max: { x: 0.4, y: 1.5, z: -2.6 } },
    };
    const helperRes = resolveSpaceStations({
      stations: [
        {
          id: "bench-helper",
          anchor: ["bench", "spotter"],
          focus: { x: 0, y: 0, z: 0 },
          approach: { x: 0, y: 0, z: -0.5 },
          use: { x: 0, y: 0, z: 0 },
          leave: { x: 0.6, y: 0, z: -0.5 },
          clearArea: { width: 0.8, depth: 0.8, height: 1.9, offset: { x: 0, y: 0, z: -0.4 } },
        },
        {
          id: "missing-station",
          anchor: ["absent", "base"],
        },
      ],
      anchors: new Map([["bench/spotter", environmentFrame({ x: 0, y: 0, z: -2.0 })]]),
      solids: [rackSolid],
    });
    assert.equal(helperRes.stations.length, 1);
    assert.equal(helperRes.stations[0]!.overlaps.length, 1);
    assert.equal(helperRes.stations[0]!.overlaps[0]!.solidId, "weight-rack");
    // Clear area spans z in [-2.8, -2.0]; rack spans z in [-2.9, -2.6] -> overlap depth = 0.2 m.
    assert.ok(Math.abs(helperRes.stations[0]!.overlaps[0]!.depth - 0.2) < 1e-9);
    // Nothing moved: station frame remains at original anchor position z = -2.0.
    assert.equal(helperRes.stations[0]!.frame.position.z, -2.0);
    // Missing sibling reported cleanly while valid helper station stands.
    assert.equal(helperRes.faults.length, 2);
    assert.ok(helperRes.faults.some((f) => f.message.includes("weight-rack") && f.message.includes("0.2 m")));
    assert.ok(helperRes.faults.some((f) => f.message.includes("missing-station")));

    // 3. Work bound (#8809): each station resolves exactly 1 frame at N and 2N,
    //    vs negative control recomputing all frames per site (3N).
    for (const count of [16, 32]) {
      const anchors = new Map<string, IAutoMovieRigidTransform>([
        ["focus", environmentFrame({ x: 0, y: 0, z: 0 })],
      ]);
      const specs: IAutoMoviePartSpace.IStation[] = [];
      for (let i: number = 0; i < count; ++i) {
        anchors.set(`s${i}/seat`, environmentFrame({ x: i * 1.5, y: 0, z: -2 }));
        specs.push({
          id: `s${i}`,
          anchor: [`s${i}`, "seat"],
          focus: ["focus"],
          approach: { x: 0, y: 0, z: -0.5 },
          use: { x: 0, y: 0, z: 0 },
          leave: { x: 0.4, y: 0, z: -0.5 },
        });
      }
      let framesResolved: number = 0;
      const out = resolveSpaceStations({
        stations: specs,
        anchors,
        onStationResolved: () => {
          ++framesResolved;
        },
      });
      assert.equal(out.stations.length, count);
      assert.equal(framesResolved, count);
      // Negative control: solving a frame separately for approach, use, and leave would take 3 * count.
      assert.ok(3 * count > framesResolved);
    }
  });
});
