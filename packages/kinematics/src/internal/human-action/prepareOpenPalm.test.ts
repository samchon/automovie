import { vclose } from "@automovie/config";
import {
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryTransform as Transform,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type {
  IAutoMovieBone,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieSkeleton,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { goalSites } from "../human-goals/goalSites";
import { digitChains } from "../human-hand/digitChains";
import { rigSite, type IRig } from "../performance/retainedRigs";
import type { IHumanAction } from "./IHumanAction";
import { prepareHumanTracks } from "./prepareHumanTracks";

test("both open palms hold the measured point and retrace the entered pose without taking support", () => {
  for (const side of ["left", "right"] as const) {
    const length = side === "left" ? 0.375 : -0.375;
    const site = side === "left" ? "palmLeft" : "palmRight";
    const origin = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
    const point = { x: length, y: 0.03125, z: 0.375 };
    function bone(bone: IAutoMovieBone["bone"], parent: IAutoMovieBone["parent"], x: number): IAutoMovieBone {
      return { bone, parent, rest: { ...Transform.identity(), translation: { x, y: 0, z: 0 } }, constraint: null };
    }
    const skeleton: IAutoMovieSkeleton = { id: "performer", bones: [
      bone("hips", null, 0), bone(`${side}UpperArm`, "hips", 0),
      bone(`${side}LowerArm`, `${side}UpperArm`, length), bone(`${side}Hand`, `${side}LowerArm`, length),
      ...Object.values(digitChains(side)).flatMap(([a, b, c]) => [
        bone(a, `${side}Hand`, length / 8), bone(b, a, length / 8), bone(c, b, length / 8),
      ]),
    ] };
    const resolve = K.prepareResolvePose(skeleton, AutoMovieGeometryHumanoidJointAxes, AutoMovieHumanoidRestFrame);
    const rig: IRig = {
      skeleton, resolve: (pose) => K.indexResolvedBones(resolve(pose)),
      parents: new Map(skeleton.bones.map(({ bone, parent }) => [bone, parent])),
      sites: new Map([[site, { bone: `${side}Hand`, frame: { ...origin, position: { x: 0, y: point.y, z: 0 } } }]]),
    };
    const actor: Reader.ISubject = {
      id: "a", root: origin, motion: null, placement: null, frames: [], clinical: null,
      bones: rig.resolve!({ skeleton: skeleton.id, root: null, joints: [] }),
      polygon: null, velocity: null, angularVelocity: null, limbs: [], travel: [], layers: [], coverage: null,
      surfaces: [], bindings: [],
    };
    const row: Reader.IAction = {
      action: "mime", performer: "a", program: "mime", occurrence: { root: "mime", path: [], iterations: [] },
      role: null, overlay: null, entry: 0, interval: { start: 0, end: 3 },
      entryBase: "standing", exitBase: "standing", defaults: [], variations: [], requested: undefined,
      instants: ["start", "meet", "leave", "end"].map((name, filmSecond) => ({ name, filmSecond })),
      events: [], decisive: 1,
    };
    const part: Extract<IHumanAction.Part, { type: "reachOpenPalmReturn" }> = {
      type: "reachOpenPalmReturn", props: { side, time: "meet", holdEnd: "leave",
        target: { type: "world", transform: { ...origin, position: point } } },
    };
    const action: IHumanAction = { row, parts: [{ type: "entered", props: {} }, part] };
    assert.deepEqual(goalSites([action], actor.id), [site]);
    const track = prepareHumanTracks(actor, rig, [action]);
    assert.ok(track.success);
    assert.deepEqual(track.value.contacts, []);
    const palm = (time: number) => rigSite(rig, track.value.at(time, time === 3).bones!, site)!.position;
    // Roundoff of rigid composition and a two-link solve at metre scale.
    for (const t of [1, 1.5, 2]) assert.ok(vclose(palm(t), point, 1e-12));
    assert.ok(vclose(palm(0.5), palm(2.5), 1e-12));
    assert.ok(vclose(palm(3), palm(0), 1e-12));
    assert.equal(prepareHumanTracks(actor, { ...rig, sites: new Map() }, [action]).success, false);
    assert.equal(prepareHumanTracks(actor, rig, [{ row, parts: [action.parts[0]!,
      { ...part, props: { ...part.props, setback: 0.05 } }] }]).success, false);
  }
});
