import { AutoMovieCompiler } from "@automovie/compiler";
import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigPoseOperations as RigPose,
  AutoMovieGeometryRotationOperations,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieHumanInput,
  IAutoMovieQuaternion,
  IAutoMovieRigPose,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_TEST_PEOPLE } from "../../internal/test/people/HUMAN_TEST_PEOPLE";
import { readHumanTouchKeys } from "../../internal/test/skin-rig/readHumanTouchKeys";
import { HUMAN_CAPTURE_TOUCHES } from "./HUMAN_CAPTURE_TOUCHES";
import { nameHumanRigValues } from "./nameHumanRigValues";
import { prepareHumanCaptureTouch } from "./prepareHumanCaptureTouch";
import { prepareHumanTouchLinks } from "./prepareHumanTouchLinks";
import { readHumanTouchValues } from "./readHumanTouchValues";
import { sampleHumanTouch } from "./sampleHumanTouch";

/** Metres within which the touch is asked. */
const NEAR: number = 0.0005;

const person: IAutoMovieHumanInput = {
  type: "human", id: "person", parameters: HUMAN_TEST_PEOPLE.averageMan.params,
};
const compiler: AutoMovieCompiler = new AutoMovieCompiler();
const rig = compiler.model.product(person, { type: "rig" });
compiler.close();
assert.ok(rig.success);
const figure = rig.value;
const { sites, joints } = figure;
const poser: RigPose.IRigPoser = RigPose.prepareRigPoser({
  rig: rig.value, root: { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() },
});
const touch = prepareHumanCaptureTouch(HUMAN_TEST_PEOPLE.averageMan.params);

/** A site on the rig alone, which knows nothing of the staging. */
function siteOf(values: readonly IAutoMovieRigPose.IValue[], id: string): ReturnType<typeof siteOn> {
  return siteOn(RigPose.linkBones(poser.rig, poser.pose({ root: null, values }).frames), id);
}

function siteOn(bones: ReturnType<typeof RigPose.linkBones>, id: string): {
  readonly point: IAutoMovieVector3;
  readonly normal: IAutoMovieVector3;
  readonly rotation: IAutoMovieQuaternion;
} {
  const { on } = sites!.find((site) => site.id === id)!;
  assert.ok(on.type === "link");
  const { worldPosition, worldRotation } = bones
    .find(({ bone }) => bone === on.id)!;
  return {
    point: V.add(worldPosition, Q.rotateVector(worldRotation, on.frame.position)),
    normal: Q.rotateVector(worldRotation, Q.rotateVector(on.frame.rotation, { x: 0, y: 1, z: 0 })),
    rotation: Q.multiply(worldRotation, on.frame.rotation),
  };
}

