import { vclose } from "@automovie/config";
import { AutoMovieGeometryBoneIndex as Index, AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import type {
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IGoalContext } from "../human-goals/IGoalContext";
import type { IRig } from "../performance/retainedRigs";
import { prepareGripDriveTool } from "./prepareGripDriveTool";

const idRot = { x: 0, y: 0, z: 0, w: 1 };
const frame = (x: number, y: number, z: number, rotation = idRot): Frame => ({ position: { x, y, z }, rotation });

function subject(id: string): Reader.ISubject {
  const bones: IAutoMovieResolvedBone[] = [];
  bones[Index.rightLowerArm] = { bone: "rightLowerArm", worldPosition: { x: -0.2, y: 1, z: 0 },
    localRotation: idRot, worldRotation: idRot };
  bones[Index.rightHand] = { bone: "rightHand", worldPosition: { x: -0.2, y: 0.9, z: 0.2 },
    localRotation: idRot, worldRotation: idRot };
  return {
    id, root: frame(0, 0, 0), bones, motion: null, placement: null, frames: [], clinical: null, polygon: null,
    velocity: null, angularVelocity: null, limbs: [], travel: [], layers: [], coverage: null, surfaces: [], bindings: [],
  };
}

const row: Reader.IAction = {
  performer: "a", action: "loosen", program: "turnFastener",
  occurrence: { root: "loosen", path: [], iterations: [] }, role: null, overlay: null,
  entry: 0, interval: { start: 0, end: 4 }, entryBase: "standing", exitBase: "standing",
  defaults: [], variations: [], requested: undefined, decisive: 2, events: [],
  instants: [
    { name: "start", filmSecond: 0 },
    { name: "engage", filmSecond: 1 },
    { name: "turned", filmSecond: 3 },
    { name: "end", filmSecond: 4 },
  ],
};

test("prepareGripDriveTool mates a held tool through a mounted fastener chain and withdraws along +Y", () => {
  const rig: IRig = {
    parents: new Map([["rightHand", "rightLowerArm"]]),
    sites: new Map([["gripRight", { bone: "rightHand", frame: frame(0, 0, 0) }]]),
  };
  const hubFrame = frame(0, 0.5, 0.4);
  const fastenerMount = frame(0, 0, 0.1);
  const fastenerOffset = frame(0, 0, 0);
  const context: IGoalContext = {
    actors: new Set(["a"]),
    rigs: new Map([["a", rig]]),
    terminal: 4,
    driven: new Map(),
    declarations: new Map([
      ["hub", { id: "hub", points: {}, frame: hubFrame }],
      ["fastener", { id: "fastener", points: {}, frame: frame(0, 0, 0) }],
      ["wrench", { id: "wrench", points: {}, frame: frame(0, 0, 0) }],
    ]),
    custody: [
      { prop: "wrench", carrier: "a", site: "gripRight", bone: "rightHand", moving: false,
        frame: frame(0, 0, 0), interval: { start: 0, end: 4 } },
      { prop: "fastener", carrier: "hub", site: "mount", bone: null, moving: false,
        frame: fastenerOffset, interval: { start: 0, end: 4 } },
    ],
    base: (id) => (id === "a" ? subject("a") : undefined),
    props: {
      declarations: [],
      sites: new Map([
        ["hub", new Map([["mount", fastenerMount]])],
        ["wrench", new Map([["drive", frame(0, 0.2, 0)]])],
      ]),
      drives: {
        has: (id) => id === "fastener",
        crankRadius: () => undefined,
        station: () => undefined,
        bound: () => null,
        at: (id, site, instant, root) => {
          if (id !== "fastener" || site !== "drive" || !root) return undefined;
          const deg = Math.max(0, Math.min(1, (instant.filmSecond - 1) / 2)) * 90;
          return { position: root.position, rotation: Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(deg) };
        },
        pose: () => undefined,
      },
    },
  };
  const request = {
    side: "right" as const,
    tool: { prop: "wrench", site: "drive" },
    target: { type: "site" as const, entity: "fastener", site: "drive" },
    angle: 90,
    clearance: 0.05,
    time: "engage",
    holdEnd: "turned",
    end: "end",
  };
  const result = prepareGripDriveTool(context, row, request);
  assert.ok(result.success);
  const engage = result.value.arm.at({ filmSecond: 1 }, subject("a"));
  assert.ok(engage.success && engage.value);
  // Fastener sits at hub (0, 0.5, 0.4) + mount (0, 0, 0.1) = (0, 0.5, 0.5); tool drive is +0.2 Y so wrist is at y = 0.3.
  assert.ok(vclose(engage.value.point, { x: 0, y: 0.3, z: 0.5 }, 1e-12));

  // Negative checks: negative clearance, unheld tool, and missing drive are refused.
  assert.equal(prepareGripDriveTool(context, row, { ...request, clearance: -0.01 }).success, false);
  assert.equal(prepareGripDriveTool({ ...context, custody: [] }, row, request).success, false);
  assert.equal(prepareGripDriveTool({ ...context, props: { ...context.props, drives: undefined } }, row, request).success, false);
});
