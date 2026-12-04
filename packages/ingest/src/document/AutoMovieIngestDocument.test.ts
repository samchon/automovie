import type {
  IAutoMovieClip,
  IAutoMovieIngestResult,
  IAutoMovieNode,
  IAutoMovieTrack,
} from "@automovie/interface";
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

import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieIngestDocument } from "../index";

describe("AutoMovieIngestDocument.ingestDocument", (): void => {
  test("keeps graph relationships, kinds and attached resource references", (): void => {
    const document: Document = new Document();
    const mesh: Mesh = document.createMesh();
    const camera: Camera = document.createCamera().setType("perspective");
    const panel: Node = document
      .createNode("panel")
      .setMesh(mesh)
      .setTranslation([1, 2, 3]);
    const viewpoint: Node = document.createNode("viewpoint").setCamera(camera);
    const group: Node = document
      .createNode("group")
      .addChild(panel)
      .addChild(viewpoint);
    const joint: Node = document.createNode("joint").setMesh(mesh);
    const skin: Skin = document.createSkin().addJoint(joint);
    const actor: Node = document.createNode("actor").setMesh(mesh).setSkin(skin);
    document
      .createScene()
      .addChild(group)
      .addChild(joint)
      .addChild(actor)
      .addChild(document.createNode());

    const { nodes }: IAutoMovieIngestResult =
      AutoMovieIngestDocument.ingestDocument(document);
    const read = (name: string | null): IAutoMovieNode => {
      const node: IAutoMovieNode | undefined = nodes.find(
        (candidate: IAutoMovieNode): boolean => candidate.name === name,
      );
      assert.ok(node, String(name));
      return node;
    };
    const groupNode: IAutoMovieNode = read("group");
    const panelNode: IAutoMovieNode = read("panel");
    const cameraNode: IAutoMovieNode = read("viewpoint");
    assert.equal(nodes.length, 6);
    assert.deepEqual(
      [groupNode.kind, panelNode.kind, cameraNode.kind, read("joint").kind],
      ["group", "mesh", "camera", "bone"],
    );
    assert.deepEqual(
      [groupNode.parent, panelNode.parent, cameraNode.parent],
      [null, groupNode.id, groupNode.id],
    );
    assert.deepEqual(panelNode.transform.translation, { x: 1, y: 2, z: 3 });
    assert.ok(panelNode.mesh !== null && cameraNode.camera !== null);
    assert.ok(read("actor").skin !== null);
    assert.deepEqual(
      [panelNode.camera, panelNode.skin, read(null).name],
      [null, null, null],
    );
  });

  test("converts authored channels on one clock and retains an empty clip", (): void => {
    const document: Document = new Document();
    const node: Node = document.createNode("target");
    document.createScene().addChild(node);
    const clock: Accessor = document
      .createAccessor()
      .setType("SCALAR")
      .setArray(new Float32Array([0, 1]));
    const animation: Animation = document.createAnimation("move");
    const cubicValues: number[] = [
      0, 0, 0, 1, 1, 1, 0, 0, 0,
      0, 0, 0, 2, 2, 2, 0, 0, 0,
    ];
    const specifications = [
      ["translation", "VEC3", "LINEAR", [0, 0, 0, 10, 0, 0]],
      ["rotation", "VEC4", "STEP", [0, 0, 0, 1, 0, 1, 0, 0]],
      ["scale", "VEC3", "CUBICSPLINE", cubicValues],
      ["weights", "SCALAR", "LINEAR", [0, 0.5, 1, 0.25]],
    ] as const;
    for (const [path, type, interpolation, data] of specifications) {
      const values: Accessor = document
        .createAccessor()
        .setType(type)
        .setArray(new Float32Array(data));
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

    const { nodes, clips }: IAutoMovieIngestResult =
      AutoMovieIngestDocument.ingestDocument(document);
    const [move, empty]: IAutoMovieClip[] = clips;
    const [target]: IAutoMovieNode[] = nodes;
    assert.equal(clips.length, 2);
    assert.ok(move && empty && target);
    assert.equal(move.name, "move");
    assert.equal(move.duration, 1);
    assert.deepEqual([empty.name, empty.duration, empty.tracks], [null, 0, []]);
    assert.deepEqual(
      move.tracks.map((track: IAutoMovieTrack) => {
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
    const { clips }: IAutoMovieIngestResult =
      AutoMovieIngestDocument.ingestDocument(document);
    assert.deepEqual(
      clips[0]?.tracks[0]?.values,
      [0, 0, 0, 1, 0, 1, 0, 0],
    );
  });

  describe("malformed channels", (): void => {
    const cases: readonly [
      name: string,
      mutate: (fixture: IAnimatedDocument) => void,
      reason: RegExp,
    ][] = [
      [
        "has no target",
        ({ channel }) => channel.setTargetNode(null),
        /must target a node/,
      ],
      [
        "has no sampler",
        ({ channel }) => channel.setSampler(null),
        /must have a sampler/,
      ],
      [
        "has no time accessor",
        ({ sampler }) => sampler.setInput(null),
        /must have input times/,
      ],
      [
        "has no value accessor",
        ({ sampler }) => sampler.setOutput(null),
        /must have output values/,
      ],
      [
        "has no time data",
        ({ time }) => time.setArray(null),
        /input times must have data/,
      ],
      [
        "has no value data",
        ({ values }) => values.setArray(null),
        /output values must have data/,
      ],
      [
        "has no time samples",
        ({ time }) => time.setArray(new Float32Array(0)),
        /input times must not be empty/,
      ],
      [
        "has no value samples",
        ({ values }) => values.setArray(new Float32Array(0)),
        /output values must not be empty/,
      ],
      [
        "has a short translation track",
        ({ values }) => values.setArray(new Float32Array(5)),
        /translation output values length.*6.*5/,
      ],
      [
        "omits cubic scale tangents",
        ({ channel, sampler }) => {
          channel.setTargetPath("scale");
          sampler.setInterpolation("CUBICSPLINE");
        },
        /scale output values length.*18.*6/,
      ],
      [
        "has uneven weights across keys",
        ({ channel, values }) => {
          channel.setTargetPath("weights");
          values.setType("SCALAR").setArray(new Float32Array([0, 0.5, 1]));
        },
        /weights output values length.*multiple of 2.*3/,
      ],
      [
        "has descending times",
        ({ time }) => time.setArray(new Float32Array([1, 0])),
        /strictly increasing.*key 1 is 0/,
      ],
    ];
    for (const [name, mutate, reason] of cases)
      test(name, (): void => {
        const fixture: IAnimatedDocument = animatedDocument();
        mutate(fixture);
        assert.throws(
          () => AutoMovieIngestDocument.ingestDocument(fixture.document),
          reason,
        );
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

function animatedDocument(): IAnimatedDocument {
  const document: Document = new Document();
  const node: Node = document.createNode("target");
  document.createScene().addChild(node);
  const time: Accessor = document
    .createAccessor()
    .setType("SCALAR")
    .setArray(new Float32Array([0, 1]));
  const values: Accessor = document
    .createAccessor()
    .setType("VEC3")
    .setArray(new Float32Array(6));
  const sampler: AnimationSampler = document
    .createAnimationSampler()
    .setInput(time)
    .setOutput(values);
  const channel: AnimationChannel = document
    .createAnimationChannel()
    .setTargetNode(node)
    .setTargetPath("translation")
    .setSampler(sampler);
  document.createAnimation().addSampler(sampler).addChannel(channel);
  return { document, time, values, sampler, channel };
}
