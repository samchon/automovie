import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryBoneIndex } from "@automovie/geometry";
import type { IAutoMovieHumanBindBone, IAutoMoviePhysicalShape } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { BakedTake } from "../baked/BakedTake";
import { SceneTrack } from "../scenes/SceneTrack";
import type { ITake } from "../takes/structures/ITake";
import { checkPossession, prepareGripProbes } from "./checkBallYard";
import { checkShin } from "./checkKickboxingRound";
import { checkSceneTakes } from "./checkSceneTakes";
import { prepareContactTrack } from "./prepareContactTrack";
import { sceneChecks } from "./sceneChecks";

/** The session every take and reading of this file shares. */
const compiler: AutoMovieCompiler = new AutoMovieCompiler();
afterAll((): void => compiler.close());

const rig = [
  { bone: "rightLowerLeg", parent: null },
  { bone: "rightFoot", parent: "rightLowerLeg" },
  { bone: "rightToes", parent: "rightFoot" },
  { bone: "rightHand", parent: "rightLowerLeg" },
] as const;

function decoded(): ITake {
  const rotation = { x: 0, y: 0, z: 0, w: 1 };
  const joints = [
    { bone: "rightLowerLeg", position: { x: 0, y: 0.5, z: 0 }, rotation },
    { bone: "rightFoot", position: { x: 0, y: 0.1, z: 0 }, rotation },
    { bone: "rightHalluxProximal", position: { x: 0.2, y: 0.03, z: -0.04 }, rotation },
    {
      bone: "rightHand", position: { x: 0.5, y: 1, z: -0.11 },
      rotation: { x: -Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
    },
  ];
  const props = [{ bone: "frame", position: { x: 0, y: 1, z: 0.5 }, rotation }];
  const frame = [joints, props];
  const orders = frame.map((group) => group.map(({ bone }) => bone));
  const encoded = SceneTrack.encode([frame, frame], orders);
  assert(encoded.success);
  const bones = joints.map(({ bone, position }, i): IAutoMovieHumanBindBone => ({
    bone, parent: rig[i]!.parent, position: [position.x, position.y, position.z], tip: null, radius: 0.01,
  }));
  return BakedTake.decode(BakedTake.encode({
    duration: 1,
    track: { ...encoded.value, orders, fps: 1 },
    reflection: [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1],
    figures: [{ subject: "actor", body: "m1", reflected: true, bones }],
    props: ["ball"],
    timeline: { duration: 1, tracks: [] },
  }));
}

test("a decoded human reflects into motion space while a prop keeps its world frame", () => {
  const take = decoded();
  const track = prepareContactTrack(take);
  const bones = track.bones("actor", rig, new Set(["rightToes", "rightHand"]));
  const prop = track.prop("ball");
  for (const time of [1, 0, 0.5, 1]) {
    const pose = bones(time);
    const toe = pose[AutoMovieGeometryBoneIndex.rightToes]!.worldPosition;
    const palm = pose[AutoMovieGeometryBoneIndex.rightHand]!;
    assert(Math.abs(toe.x + 0.04) < 1e-9 && Math.abs(toe.z - 0.2) < 1e-9);
    assert(Math.abs(palm.worldPosition.x + 0.11) < 1e-9);
    assert(Math.abs(palm.worldRotation.z - Math.SQRT1_2) < 1e-6);
    assert(Math.abs(prop().position.z - 0.5) < 1e-9);
  }
});

test("a decoded wrist can lose a grip between the authored hold boundaries", () => {
  const shapes: IAutoMoviePhysicalShape[] = [{
    kind: "sphere", id: "pad", material: "skin", radius: 0.01,
    transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  }];
  const probes = prepareGripProbes([{ shapes }]);
  const take = decoded();
  function check(): void {
    const track = prepareContactTrack(take);
    const hand = track.bones("actor", rig, new Set(["rightHand"]));
    const ball = track.prop("ball");
    checkPossession({
      kind: "hold", subject: "actor", hands: ["right"], start: 0, end: 1, caught: false,
    }, 1, [], 0.1, probes, (time) => {
      const bone = hand(time)[AutoMovieGeometryBoneIndex.rightHand]!;
      const wrist = { position: bone.worldPosition, rotation: bone.worldRotation };
      return {
        ball: ball(),
        hands: { right: { wrist, segments: [{ bone: "rightHand", pose: wrist, shapes }] } },
      };
    }, "decoded");
  }
  check();
  const offset = take.track.values.length / 2 +
    take.track.orders[0]!.indexOf("rightHand") * SceneTrack.STRIDE + 2;
  take.track.values[offset] = -150;
  assert.throws(check, /decoded actor right hand.*misses ball/);
});

test("every published yard and round take requires both the track and its human performance", () => {
  const take = decoded();
  for (const job of checkSceneTakes.list(["ball-yard", "kickboxing-round"])) {
    const result = checkSceneTakes.prepareAdmission(checkSceneTakes.compose(job), take, undefined)(job);
    assert(result.success);
    assert.match(sceneChecks.judge(compiler, job, result) ?? "", /requires a human performance/);
  }
});

test("a shifted decoded knee or ankle moves the lower shin off its cue", () => {
  for (const bone of ["rightLowerLeg", "rightFoot"]) {
    const take = decoded();
    const width = take.track.values.length / 2;
    const offset = width + take.track.orders[0]!.indexOf(bone) * SceneTrack.STRIDE;
    take.track.values[offset] = 40;
    const bones = prepareContactTrack(take).bones("actor", rig, new Set(["rightLowerLeg", "rightFoot"]));
    const site = { x: 0, y: 0.22, z: 0 };
    checkShin("fixture", "right", bones(0), site);
    assert.throws(() => checkShin("fixture", "right", bones(0.5), site), /shin misses/);
    assert.throws(() => checkShin("fixture", "right", bones(1), site), /shin misses/);
  }
});