test("a palm lies on the cheek and on the chest of its own body, face to face", (): void => {
  const links = prepareHumanTouchLinks(figure);
  const missed: string[] = [];
  for (const shown of [HUMAN_CAPTURE_TOUCHES["hand-on-cheek"], HUMAN_CAPTURE_TOUCHES["arm-across-chest"]]) {
    const [motion, sample] = sampleHumanTouch(figure, shown);
    const body = motion.bodies[0]!;
    const numbered = body.rig;
    const given = links(shown);
    const reads: number[] = [];
    const values = new Proxy(sample.values, {
      get(target, key) {
        if (typeof key === "string" && /^\d+$/u.test(key)) reads.push(Number(key));
        return Reflect.get(target, key, target);
      },
    });
    const selected = readHumanTouchValues(numbered, values, given);
    const followers = new Set(RigPose.listRigFollowers(numbered, new Set<number>()));
    assert.deepEqual(reads, numbered.links.flatMap(({ id, first, count }) =>
      given.has(id) ? Array.from({ length: count }, (_, i) => first + i).filter((i) => !followers.has(i)) : []));
    assert.deepEqual(selected.map(({ coordinate: { of, axis }, value }) => [of, axis ?? null, value]),
      reads.map((i) => [numbered.coordinates[i]!.of, numbered.coordinates[i]!.axis, sample.values[i]]));
    // Include channels and joints outside the two branches before filtering
    // either. A coupled joint can take its value from one of these drivers.
    const drivers = nameHumanRigValues(numbered, numbered.coordinates.flatMap((_, i) =>
      followers.has(i) ? [] : [[i, sample.values[i]!] as const]));
    const full = readHumanTouchValues(numbered, sample.values, new Set(numbered.links.map(({ id }) => id)));
    const prior = missed.length;
    for (const [stage, bones] of [
      ["played", RigPose.linkBones(numbered, sample.frames)],
      ["all drivers", RigPose.linkBones(poser.rig, poser.pose({ root: null, values: drivers }).frames)],
      ["human joints", RigPose.linkBones(poser.rig, poser.pose({ root: null, values: full }).frames)],
      ["selected", RigPose.linkBones(poser.rig, poser.pose({ root: null, values: selected }).frames)],
    ] as const) {
      const [on, by] = [siteOn(bones, shown.on), siteOn(bones, shown.by)];
      const gap: number = V.distance(on.point, by.point);
      const facing: number = V.dot(on.normal, by.normal);
      if (gap <= NEAR && facing < 0) continue;
      // The relation measures the palm after a half turn about its Z, in the other site's frame.
      const inverse = Q.inverse(on.rotation);
      const { x, y, z } = Q.rotateVector(inverse, V.subtract(by.point, on.point));
      const palm = Q.multiply(by.rotation, { x: 0, y: 0, z: 1, w: 0 });
      const turn = AutoMovieGeometryRotationOperations.rotationVectorLog(Q.multiply(inverse, palm));
      const degrees = [turn.x, turn.y, turn.z].map((radians) => AutoMovieGeometryMath.degrees(radians));
      missed.push(`${stage} ${shown.by} is ${gap} m from ${shown.on} (normal product ${facing}), ` +
        `local xyz (${x}, ${y}, ${z}) m, rotation vector (${degrees.join(", ")}) degrees`);
    }
    if (missed.length !== prior) {
      const keys = readHumanTouchKeys(body, motion.curves, 1, sample.values, followers, reads);
      missed.push(`${shown.by} on ${shown.on}, driver index, stored and played values ${JSON.stringify(keys)}`);
    }
  }
  assert.deepEqual(missed, []);
});

test("seated thighs meet at their inner sides and keep the bend of the seat", (): void => {
  const { on, by, from } = HUMAN_CAPTURE_TOUCHES["seated-thighs-together"];
  const values = touch(HUMAN_CAPTURE_TOUCHES["seated-thighs-together"]);
  const [left, right] = [siteOf(values, on), siteOf(values, by)];
  assert.ok(Math.abs(V.dot(V.subtract(right.point, left.point), left.normal)) <= NEAR);
  for (const { of, value } of from) if (of.endsWith("LowerLeg")) {
    const bend: number = values.find(({ coordinate }) => coordinate.of === of && coordinate.axis === "flexion")!.value;
    assert.ok(Math.abs(bend - value) <= 0.5, `${of} bends by ${bend}`);
  }
});

test("a place that no pose of the arm reaches still gives a pose", (): void => {
  const values = touch({ on: "rightForearm", by: "rightPalm", from: [], hold: {} });
  assert.deepEqual([...new Set(values.map(({ coordinate }) => coordinate.of))], ["rightHand"]);
  // A rotation of the wrist stays within one turn.
  assert.ok(values.every(({ value }) => Math.abs(value) <= 360));
  const forearm = siteOf(values, "rightForearm");
  const palm = siteOf(values, "rightPalm");
  assert.ok(V.distance(forearm.point, palm.point) > NEAR);
  assert.ok(Math.abs(V.dot(palm.normal, palm.normal) - 1) < 1e-9);
});

test("touches share the sites and parents of a person and keep only the two branches and explicit bends", (): void => {
  assert.ok(sites && joints);
  let siteReads: number = 0;
  let jointReads: number = 0;
  const links = prepareHumanTouchLinks({
    sites: sites.map((site) => ({ ...site, get id() { ++siteReads; return site.id; } })),
    joints: joints.map((joint) => ({ ...joint, get child() { ++jointReads; return joint.child; } })),
  });
  const palm = { on: "rightForearm", by: "rightPalm", from: [] } as const;
  assert.deepEqual([...links(palm)], ["rightHand"]);
  assert.deepEqual([...links({ ...palm, by: palm.on })], []);
  const thighs = HUMAN_CAPTURE_TOUCHES["seated-thighs-together"];
  assert.deepEqual([...links(thighs)].sort(), thighs.from.map(({ of }) => of).sort());
  assert.deepEqual([...links({ ...palm, by: palm.on, from: thighs.from })], thighs.from.map(({ of }) => of));
  assert.deepEqual([...links(palm)], ["rightHand"]);
  assert.equal(siteReads, sites.length);
  assert.equal(jointReads, joints.length);
});
