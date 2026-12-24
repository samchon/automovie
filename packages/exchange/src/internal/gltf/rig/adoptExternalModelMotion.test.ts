import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieClip,
  IAutoMovieExternalMotionAdoptionDecision,
  IAutoMovieExternalMotionAdoptionReceipt,
  IAutoMovieExternalMotionInspection,
  IAutoMovieExternalMotionRetargetDecision,
  IAutoMovieExternalMotionSource,
  IAutoMovieSkeleton,
  IAutoMovieTransform,
} from "@automovie/interface";

import { AutoMovieIngestExternalModel } from "../../../model/AutoMovieIngestExternalModel";
import { adoptExternalModelMotion } from "./adoptExternalModelMotion";

describe("adoptExternalModelMotion", (): void => {
  test("refuses a loop through an unmapped helper and retains the acyclic mapping", (): void => {
    const { props, motion, decision }: IAdoptionFixture = fixture();
    const native: IAutoMovieExternalMotionAdoptionDecision = {
      mode: "native",
      take: decision.take,
      sourceRig: decision.sourceRig,
      mapping: decision.mapping,
    };
    const adopted: IAutoMovieExternalMotionAdoptionReceipt =
      adoptExternalModelMotion({ ...props, decision: native });
    assert.equal(adopted.handoff.sourceRig.bones[1]?.parent, "hips");
    assert.deepEqual(adopted.handoff.sourceRig.bones[1]?.rest.translation, { x: 0, y: 3, z: 0 });
    motion.nodes[1]!.parent = "node_1";
    assert.throws(
      (): ReturnType<typeof adoptExternalModelMotion> => adoptExternalModelMotion({ ...props, decision: native }),
      /parent cycle.*node_1/u,
    );
    assert.throws((): ReturnType<typeof adoptExternalModelMotion> => adoptExternalModelMotion(props), /parent cycle.*node_1/u);
  });

  for (const mode of ["native", "retarget"] as const)
    test(`returns a detached ${mode} receipt whose mapping follows node order`, (): void => {
      const { props, rig, take, decision }: IAdoptionFixture = fixture();
      rig.bones[1] = {
        bone: "chest",
        parent: "hips",
        rest: {
          translation: { x: 0, y: 3, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          scale: { x: 1, y: 1, z: 1 },
        },
        axes: {
          flexion: { x: 1, y: 0, z: 0 },
          abduction: { x: 0, y: 0, z: 1 },
          twist: { x: 0, y: 1, z: 0 },
          twistPlacement: "proximal",
        },
        constraint: {
          flexion: { min: -10, max: 45 },
          abduction: null,
          twist: { min: -20, max: 20 },
          swingDeg: 60,
          swingTwist: { twist: { min: -20, max: 20 }, reach: 90 },
        },
      };
      if (mode === "native")
        props.decision = { mode, take: decision.take, sourceRig: rig, mapping: decision.mapping };
      const sorted: IAutoMovieExternalMotionAdoptionReceipt["handoff"]["mapping"] = [
        { node: "node_0", bone: "hips" },
        { node: "node_2", bone: "chest" },
      ];
      const receipt: IAutoMovieExternalMotionAdoptionReceipt = adoptExternalModelMotion(props);
      assert.deepEqual(receipt, {
        source: props.source,
        mode,
        take,
        handoff:
          mode === "native"
            ? { mode, sourceRig: rig, mapping: sorted }
            : { mode, sourceRig: rig, mapping: sorted, target: "actor/main", translationScale: 1.25 },
      });
      // The decision keeps its own order.
      assert.deepEqual(decision.mapping.map((entry: IAutoMovieExternalMotionRetargetDecision["mapping"][number]): string => entry.node), ["node_2", "node_0"]);

      // Writing through the receipt reaches neither the source nor the next adoption.
      const before: IAutoMovieExternalMotionAdoptionReceipt.IProps = structuredClone(props);
      for (const bone of receipt.handoff.sourceRig.bones) {
        if (bone.axes) bone.axes.flexion.x = 9;
        if (bone.constraint?.swingTwist) bone.constraint.swingTwist.twist.max = 80;
      }
      for (const track of receipt.take.tracks) track.times[0] = 99;
      assert.deepEqual(props, before);

      // Writing through the source reaches no earlier receipt.
      const next: IAutoMovieExternalMotionAdoptionReceipt = adoptExternalModelMotion(props);
      const snapshot: IAutoMovieExternalMotionAdoptionReceipt = structuredClone(next);
      for (const bone of rig.bones) {
        if (bone.axes) {
          bone.axes.abduction.z = 3;
          bone.axes.twistPlacement = "distal";
        }
        if (bone.constraint?.swingTwist) bone.constraint.swingTwist.twist.min = -50;
      }
      for (const track of take.tracks) track.times[0] = 0.5;
      assert.deepEqual(next, snapshot);
    });

  const cases: readonly [string, (value: IAdoptionFixture) => void, RegExp][] = [
    ["requires a motion profile", ({ props }: IAdoptionFixture): void => { props.inspection.profile = "gltf-static-v1"; },
      /requires the "gltf-motion-v1" inspection profile/u],
    ["requires inspected takes", ({ props }: IAdoptionFixture): void => { delete props.inspection.motion; },
      /has no inspected motion takes/u],
    ["requires a nonblank source path", ({ props }: IAdoptionFixture): void => { props.source.path = " "; },
      /source path must be non-blank/u],
    ["requires the exact inspected path", ({ props }: IAdoptionFixture): void => { props.source.path = "other.gltf"; },
      /does not match inspected path/u],
    ["requires the selected take", ({ decision }: IAdoptionFixture): void => { decision.take = "missing"; },
      /take.*is not present/u],
    ["requires a source rig identity", ({ rig }: IAdoptionFixture): void => { rig.id = ""; },
      /source rig id must be non-blank/u],
    ["requires a target identity for retargeting", ({ decision }: IAdoptionFixture): void => { decision.target = ""; },
      /target identity must be non-blank/u],
    ["requires source bones", ({ rig }: IAdoptionFixture): void => { rig.bones.length = 0; },
      /source rig has no bones/u],
    ["requires each source bone only once", ({ rig }: IAdoptionFixture): void => { rig.bones.push(rig.bones[0]!); },
      /source rig duplicates bone/u],
    ["matches the nearest mapped parent", ({ rig }: IAdoptionFixture): void => { rig.bones[1]!.parent = null; },
      /parent.*does not match inspected parent/u],
    ["matches rest translation after folding the helper", ({ rig }: IAdoptionFixture): void => {
      rig.bones[1]!.rest.translation.y = 2;
    }, /rest translation\.y.*does not match/u],
    ["matches the rest rotation", ({ rig }: IAdoptionFixture): void => {
      rig.bones[1]!.rest.rotation = { x: 0, y: 0, z: 1, w: 0 };
    }, /rest rotation\..*does not match/u],
    ["matches the rest scale", ({ rig }: IAdoptionFixture): void => { rig.bones[1]!.rest.scale.x = 2; },
      /rest scale\.x.*does not match/u],
    ["requires a nonempty mapping", ({ decision }: IAdoptionFixture): void => { decision.mapping.length = 0; },
      /semantic mapping must not be empty/u],
    ["requires a positive retarget scale", ({ decision }: IAdoptionFixture): void => { decision.translationScale = 0; },
      /translationScale must be positive/u],
    ["requires the mapped source node to exist", ({ decision }: IAdoptionFixture): void => { decision.mapping[0]!.node = "other"; },
      /mapping node.*is not present/u],
    ["requires the mapped bone to exist", ({ decision }: IAdoptionFixture): void => { decision.mapping[0]!.bone = "head"; },
      /mapping bone.*is absent/u],
    ["does not map any node twice", ({ decision }: IAdoptionFixture): void => { decision.mapping[1]!.node = decision.mapping[0]!.node; },
      /mapping duplicates node/u],
    ["does not map any bone twice", ({ decision }: IAdoptionFixture): void => { decision.mapping[1]!.bone = decision.mapping[0]!.bone; },
      /mapping duplicates bone/u],
    ["requires an explicit mapping for an animated node", ({ decision }: IAdoptionFixture): void => { decision.mapping.shift(); },
      /track node "node_2" has no explicit semantic mapping/u],
    ["refuses non-node channels", ({ take }: IAdoptionFixture): void => {
      take.tracks[0]!.channel = { kind: "pointer", pointer: "/x", valueType: "scalar" };
    }, /semantic conversion supports only node tracks/u],
  ];
  for (const [title, change, reason] of cases)
    test(title, (): void => {
      const value: IAdoptionFixture = fixture();
      change(value);
      assert.throws((): ReturnType<typeof adoptExternalModelMotion> => adoptExternalModelMotion(value.props), reason);
    });

  test.each([0, -1])("refuses non-positive translation scale %s", (scale: number): void => {
    const { props, decision }: IAdoptionFixture = fixture();
    decision.translationScale = scale;
    assert.throws((): ReturnType<typeof AutoMovieIngestExternalModel.adoptMotion> => AutoMovieIngestExternalModel.adoptMotion(props), /translationScale must be positive/u);
  });

  test.each([42.5, Infinity, Number.MAX_SAFE_INTEGER + 1])(
    "refuses a matching but invalid byte count %s", (count: number): void => {
      const { props, motion }: IAdoptionFixture = fixture();
      props.source.byteLength = count;
      motion.byteLength = count;
      assert.throws((): ReturnType<typeof AutoMovieIngestExternalModel.adoptMotion> => AutoMovieIngestExternalModel.adoptMotion(props), /byteLength/u);
    },
  );

  test("refuses a matching infinite scale after finite helper scales overflow", (): void => {
    const { props, rig, motion }: IAdoptionFixture = fixture();
    motion.nodes[1]!.transform.scale.x = Number.MAX_VALUE;
    motion.nodes[2]!.transform.scale.x = 2;
    rig.bones[1]!.rest.scale.x = Infinity;
    assert.throws((): ReturnType<typeof AutoMovieIngestExternalModel.adoptMotion> => AutoMovieIngestExternalModel.adoptMotion(props), /rest scale\.x/u);
  });

  test("detaches both flexion-dependent ceilings", (): void => {
    const { props, rig }: IAdoptionFixture = fixture();
    rig.bones[1]!.constraint = {
      flexion: { min: -10, max: 90 }, abduction: { min: -10, max: 45 },
      twist: { min: -20, max: 48 }, abductionFlexed: { flexion: 90, max: 60 },
      twistFlexed: { flexion: 90, max: 59 },
    };
    const copy: IAutoMovieSkeleton = AutoMovieIngestExternalModel.adoptMotion(props).handoff.sourceRig;
    copy.bones[1]!.constraint!.abductionFlexed!.max = 62;
    rig.bones[1]!.constraint!.twistFlexed!.max = 63;
    assert.equal(rig.bones[1]!.constraint!.abductionFlexed!.max, 60);
    assert.equal(copy.bones[1]!.constraint!.twistFlexed!.max, 59);
  });

  test("preserves helper bindings and owns every driver example and floor", (): void => {
    const { props, rig }: IAdoptionFixture = fixture();
    rig.helpers = [{
      bone: "tongueTip", parent: "chest", rest: structuredClone(rig.bones[0]!.rest),
      constraint: { flexion: { min: -20, max: 20 }, abduction: null, twist: null },
    }];
    rig.drivers = [{
      name: "example", source: "chest", distance: "rotation", kernel: "linear",
      radius: 30, normalize: true, threshold: 0,
      poses: [
        { name: "rest", flexion: 0, abduction: 0, twist: 0, helpers: [] },
        { name: "turn", flexion: 20, abduction: 0, twist: 0,
          helpers: [{ bone: "tongueTip", flexion: 5, abduction: null, twist: null }] },
      ],
    }];
    rig.floors = [{
      normal: { x: 0, y: 1, z: 0 }, offset: 0,
      chain: [{ bone: "tongueTip", clearance: 0 }],
      end: { position: { x: 1, y: 0, z: 0 }, clearance: 0 },
      points: [{ position: { x: 1, y: 0, z: 0 }, joints: ["tongueTip"], weights: [1] }],
    }];
    const copy: IAutoMovieSkeleton = AutoMovieIngestExternalModel.adoptMotion(props).handoff.sourceRig;
    assert.deepEqual(copy, rig);
    copy.helpers![0]!.rest.translation.x = 1;
    rig.floors[0]!.points[0]!.position.x = 2;
    assert.equal(copy.floors![0]!.points[0]!.position.x, 1);
    rig.drivers[0]!.poses[1]!.helpers[0]!.flexion = 10;
    assert.equal(rig.helpers[0]!.rest.translation.x, 0);
    assert.equal(copy.drivers![0]!.poses[1]!.helpers[0]!.flexion, 5);
  });

  test("folds a turned static node into the keys as it does into the rest", (): void => {
    const { props, motion, rig, take }: IAdoptionFixture = fixture();
    // Half a turn about +Z is exact in binary. It points the chest's 2 m down.
    const half: IAutoMovieTransform["rotation"] = { x: 0, y: 0, z: 1, w: 0 };
    motion.nodes[1]!.transform.rotation = half;
    rig.bones[1]!.rest = {
      translation: { x: 0, y: -1, z: 0 },
      rotation: half,
      scale: { x: 1, y: 1, z: 1 },
    };
    const receipt: IAutoMovieExternalMotionAdoptionReceipt = adoptExternalModelMotion(props);
    // The file writes the chest's own rest, so each key must equal the folded rest.
    assert.ok([0, 0, 1, 0, 0, 0, 1, 0].every((value: number, i: number): boolean => value === receipt.take.tracks[1]!.values[i]));
    assert.deepEqual(receipt.take.tracks[0]!.values, take.tracks[0]!.values);
    assert.deepEqual(take.tracks[1]!.values, [0, 0, 0, 1, 0, 0, 0, 1]);
  });

  test("carries a rig of any body with two roots, and every channel of a mapped node", (): void => {
    const { props, motion, rig, take, decision }: IAdoptionFixture = fixture();
    // The interface names joints by human words only, so a mast is a "chest" here.
    const half: IAutoMovieTransform["rotation"] = { x: 0, y: 0, z: 1, w: 0 };
    motion.nodes[1]!.transform.rotation = half;
    motion.nodes[1]!.transform.scale = { x: 2, y: 2, z: 2 };
    motion.nodes.push({
      id: "node_3", index: 3, name: "Trailer", parent: null,
      transform: { translation: { x: 0, y: 0, z: 5 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } },
    });
    rig.bones[1]!.rest = { translation: { x: 0, y: -3, z: 0 }, rotation: half, scale: { x: 2, y: 2, z: 2 } };
    rig.bones.push({ bone: "head", parent: null, rest: structuredClone(motion.nodes[3]!.transform), constraint: null });
    decision.mapping.push({ node: "node_3", bone: "head" });
    take.tracks = [
      { channel: { kind: "node", node: "node_2", path: "translation" }, times: [0, 1], values: [0, 2, 0, 0, 4, 0], interpolation: "linear" },
      { channel: { kind: "node", node: "node_2", path: "scale" }, times: [0, 1], values: [1, 1, 1, 1, 3, 1], interpolation: "linear" },
      { channel: { kind: "node", node: "node_2", path: "weights" }, times: [0, 1], values: [0, 0.5], interpolation: "linear" },
      { channel: { kind: "node", node: "node_3", path: "translation" }, times: [0, 1], values: [0, 0, 5, 0, 0, 7], interpolation: "linear" },
      { channel: { kind: "node", node: "node_2", path: "translation" }, times: [0], values: [0, 1, 0, 0, 2, 0, 0, 1, 0], interpolation: "cubicspline" },
    ];
    const receipt: IAutoMovieExternalMotionAdoptionReceipt = adoptExternalModelMotion(props);
    // The helper stands 1 m up, points down and doubles: y becomes 1 - 2 y.
    const wanted: number[][] = [
      [0, -3, 0, 0, -7, 0], [2, 2, 2, 2, 6, 2], [0, 0.5], [0, 0, 5, 0, 0, 7], [0, -2, 0, 0, -3, 0, 0, -2, 0],
    ];
    for (const [index, values] of wanted.entries())
      assert.ok(values.every((value: number, i: number): boolean => value === receipt.take.tracks[index]!.values[i]), `${index}`);
    assert.deepEqual(receipt.handoff.sourceRig, rig);
  });

  test("requires the complete resident byte count", (): void => {
    const { props }: IAdoptionFixture = fixture();
    for (const incorrect of [0, 40, 42.5]) {
      props.source.byteLength = incorrect;
      assert.throws((): ReturnType<typeof adoptExternalModelMotion> => adoptExternalModelMotion(props), /does not match inspected byteLength/u);
    }
  });

  test("retains a lowercase SHA-256 identity and refuses malformed source digests", (): void => {
    const { props }: IAdoptionFixture = fixture();
    const digest: string = `sha256:${"ab".repeat(32)}`;
    props.source.digest = digest;
    const receipt: IAutoMovieExternalMotionAdoptionReceipt =
      adoptExternalModelMotion(props);

    for (const malformed of [
      `sha1:${"ab".repeat(32)}`,
      `sha256:${"ab".repeat(31)}`,
      `sha256:${"AB".repeat(32)}`,
    ]) {
      props.source.digest = malformed;
      assert.throws(
        (): ReturnType<typeof adoptExternalModelMotion> => adoptExternalModelMotion(props),
        /must be a lowercase SHA-256 digest/u,
      );
    }
    assert.equal(receipt.source.digest, digest);
  });

  test("owns the record of an offline conversion and refuses a blank converter", (): void => {
    const { props }: IAdoptionFixture = fixture();
    const conversion: IAutoMovieExternalMotionSource.IConversion = {
      original: { path: "walk.fbx", digest: `sha256:${"cd".repeat(32)}`, byteLength: 7 },
      converter: { name: "blender", version: "4.5.1" },
      stack: "Take 001",
      interval: { start: 0, end: 1 },
      metersPerUnit: 0.01,
      losses: [],
    };
    props.source.conversion = conversion;
    const receipt: IAutoMovieExternalMotionAdoptionReceipt = adoptExternalModelMotion(props);
    assert.deepEqual(receipt.source, props.source);
    conversion.losses.push("cameras");
    assert.deepEqual(receipt.source.conversion!.losses, []);
    conversion.converter.name = " ";
    assert.throws((): ReturnType<typeof adoptExternalModelMotion> => adoptExternalModelMotion(props), /converter name must be non-blank/u);
  });
});

interface IAdoptionFixture {
  props: IAutoMovieExternalMotionAdoptionReceipt.IProps;
  motion: IAutoMovieExternalMotionInspection;
  rig: IAutoMovieSkeleton;
  take: IAutoMovieClip;
  decision: IAutoMovieExternalMotionRetargetDecision;
}

function fixture(): IAdoptionFixture {
  function rest(y: number): IAutoMovieTransform {
    return {
      translation: { x: 0, y, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    };
  }
  const take: IAutoMovieClip = {
    id: "clip_0",
    name: "Walk",
    duration: 1,
    loop: "none",
    tracks: [
      {
        channel: { kind: "node", node: "node_0", path: "translation" },
        times: [0, 1],
        values: [0, 0, 0, 0, 1, 0],
        interpolation: "linear",
      },
      {
        channel: { kind: "node", node: "node_2", path: "rotation" },
        times: [0, 1],
        values: [0, 0, 0, 1, 0, 0, 0, 1],
        interpolation: "linear",
      },
    ],
  };
  const motion: IAutoMovieExternalMotionInspection = {
    path: "walk.gltf",
    byteLength: 42,
    interpretation: "gltf-2.0-meter-right-handed-y-up",
    nodes: [
      { id: "node_0", index: 0, name: "Hips", parent: null, transform: rest(0) },
      { id: "node_1", index: 1, name: "Helper", parent: "node_0", transform: rest(1) },
      { id: "node_2", index: 2, name: "Chest", parent: "node_1", transform: rest(2) },
    ],
    nodeIds: ["node_0", "node_1", "node_2"],
    takes: [take],
  };
  const rig: IAutoMovieSkeleton = {
    id: "source-rig",
    bones: [
      { bone: "hips", parent: null, rest: rest(0), constraint: null },
      { bone: "chest", parent: "hips", rest: rest(3), constraint: null },
    ],
  };
  const decision: IAutoMovieExternalMotionRetargetDecision = {
    mode: "retarget",
    take: "clip_0",
    sourceRig: rig,
    mapping: [{ node: "node_2", bone: "chest" }, { node: "node_0", bone: "hips" }],
    target: "actor/main",
    translationScale: 1.25,
  };
  return {
    props: {
      inspection: {
        profile: "gltf-motion-v1",
        format: "gltf",
        version: "2.0",
        counts: { nodes: 3, meshes: 0, skins: 0, animations: 1 },
        extensions: [],
        resources: [],
        humanoidBones: [],
        motion,
      },
      source: {
        path: "walk.gltf",
        byteLength: 42,
        digest: "sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
      },
      decision,
    },
    motion,
    rig,
    take,
    decision,
  };
}
