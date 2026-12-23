import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieClip, IAutoMovieIngestResult, IAutoMovieNode, IAutoMovieTrack } from "@automovie/interface";
import {
  Document,
  type Accessor,
  type Animation,
  type AnimationChannel,
  type AnimationSampler,
  type Camera,
  type Mesh,
  type Node,
  type Skin,
} from "@gltf-transform/core";

import { ingestGltfDocument } from "./ingestGltfDocument";

describe("ingestGltfDocument", (): void => {
  test("keeps graph relationships, kinds and attached resource references", (): void => {
    const document: Document = new Document();
    const mesh: Mesh = document.createMesh();
    const camera: Camera = document.createCamera().setType("perspective");
    const panel: Node = document.createNode("panel").setMesh(mesh).setTranslation([1, 2, 3]);
    const viewpoint: Node = document.createNode("viewpoint").setCamera(camera);
    const group: Node = document.createNode("group").addChild(panel).addChild(viewpoint);
    const joint: Node = document.createNode("joint").setMesh(mesh);
    const skin: Skin = document.createSkin().addJoint(joint);
    const actor: Node = document.createNode("actor").setMesh(mesh).setSkin(skin);
    document.createScene().addChild(group).addChild(joint).addChild(actor).addChild(document.createNode());

    const { nodes }: IAutoMovieIngestResult = ingestGltfDocument(document);
    function read(name: string | null): IAutoMovieNode {
      const node: IAutoMovieNode | undefined = nodes.find(
        (candidate: IAutoMovieNode): boolean => candidate.name === name,
      );
      assert.ok(node, String(name));
      return node;
    }
    const groupNode: IAutoMovieNode = read("group");
    const panelNode: IAutoMovieNode = read("panel");
    const cameraNode: IAutoMovieNode = read("viewpoint");
    assert.equal(nodes.length, 6);
    // A skin joint is a bone even when it carries a mesh.
    assert.deepEqual(
      [groupNode.kind, panelNode.kind, cameraNode.kind, read("joint").kind],
      ["group", "mesh", "camera", "bone"],
    );
    assert.deepEqual([groupNode.parent, panelNode.parent, cameraNode.parent], [null, groupNode.id, groupNode.id]);
    assert.deepEqual(panelNode.transform.translation, { x: 1, y: 2, z: 3 });
    assert.ok(panelNode.mesh !== null && cameraNode.camera !== null);
    assert.ok(read("actor").skin !== null);
    assert.deepEqual([panelNode.camera, panelNode.skin, read(null).name], [null, null, null]);
  });

  test("converts authored channels on one clock and keeps an empty clip", (): void => {
    const document: Document = new Document();
    const node: Node = document.createNode("target");
    document.createScene().addChild(node);
    const clock: Accessor = document.createAccessor().setType("SCALAR").setArray(new Float32Array([0, 1]));
    const animation: Animation = document.createAnimation("move");
    const cubicValues: number[] = [0, 0, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0, 2, 2, 2, 0, 0, 0];
    const specifications: readonly (readonly [Parameters<AnimationChannel["setTargetPath"]>[0], Parameters<Accessor["setType"]>[0], Parameters<AnimationSampler["setInterpolation"]>[0], readonly number[]])[] = [
      ["translation", "VEC3", "LINEAR", [0, 0, 0, 10, 0, 0]],
      ["rotation", "VEC4", "STEP", [0, 0, 0, 1, 0, 1, 0, 0]],
      ["scale", "VEC3", "CUBICSPLINE", cubicValues],
      ["weights", "SCALAR", "LINEAR", [0, 0.5, 1, 0.25]],
    ] as const;
    for (const [path, type, interpolation, data] of specifications) {
      const values: Accessor = document.createAccessor().setType(type).setArray(new Float32Array(data));
      const sampler: AnimationSampler = document
        .createAnimationSampler()
        .setInput(clock)
        .setOutput(values)
        .setInterpolation(interpolation);
      const channel: AnimationChannel = document
        .createAnimationChannel()
        .setTargetNode(node)
        .setTargetPath(path)
        .setSampler(sampler);
      animation.addSampler(sampler).addChannel(channel);
    }
    document.createAnimation();

    const { nodes, clips }: IAutoMovieIngestResult = ingestGltfDocument(document);
    const [move, empty]: IAutoMovieClip[] = clips;
    const [target]: IAutoMovieNode[] = nodes;
    assert.equal(clips.length, 2);
    assert.ok(move && empty && target);
    assert.equal(move.name, "move");
    assert.equal(move.duration, 1);
    assert.deepEqual([empty.name, empty.duration, empty.tracks], [null, 0, []]);
    assert.deepEqual(
      move.tracks.map((track: IAutoMovieTrack): [string, string, IAutoMovieTrack["values"]] => {
        assert.ok(track.channel.kind === "node");
        assert.equal(track.channel.node, target.id);
        assert.deepEqual(track.times, [0, 1]);
        return [track.channel.path, track.interpolation, track.values];
      }),
      [
        ["translation", "linear", [0, 0, 0, 10, 0, 0]],
        ["rotation", "step", [0, 0, 0, 1, 0, 1, 0, 0]],
        ["scale", "cubicspline", cubicValues],
        ["weights", "linear", [0, 0.5, 1, 0.25]],
      ],
    );
  });

  test("keeps a variable-width morph track on its authored clock with linear interpolation", (): void => {
    const document: Document = new Document();
    document.createNode("first");
    const actor: Node = document.createNode("actor");
    const sampler: AnimationSampler = document
      .createAnimationSampler()
      .setInput(document.createAccessor().setType("SCALAR").setArray(new Float32Array([0.5, 2])))
      .setOutput(document.createAccessor().setType("SCALAR").setArray(new Float32Array([0, 1, 0.75, 0.25])));
    document
      .createAnimation("expression")
      .addSampler(sampler)
      .addChannel(document.createAnimationChannel().setTargetNode(actor).setTargetPath("weights").setSampler(sampler));
    assert.deepEqual(ingestGltfDocument(document).clips, [
      {
        id: "clip_0",
        name: "expression",
        duration: 2,
        loop: "none",
        tracks: [
          {
            channel: { kind: "node", node: "node_1", path: "weights" },
            interpolation: "linear",
            times: [0.5, 2],
            values: [0, 1, 0.75, 0.25],
          },
        ],
      },
    ]);
  });

  test("decodes normalized integer rotations into unit quaternion samples", (): void => {
    const { document, sampler, channel }: IAnimatedDocument = animatedDocument();
    channel.setTargetPath("rotation");
    sampler.setOutput(
      document
        .createAccessor()
        .setType("VEC4")
        .setArray(new Int16Array([0, 0, 0, 32767, 0, 32767, 0, 0]))
        .setNormalized(true),
    );
    assert.deepEqual(ingestGltfDocument(document).clips[0]?.tracks[0]?.values, [0, 0, 0, 1, 0, 1, 0, 0]);
  });

  describe("refuses a malformed channel with its reason", (): void => {
    const node: string = 'animation channel for node "node_0"';
    const cases: readonly [name: string, mutate: (fixture: IAnimatedDocument) => void, message: string][] = [
      ["without a target", ({ channel }: IAnimatedDocument): AnimationChannel => channel.setTargetNode(null), "animation channel must target a node"],
      [
        "with an unknown path",
        ({ channel }: IAnimatedDocument): AnimationChannel => channel.setTargetPath("pointer" as "translation"),
        `${node} target path must be translation, rotation, scale, or weights, but was "pointer"`,
      ],
      ["without a sampler", ({ channel }: IAnimatedDocument): AnimationChannel => channel.setSampler(null), `${node} must have a sampler`],
      ["without a time accessor", ({ sampler }: IAnimatedDocument): AnimationSampler => sampler.setInput(null), `${node} must have input times`],
      ["without a value accessor", ({ sampler }: IAnimatedDocument): AnimationSampler => sampler.setOutput(null), `${node} must have output values`],
      ["without time data", ({ time }: IAnimatedDocument): Accessor => time.setArray(null), `${node} input times must have data`],
      ["without value data", ({ values }: IAnimatedDocument): Accessor => values.setArray(null), `${node} output values must have data`],
      ["without time samples", ({ time }: IAnimatedDocument): Accessor => time.setArray(new Float32Array(0)), `${node} input times must not be empty`],
      [
        "without value samples",
        ({ values }: IAnimatedDocument): Accessor => values.setArray(new Float32Array(0)),
        `${node} output values must not be empty`,
      ],
      [
        "with an unknown interpolation",
        ({ sampler }: IAnimatedDocument): AnimationSampler => sampler.setInterpolation("BEZIER" as "LINEAR"),
        `${node} interpolation must be LINEAR, STEP, or CUBICSPLINE, but was "BEZIER"`,
      ],
      [
        "with a short translation track",
        ({ values }: IAnimatedDocument): Accessor => values.setArray(new Float32Array(5)),
        `${node} translation output values length must be 6, but was 5`,
      ],
      [
        "without cubic scale tangents",
        ({ channel, sampler }: IAnimatedDocument): void => {
          channel.setTargetPath("scale");
          sampler.setInterpolation("CUBICSPLINE");
        },
        `${node} scale output values length must be 18, but was 6`,
      ],
      [
        "with uneven weights across keys",
        ({ channel, values }: IAnimatedDocument): void => {
          channel.setTargetPath("weights");
          values.setType("SCALAR").setArray(new Float32Array([0, 0.5, 1]));
        },
        `${node} weights output values length must be a multiple of 2, but was 3`,
      ],
      [
        "with descending times",
        ({ time }: IAnimatedDocument): Accessor => time.setArray(new Float32Array([1, 0])),
        `${node} input times must be non-negative and strictly increasing, but key 1 is 0`,
      ],
    ];
    for (const [name, mutate, message] of cases)
      test(name, (): void => {
        const fixture: IAnimatedDocument = animatedDocument();
        mutate(fixture);
        assert.throws((): ReturnType<typeof ingestGltfDocument> => ingestGltfDocument(fixture.document), { message });
      });
  });
});

interface IAnimatedDocument {
  document: Document;
  time: Accessor;
  values: Accessor;
  sampler: AnimationSampler;
  channel: AnimationChannel;
}

/** One linear translation channel on node 0, two keys of zeros. */
function animatedDocument(): IAnimatedDocument {
  const document: Document = new Document();
  const node: Node = document.createNode("target");
  document.createScene().addChild(node);
  const time: Accessor = document.createAccessor().setType("SCALAR").setArray(new Float32Array([0, 1]));
  const values: Accessor = document.createAccessor().setType("VEC3").setArray(new Float32Array(6));
  const sampler: AnimationSampler = document.createAnimationSampler().setInput(time).setOutput(values);
  const channel: AnimationChannel = document
    .createAnimationChannel()
    .setTargetNode(node)
    .setTargetPath("translation")
    .setSampler(sampler);
  document.createAnimation().addSampler(sampler).addChannel(channel);
  return { document, time, values, sampler, channel };
}
