import type { IAutoMovieResolvedRig, IAutoMovieRigJoint, IAutoMovieStagedCurve, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsRigAdmission } from "../../services/AutoMovieKinematicsRigAdmission";
import { acceptStaged } from "../test/acceptStaged";
import { followRing } from "./followRing";
import { readKnot } from "./readKnot";

const LEVEL = { x: 0, y: 0, z: 0, w: 1 };

test("a parallelogram follows its crank, and each second of the ring is solved once", (): void => {
  const at = (x: number, y: number): IAutoMovieVector3 => ({ x, y, z: 0 });
  const hinge = (id: string, parent: string, position: IAutoMovieVector3): IAutoMovieRigJoint => ({
    id, parent, child: id, frame: { position, rotation: LEVEL },
    motion: { type: "axes", axes: [{ id: "turn", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: { least: -170, most: 170 }, rest: 0 }] },
  });
  const rig: IAutoMovieResolvedRig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: {
    type: "rig", id: "table", links: ["base", "crank", "top", "rocker"].map((id) => ({ id, mass: null, solids: [] })),
    joints: [hinge("crank", "base", at(0, 0)), hinge("top", "crank", at(0, 1)), hinge("rocker", "base", at(2, 0))],
  } }));
  const numberOf = (id: string): number => rig.links.findIndex((one) => one.id === id);
  const [crank, top, rocker] = ["crank", "top", "rocker"].map((id) => rig.links[numberOf(id)]!.first) as [number, number, number];
  const end = (id: string, position: IAutoMovieVector3): IAutoMovieResolvedRig.IFixed => ({ link: numberOf(id), transform: { position, rotation: LEVEL } });

  let reads: number = 0;
  const coefficients: Float64Array = Float64Array.of(0, 30, 0, 0);
  // The crank turns by 30 degrees in one second.
  const drive: IAutoMovieStagedCurve = { kind: "scalar", width: 1, times: Float64Array.of(0, 1), get coefficients() { reads += 1; return coefficients; } };
  readKnot(drive, 0, "right");
  const once: number = reads;
  reads = 0;
  const found = followRing(
    rig, { type: "loop", a: end("top", at(2, 0)), b: end("rocker", at(0, 1)), hold: {} }, [top, rocker],
    { coordinates: rig.coordinates.map((_, index) => (index === crank ? drive : null)), still: new Float64Array(3) },
    { start: 0, end: 1 }, { distance: 0.001, time: 0.001, values: [0.1, 0.1] },
  );
  // Both ends of the time and the three quarters between them, each once.
  assert.equal(reads, 5 * once);
  const [level, side] = found!.map((one) => readKnot(one as IAutoMovieStagedCurve, 0.5, "right").value[0]!) as [number, number];
  assert.ok(Math.abs(level + 15) < 1e-9 && Math.abs(side - 15) < 1e-9, `${level} and ${side} degrees`);
});

test("followRing prepares the planar chain once without sweeping unrelated links per solved second", (): void => {
  const at = (x: number, y: number): IAutoMovieVector3 => ({ x, y, z: 0 });
  const hinge = (id: string, parent: string, position: IAutoMovieVector3): IAutoMovieRigJoint => ({
    id, parent, child: id, frame: { position, rotation: LEVEL },
    motion: { type: "axes", axes: [{ id: "turn", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: { least: -170, most: 170 }, rest: 0 }] },
  });
  const extras = Array.from({ length: 12 }, (_, i) => `extra${i}`);
  const rig: IAutoMovieResolvedRig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: {
    type: "rig", id: "tableWithTail",
    links: ["base", "crank", "top", "rocker", ...extras].map((id) => ({ id, mass: null, solids: [] })),
    joints: [
      hinge("crank", "base", at(0, 0)),
      hinge("top", "crank", at(0, 1)),
      hinge("rocker", "base", at(2, 0)),
      ...extras.map((id, i) => hinge(id, i === 0 ? "base" : extras[i - 1]!, at(0, 0.5))),
    ],
  } }));
  const numberOf = (id: string): number => rig.links.findIndex((one) => one.id === id);
  const [crank, top, rocker] = ["crank", "top", "rocker"].map((id) => rig.links[numberOf(id)]!.first) as [number, number, number];
  const end = (id: string, position: IAutoMovieVector3): IAutoMovieResolvedRig.IFixed => ({ link: numberOf(id), transform: { position, rotation: LEVEL } });

  let sweepJointReads: number = 0;
  const watchedJoints = new Proxy(rig.rig.joints!, {
    get(target, key) {
      if (typeof key === "string" && /^[0-9]+$/.test(key)) ++sweepJointReads;
      return Reflect.get(target, key, target);
    },
  });
  const watchedRig: IAutoMovieResolvedRig = { ...rig, rig: { ...rig.rig, joints: watchedJoints } };
  const drive: IAutoMovieStagedCurve = {
    kind: "scalar", width: 1, times: Float64Array.of(0, 1), coefficients: Float64Array.of(0, 30, 0, 0),
  };
  const found = followRing(
    watchedRig, { type: "loop", a: end("top", at(2, 0)), b: end("rocker", at(0, 1)), hold: {} }, [top, rocker],
    { coordinates: rig.coordinates.map((_, index) => (index === crank ? drive : null)), still: new Float64Array(rig.coordinates.length) },
    { start: 0, end: 1 }, { distance: 0.001, time: 0.001, values: [0.1, 0.1] },
  );
  assert.ok(found !== null);
  const [level, side] = found.map((one) => readKnot(one as IAutoMovieStagedCurve, 0.5, "right").value[0]!) as [number, number];
  assert.ok(Math.abs(level + 15) < 1e-6 && Math.abs(side - 15) < 1e-6, `${level} and ${side} degrees`);
  // Only the single initial planarity viewRing sweeps the 3 ring joints (<= 6 reads);
  // two sweeps per solved second would read joints > 30 times.
  assert.ok(sweepJointReads <= 10, `expected <= 10 joint reads for prepared planar chain, got ${sweepJointReads}`);
});
