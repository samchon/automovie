import { AutoMovieGeometryMatrix4 as Matrix4 } from "@automovie/geometry";
import assert from "node:assert/strict";
import { Document, type Node, type Skin } from "@gltf-transform/core";
import { describe, test } from "vitest";

import { AutoMovieIngestDocument } from "../../document/AutoMovieIngestDocument";
import type { IAutoMovieDocumentSkeleton } from "../../document/IAutoMovieDocumentSkeleton";

describe("readGltfSkeletons", (): void => {
  test("returns all sixty joints of a horse, equal names included", (): void => {
    const document: Document = new Document();
    const skin: Skin = document.createSkin("horse");
    let above: Node | null = null;
    for (let place: number = 0; place < 60; ++place) {
      const joint: Node = document.createNode(place < 58 ? `horse_${place}` : "cannon").setTranslation([0, place / 64, 0]);
      above?.addChild(joint);
      skin.addJoint(joint);
      above = joint;
    }
    const [skeleton]: IAutoMovieDocumentSkeleton[] = AutoMovieIngestDocument.skeletons(document);
    assert.equal(skeleton!.name, "horse");
    assert.deepEqual(skeleton!.joints.map(({ node }): number => node), Array.from({ length: 60 }, (_, i): number => i));
    assert.deepEqual(skeleton!.joints.slice(-3).map(({ name, parent }): unknown[] => [name, parent]), [
      ["horse_57", 56], ["cannon", 57], ["cannon", 58],
    ]);
    assert.deepEqual(skeleton!.joints[59]!.rest.translation, { x: 0, y: 59 / 64, z: 0 });
    assert.deepEqual(skeleton!.joints[59]!.inverseBind, Matrix4.identity());
  });

  test("composes the nodes between two joints and above each of two roots", (): void => {
    const document: Document = new Document();
    const armature: Node = document.createNode().setTranslation([9, 0, 0]).setScale([2, 2, 2]);
    const wagon: Node = document.createNode("wagon").setTranslation([1, 0, 0]);
    const hinge: Node = document.createNode("hinge").setTranslation([0, 0.125, 0]).setRotation([0, 0, 1, 0]);
    const door: Node = document.createNode("door").setTranslation([0.5, 0, 0]);
    const trailer: Node = document.createNode("trailer").setTranslation([0, 0, 3]);
    armature.addChild(wagon);
    wagon.addChild(hinge);
    hinge.addChild(door);
    document.createSkin().addJoint(door).addJoint(wagon).addJoint(trailer);
    const { joints }: IAutoMovieDocumentSkeleton = AutoMovieIngestDocument.skeletons(document)[0]!;
    assert.deepEqual(joints.map(({ parent }): number | null => parent), [1, null, null]);
    for (const [slot, node] of [door, wagon, trailer].entries()) {
      let world: number[] = Matrix4.identity();
      for (let at: number | null = slot; at !== null; at = joints[at]!.parent) {
        const { translation, rotation, scale }: IAutoMovieDocumentSkeleton.IJoint["rest"] = joints[at]!.rest;
        world = Matrix4.multiply(Matrix4.compose(translation, rotation, scale), world);
      }
      for (const [place, value] of node.getWorldMatrix().entries())
        assert.ok(Math.abs(world[place]! - value) < 1e-12, `${slot} ${place}`);
    }
  });

  test("keeps a sheared rest as a matrix and reads the stored binds", (): void => {
    const document: Document = new Document();
    const root: Node = document.createNode("root");
    const between: Node = document.createNode().setScale([1, 3, 1]);
    const tip: Node = document.createNode("tip").setRotation([0, 0, Math.sin(Math.PI / 6), Math.cos(Math.PI / 6)]);
    root.addChild(between);
    between.addChild(tip);
    const binds: number[] = [...Matrix4.identity(), ...Matrix4.identity()];
    binds[28] = -5;
    document
      .createSkin()
      .addJoint(root)
      .addJoint(tip)
      .setInverseBindMatrices(document.createAccessor().setType("MAT4").setArray(new Float32Array(binds)));
    const { joints }: IAutoMovieDocumentSkeleton = AutoMovieIngestDocument.skeletons(document)[0]!;
    assert.equal(joints[0]!.matrix, null);
    assert.ok(joints[1]!.matrix !== null);
    // The X axis of the joint, 60 degrees up, is stretched along the Y axis of its parent.
    assert.ok(Math.abs(joints[1]!.matrix[1]! - 3 * Math.sin(Math.PI / 3)) < 1e-9);
    assert.deepEqual(joints[1]!.inverseBind.slice(12), [-5, 0, 0, 1]);
  });

  test("opens a loop of nodes and tells a wrong number of bind matrices", (): void => {
    const document: Document = new Document();
    const first: Node = document.createNode("first");
    const second: Node = document.createNode("second");
    const skin: Skin = document
      .createSkin()
      .addJoint(first)
      .addJoint(second)
      .setInverseBindMatrices(document.createAccessor().setType("MAT4").setArray(new Float32Array(Matrix4.identity())));
    function told(): string[] {
      return (AutoMovieIngestDocument.skeletons(document)[0]!.findings ?? []).map(({ path }): string => path);
    }
    assert.deepEqual(AutoMovieIngestDocument.skeletons(document)[0]!.joints[1]!.inverseBind, Matrix4.identity());
    assert.deepEqual(told(), ["skins[0].inverseBindMatrices"]);
    const three: number[] = [1, 2, 3].flatMap((): number[] => Matrix4.identity());
    skin.setInverseBindMatrices(document.createAccessor().setType("MAT4").setArray(new Float32Array(three)));
    assert.deepEqual(told(), ["skins[0].inverseBindMatrices"]);
    skin.setInverseBindMatrices(null);
    assert.deepEqual(told(), []);
    first.addChild(second);
    second.addChild(first);
    assert.deepEqual(AutoMovieIngestDocument.skeletons(document)[0]!.joints.map(({ parent }): number | null => parent), [null, 0]);
    assert.deepEqual(told(), ["nodes[0]"]);
  });

  test("replaces non-finite inverse bind matrices and rest transforms with identity through AutoMovieIngestDocument.skeletons", (): void => {
    const document: Document = new Document();
    const root: Node = document
      .createNode("root")
      .setTranslation([Number.NaN, 0, 0]);
    const tip: Node = document.createNode("tip").setTranslation([0, 1, 0]);
    root.addChild(tip);
    const badBind: number[] = [...Matrix4.identity(), ...Matrix4.identity()];
    badBind[12] = Number.POSITIVE_INFINITY;
    document
      .createSkin("crane")
      .addJoint(root)
      .addJoint(tip)
      .setInverseBindMatrices(
        document.createAccessor().setType("MAT4").setArray(new Float32Array(badBind)),
      );

    const [skeleton]: IAutoMovieDocumentSkeleton[] =
      AutoMovieIngestDocument.skeletons(document);
    assert.ok(skeleton);
    assert.deepEqual(skeleton.joints[0]!.inverseBind, Matrix4.identity());
    assert.deepEqual(skeleton.joints[0]!.rest.translation, { x: 0, y: 0, z: 0 });
    assert.deepEqual(skeleton.joints[1]!.rest.translation, { x: 0, y: 1, z: 0 });
    assert.deepEqual(
      (skeleton.findings ?? []).map(({ path }): string => path),
      ["skins[0].inverseBindMatrices[0]", "nodes[0].translation"],
    );
  });
});
