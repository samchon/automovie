import type { IAutoMovieSkeleton } from "@automovie/interface";
import { Document, type Node } from "@gltf-transform/core";

import { assert, test } from "../../../../../test/src/support/unit";
import { readGltfHumanoidSkeleton } from "./readGltfHumanoidSkeleton";

test("requires a skin joint mapped to hips", (): void => {
  const document: Document = new Document();
  const hips: Node = document.createNode("Hips");
  const spine: Node = document.createNode("Spine");
  document.createScene().addChild(hips).addChild(spine);
  assert.equal(readGltfHumanoidSkeleton(document, "rig"), null);
  document.createSkin().addJoint(spine);
  assert.equal(readGltfHumanoidSkeleton(document, "rig"), null);
});

test("keeps the first slot claimant and folds only helpers below the mapped root", (): void => {
  const document: Document = new Document();
  const armature: Node = document.createNode("Armature").setTranslation([9, 0, 0]);
  const hips: Node = document.createNode("pelvis").setTranslation([0, 4, 0]);
  const helper: Node = document
    .createNode("helper")
    .setTranslation([1, 0, 0])
    .setRotation([0, 0, 1, 0]);
  const spine: Node = document.createNode("spine_01").setTranslation([2, 0, 0]);
  const later: Node = document.createNode("Spine").setTranslation([99, 0, 0]);
  armature.addChild(hips);
  hips.addChild(helper).addChild(later);
  helper.addChild(spine);
  document.createScene().addChild(armature);
  document.createSkin().addJoint(hips).addJoint(spine);
  document.createSkin().addJoint(later);

  const skeleton: IAutoMovieSkeleton | null =
    readGltfHumanoidSkeleton(document, "rig");
  assert.ok(skeleton);
  assert.equal(skeleton.id, "rig");
  assert.deepEqual(
    skeleton.bones.map(({ bone, parent, rest }) => [bone, parent, rest.translation]),
    [
      ["hips", null, { x: 0, y: 4, z: 0 }],
      ["spine", "hips", { x: -1, y: 0, z: 0 }],
    ],
  );
  assert.deepEqual(skeleton.bones[1]!.rest.rotation, { x: 0, y: 0, z: 1, w: 0 });
});

test("unions complementary skins regardless of a nonconflicting accessory's position", (): void => {
  function inputs(accessoryFirst: boolean): Document {
    const document: Document = new Document();
    const hips: Node = document.createNode("Hips");
    const spine: Node = document.createNode("Spine").setTranslation([0, 0.25, 0]);
    const button: Node = document.createNode("Button");
    hips.addChild(spine).addChild(button);
    document.createScene().addChild(hips);
    if (accessoryFirst) document.createSkin("accessory").addJoint(button);
    document.createSkin("lower").addJoint(hips);
    document.createSkin("upper").addJoint(spine);
    if (!accessoryFirst) document.createSkin("accessory").addJoint(button);
    return document;
  }

  for (const accessoryFirst of [true, false]) {
    const skeleton: IAutoMovieSkeleton | null =
      readGltfHumanoidSkeleton(inputs(accessoryFirst), "rig");
    assert.ok(skeleton);
    assert.deepEqual(
      skeleton.bones.map(({ bone, parent, rest }) => [bone, parent, rest.translation.y]),
      [["hips", null, 0], ["spine", "hips", 0.25]],
    );
  }
});

test("the order of conflicting skins selects the corresponding rest pose", (): void => {
  for (const first of [0.25, -0.5]) {
    const document: Document = new Document();
    const hips: Node = document.createNode("Hips");
    const earlier: Node = document.createNode("Spine").setTranslation([0, first, 0]);
    const later: Node = document
      .createNode("Spine")
      .setTranslation([0, first === 0.25 ? -0.5 : 0.25, 0]);
    hips.addChild(earlier).addChild(later);
    document.createScene().addChild(hips);
    document.createSkin().addJoint(hips).addJoint(earlier);
    document.createSkin().addJoint(later);

    const skeleton: IAutoMovieSkeleton | null =
      readGltfHumanoidSkeleton(document, "rig");
    assert.ok(skeleton);
    assert.deepEqual(
      skeleton.bones.map(({ bone, parent, rest }) => [
        bone,
        parent,
        rest.translation.y,
      ]),
      [["hips", null, 0], ["spine", "hips", first]],
    );
  }
});

test("refuses revisiting an unmapped ancestor and maps its acyclic twin", (): void => {
  function helpers(cycle: boolean): Document {
    const document: Document = new Document();
    const hips: Node = document.createNode("mixamorig:Hips");
    const a: Node = document.createNode("HelperA");
    const b: Node = document.createNode("HelperB");
    a.addChild(hips);
    b.addChild(a);
    if (cycle) a.addChild(b);
    else document.createScene().addChild(b);
    document.createSkin().addJoint(hips);
    return document;
  }

  assert.throws(
    () => readGltfHumanoidSkeleton(helpers(true), "rig"),
    /ancestor cycle/u,
  );
  const tree: IAutoMovieSkeleton | null =
    readGltfHumanoidSkeleton(helpers(false), "rig");
  assert.deepEqual(
    tree?.bones.map(({ bone, parent }) => [bone, parent]),
    [["hips", null]],
  );
});
