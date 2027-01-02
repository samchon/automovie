import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";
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

import { AutoMovieIngestDocument } from "../../document/AutoMovieIngestDocument";

describe("ingestGltfDocument", (): void => {
  test("keeps graph relationships and attached resource references", (): void => {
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

    const { nodes }: IAutoMovieIngestResult = AutoMovieIngestDocument.ingestDocument(document);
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
    assert.deepEqual([groupNode.mesh, groupNode.camera], [null, null]);
    assert.equal(read("joint").mesh, panelNode.mesh);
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

    const { nodes, clips }: IAutoMovieIngestResult = AutoMovieIngestDocument.ingestDocument(document);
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
    assert.deepEqual(AutoMovieIngestDocument.ingestDocument(document).clips, [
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
    assert.deepEqual(AutoMovieIngestDocument.ingestDocument(document).clips[0]?.tracks[0]?.values, [0, 0, 0, 1, 0, 1, 0, 0]);
  });

  test("opens a loop of nodes at one of them", (): void => {
    const document: Document = new Document();
    const first: Node = document.createNode("first");
    const second: Node = document.createNode("second");
    first.addChild(second);
    second.addChild(first);
    const { nodes, findings }: AutoMovieIngestDocument.IResult = AutoMovieIngestDocument.ingestDocument(document);
    assert.deepEqual(nodes.map(({ parent }: IAutoMovieNode): string | null => parent), [null, "node_0"]);
    assert.deepEqual(findings!.map(({ path }): string => path), ["nodes[0]"]);
  });

  test("reports multi-cycle node indices via indexed lookup with linear node-list reads at N=8 and 2N=16 cycles", (): void => {
    for (const cycleCount of [8, 16]) {
      const document: Document = new Document();
      for (let c: number = 0; c < cycleCount; ++c) {
        const a: Node = document.createNode(`a_${c}`);
        const b: Node = document.createNode(`b_${c}`);
        a.addChild(b);
        b.addChild(a);
      }
      const rawRoot = document.getRoot();
      const rawNodes: Node[] = rawRoot.listNodes();
      let nodeListElementReads: number = 0;
      const watchedNodes: Node[] = new Proxy(rawNodes, {
        get(target: Node[], prop: string | symbol): unknown {
          if (typeof prop === "string" && /^\d+$/u.test(prop))
            ++nodeListElementReads;
          const value: unknown = Reflect.get(target, prop, target);
          return typeof value === "function" ? value.bind(target) : value;
        },
      });
      const watchedRoot = new Proxy(rawRoot, {
        get(target: typeof rawRoot, prop: string | symbol): unknown {
          if (prop === "listNodes") return (): Node[] => watchedNodes;
          const value: unknown = Reflect.get(target, prop, target);
          return typeof value === "function" ? value.bind(target) : value;
        },
      });
      const watchedDoc: Document = new Proxy(document, {
        get(target: Document, prop: string | symbol): unknown {
          if (prop === "getRoot") return (): typeof rawRoot => watchedRoot;
          const value: unknown = Reflect.get(target, prop, target);
          return typeof value === "function" ? value.bind(target) : value;
        },
      });
      const result: AutoMovieIngestDocument.IResult =
        AutoMovieIngestDocument.ingestDocument(watchedDoc);
      // Linear in nodeCount (forEach + indexGltfParents + map <= 6 * nodeCount);
      // old gltfNodes.indexOf(node) per cycle adds cycleCount * (cycleCount - 1) quadratic reads.
      assert.ok(
        nodeListElementReads <= rawNodes.length * 6,
        `cycleCount=${cycleCount}: nodeListElementReads=${nodeListElementReads}`,
      );
      // Discriminating control: scanning rawNodes via indexOf for every cycle node exceeds the linear bound at N=16.
      let linearScanReads: number = nodeListElementReads;
      for (let c: number = 0; c < cycleCount; ++c) {
        const needle: Node = rawNodes[c * 2]!;
        for (let i: number = 0; i < rawNodes.length; ++i) {
          ++linearScanReads;
          if (rawNodes[i] === needle) break;
        }
      }
      if (cycleCount === 16)
        assert.ok(linearScanReads > rawNodes.length * 6);
      assert.deepEqual(
        (result.findings ?? []).map(({ path }): string => path),
        Array.from({ length: cycleCount }, (_: unknown, c: number): string => `nodes[${c * 2}]`),
      );
    }
  });

  test("reads the keys of an unknown interpolation as linear", (): void => {
    const { document, sampler }: IAnimatedDocument = animatedDocument();
    sampler.setInterpolation("BEZIER" as "LINEAR");
    const { clips, findings }: AutoMovieIngestDocument.IResult = AutoMovieIngestDocument.ingestDocument(document);
    assert.equal(clips[0]!.tracks[0]!.interpolation, "linear");
    assert.deepEqual(findings!.map(({ path }): string => path), ["animations[0].channels[0]"]);
    assert.match(findings![0]!.reason, /"BEZIER"/u);
  });

  test("reads a shared clock once and refuses every channel that uses a bad one", (): void => {
    const { document, time, values, sampler }: IAnimatedDocument = animatedDocument();
    time.setArray(new Float32Array([1, 0]));
    const second: AnimationSampler = document.createAnimationSampler().setInput(time).setOutput(values);
    const scaled: AnimationChannel = document
      .createAnimationChannel()
      .setTargetNode(document.getRoot().listNodes()[0]!)
      .setTargetPath("scale")
      .setSampler(second);
    document.getRoot().listAnimations()[0]!.addSampler(second).addChannel(scaled);
    assert.equal(sampler.getInput(), second.getInput());
    const reads = vi.spyOn(time, "getArray");

    const { clips, findings }: AutoMovieIngestDocument.IResult =
      AutoMovieIngestDocument.ingestDocument(document);

    assert.deepEqual(clips[0]!.tracks, []);
    assert.deepEqual(
      findings!.map(({ path }): string => path),
      ["animations[0].channels[0]", "animations[0].channels[1]"],
    );
    assert.equal(findings![0]!.reason, findings![1]!.reason);
    assert.equal(reads.mock.calls.length, 1);
    reads.mockRestore();
  });

  describe("leaves out a malformed channel with its reason", (): void => {
    const cases: readonly [name: string, mutate: (fixture: IAnimatedDocument) => void, reason: RegExp][] = [
      ["without a target", ({ channel }: IAnimatedDocument): AnimationChannel => channel.setTargetNode(null), /targets no node/u],
      [
        "with an unknown path",
        ({ channel }: IAnimatedDocument): AnimationChannel => channel.setTargetPath("pointer" as "translation"),
        /target path "pointer"/u,
      ],
      ["without a sampler", ({ channel }: IAnimatedDocument): AnimationChannel => channel.setSampler(null), /has no sampler/u],
      ["with a single VEC2 masquerading as two times", ({ time }) => time.setType("VEC2"), /float SCALAR/u],
      ["with integral times", ({ time }) => time.setArray(new Uint16Array([0, 1])), /float SCALAR/u],
      ["with six scalar translations", ({ values }) => values.setType("SCALAR"), /translation output/u],
      ["with normalized integer translations", ({ values }) => values.setArray(new Int16Array(6)).setNormalized(true), /translation output/u],
      ["with a nonfinite translation", ({ values }) => values.setArray(Float32Array.of(1, 2, 3, 4, Infinity, 6)), /component 4/u],
      ["with a nonfinite cubic tangent", ({ sampler, values }) => {
        sampler.setInterpolation("CUBICSPLINE");
        const data: Float32Array = new Float32Array(18);
        data[17] = NaN;
        values.setArray(data);
      }, /component 17/u],
      ["without a time accessor", ({ sampler }: IAnimatedDocument): AnimationSampler => sampler.setInput(null), /no key times/u],
      ["without a value accessor", ({ sampler }: IAnimatedDocument): AnimationSampler => sampler.setOutput(null), /no values/u],
      ["without time data", ({ time }: IAnimatedDocument): Accessor => time.setArray(null), /no key times/u],
      ["without value data", ({ values }: IAnimatedDocument): Accessor => values.setArray(null), /no values/u],
      ["without time samples", ({ time }: IAnimatedDocument): Accessor => time.setArray(new Float32Array(0)), /no key times/u],
      [
        "without value samples",
        ({ values }: IAnimatedDocument): Accessor => values.setArray(new Float32Array(0)),
        /no values/u,
      ],
      [
        "with a short translation track",
        ({ values }: IAnimatedDocument): Accessor => values.setArray(new Float32Array(5)),
        /translation keys need 6 numbers, but 5/u,
      ],
      [
        "without cubic scale tangents",
        ({ channel, sampler }: IAnimatedDocument): void => {
          channel.setTargetPath("scale");
          sampler.setInterpolation("CUBICSPLINE");
        },
        /scale keys need 18 numbers, but 6/u,
      ],
      [
        "with uneven weights across keys",
        ({ channel, values }: IAnimatedDocument): void => {
          channel.setTargetPath("weights");
          values.setType("SCALAR").setArray(new Float32Array([0, 0.5, 1]));
        },
        /multiple of 2 numbers, but 3/u,
      ],
      [
        "with descending times",
        ({ time }: IAnimatedDocument): Accessor => time.setArray(new Float32Array([1, 0])),
        /Key 1 is at 0/u,
      ],
      [
        "with a first time that is not a number",
        ({ time }: IAnimatedDocument): Accessor => time.setArray(new Float32Array([NaN, 1])),
        /Key 0 is at NaN/u,
      ],
      [
        "with a later time that is not a number",
        ({ time }: IAnimatedDocument): Accessor => time.setArray(new Float32Array([0, NaN])),
        /Key 1 is at NaN/u,
      ],
      [
        "with an endless time",
        ({ time }: IAnimatedDocument): Accessor => time.setArray(new Float32Array([0, Infinity])),
        /Key 1 is at Infinity/u,
      ],
    ];
    for (const [name, mutate, reason] of cases)
      test(name, (): void => {
        const fixture: IAnimatedDocument = animatedDocument();
        mutate(fixture);
        const { clips, findings }: AutoMovieIngestDocument.IResult =
          AutoMovieIngestDocument.ingestDocument(fixture.document);
        assert.deepEqual([clips[0]!.tracks, clips[0]!.duration], [[], 0]);
        assert.deepEqual(findings!.map(({ path }): string => path), ["animations[0].channels[0]"]);
        assert.match(findings![0]!.reason, reason);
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

test("a malformed target does not reserve the property but a retained target does", (): void => {
  const { document, time, values }: IAnimatedDocument = animatedDocument();
  const target: Node = document.getRoot().listNodes()[0]!;
  const animation: Animation = document.getRoot().listAnimations()[0]!;
  values.setType("SCALAR");
  for (const x of [3, 7]) {
    const output: Accessor = document.createAccessor().setType("VEC3").setArray(Float32Array.of(0, 0, 0, x, 0, 0));
    const sampler: AnimationSampler = document.createAnimationSampler().setInput(time).setOutput(output);
    animation.addSampler(sampler).addChannel(document.createAnimationChannel()
      .setTargetNode(target).setTargetPath("translation").setSampler(sampler));
  }
  const result = AutoMovieIngestDocument.ingestDocument(document);
  assert.deepEqual(result.findings?.map(({ path }) => path), ["animations[0].channels[0]", "animations[0].channels[2]"]);
  assert.match(result.findings![1]!.reason, /already moves the translation/u);
  assert.deepEqual(result.clips[0]!.tracks.map(({ values }) => values), [[0, 0, 0, 3, 0, 0]]);
});

test.each([8, 16])("one document clock read supplies %i independent takes and resets on edit", (count: number): void => {
  const { document, time, values }: IAnimatedDocument = animatedDocument();
  const target: Node = document.getRoot().listNodes()[0]!;
  let reads: number = 0;
  const input = Float32Array.of(0, 1);
  time.setArray(new Proxy(input, {
    get(array, property): unknown {
      if (property === Symbol.iterator) {
        ++reads;
        return array[Symbol.iterator].bind(array);
      }
      return Reflect.get(array, property, array);
    },
  }));
  for (let i: number = 1; i < count; ++i) {
    const sampler = document.createAnimationSampler().setInput(time).setOutput(values);
    document.createAnimation().addSampler(sampler).addChannel(document.createAnimationChannel()
      .setTargetNode(target).setTargetPath("translation").setSampler(sampler));
  }
  for (const end of [1, 0, 2, 1]) {
    input[1] = end;
    reads = 0;
    const result = AutoMovieIngestDocument.ingestDocument(document);
    assert.equal(reads, 1);
    assert.equal(result.clips.length, count);
    if (end === 0) {
      assert.deepEqual(result.findings?.map(({ path }) => path),
        Array.from({ length: count }, (_, i: number) => `animations[${i}].channels[0]`));
      assert.ok(result.clips.every(({ tracks }) => tracks.length === 0));
    } else {
      assert.equal(result.findings, undefined);
      result.clips[0]!.tracks[0]!.times[1] = 99;
      result.clips[0]!.tracks[0]!.values[0] = 88;
      for (const clip of result.clips.slice(1)) {
        assert.deepEqual(clip.tracks[0]!.times, [0, end]);
        assert.equal(clip.tracks[0]!.values[0], 0);
      }
      assert.equal(input[1], end);
    }
    // Reopening the input separately for every take exceeds the import budget.
    reads = 0;
    for (let i: number = 0; i < count; ++i)
      assert.deepEqual(Array.from(time.getArray()!), [0, end]);
    assert.equal(reads, count);
  }
});
