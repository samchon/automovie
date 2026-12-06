import type {
  IAutoMovieClip,
  IAutoMovieExternalMotionAdoptionDecision,
  IAutoMovieExternalMotionAdoptionReceipt,
  IAutoMovieExternalMotionInspection,
  IAutoMovieExternalMotionRetargetDecision,
  IAutoMovieSkeleton,
  IAutoMovieTransform,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { adoptExternalModelMotion } from "./adoptExternalModelMotion";

describe("adoptExternalModelMotion", (): void => {
  test("refuses a loop through an unmapped helper and retains the acyclic mapping", (): void => {
    const { props, motion, decision } = fixture();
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
      () => adoptExternalModelMotion({ ...props, decision: native }),
      /parent cycle.*node_1/u,
    );
    assert.throws(() => adoptExternalModelMotion(props), /parent cycle.*node_1/u);
  });

  for (const mode of ["native", "retarget"] as const)
    test(`returns a detached ${mode} receipt whose mapping follows node order`, (): void => {
      const { props, rig, take, decision } = fixture();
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
      assert.deepEqual(decision.mapping.map((entry) => entry.node), ["node_2", "node_0"]);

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
    ["requires a motion profile", ({ props }) => { props.inspection.profile = "gltf-static-v1"; },
      /requires the "gltf-motion-v1" inspection profile/u],
    ["requires inspected takes", ({ props }) => { delete props.inspection.motion; },
      /has no inspected motion takes/u],
    ["requires a nonblank source path", ({ props }) => { props.source.path = " "; },
      /source path must be non-blank/u],
    ["requires the exact inspected path", ({ props }) => { props.source.path = "other.gltf"; },
      /does not match inspected path/u],
    ["requires the selected take", ({ decision }) => { decision.take = "missing"; },
      /take.*is not present/u],
    ["requires a source rig identity", ({ rig }) => { rig.id = ""; },
      /source rig id must be non-blank/u],
    ["requires a target identity for retargeting", ({ decision }) => { decision.target = ""; },
      /target identity must be non-blank/u],
    ["requires source bones", ({ rig }) => { rig.bones.length = 0; },
      /source rig has no bones/u],
    ["requires each source bone only once", ({ rig }) => { rig.bones.push(rig.bones[0]!); },
      /source rig duplicates bone/u],
    ["requires hips in the source rig", ({ rig }) => { rig.bones.shift(); },
      /missing required bone "hips"/u],
    ["matches the nearest mapped parent", ({ rig }) => { rig.bones[1]!.parent = null; },
      /parent.*does not match inspected parent/u],
    ["matches rest translation after folding the helper", ({ rig }) => {
      rig.bones[1]!.rest.translation.y = 2;
    }, /rest translation\.y.*does not match/u],
    ["matches the rest rotation", ({ rig }) => {
      rig.bones[1]!.rest.rotation = { x: 0, y: 0, z: 1, w: 0 };
    }, /rest rotation\..*does not match/u],
    ["matches the rest scale", ({ rig }) => { rig.bones[1]!.rest.scale.x = 2; },
      /rest scale\.x.*does not match/u],
    ["requires a nonempty mapping", ({ decision }) => { decision.mapping.length = 0; },
      /semantic mapping must not be empty/u],
    ["requires a positive retarget scale", ({ decision }) => { decision.translationScale = 0; },
      /translationScale must be positive/u],
    ["requires the mapped source node to exist", ({ decision }) => { decision.mapping[0]!.node = "other"; },
      /mapping node.*is not present/u],
    ["requires the mapped bone to exist", ({ decision }) => { decision.mapping[0]!.bone = "head"; },
      /mapping bone.*is absent/u],
    ["does not map any node twice", ({ decision }) => { decision.mapping[1]!.node = decision.mapping[0]!.node; },
      /mapping duplicates node/u],
    ["does not map any bone twice", ({ decision }) => { decision.mapping[1]!.bone = decision.mapping[0]!.bone; },
      /mapping duplicates bone/u],
    ["requires an explicit mapping for an animated node", ({ decision }) => { decision.mapping.shift(); },
      /track node "node_2" has no explicit semantic mapping/u],
    ["allows authored translation only on hips", ({ take }) => {
      take.tracks[1]!.channel = { kind: "node", node: "node_2", path: "translation" };
    }, /translation for node "node_2" must map to hips/u],
    ["refuses non-node channels", ({ take }) => {
      take.tracks[0]!.channel = { kind: "pointer", pointer: "/x", valueType: "scalar" };
    }, /semantic conversion supports only node tracks/u],
    ["refuses scale channels for humanoid conversion", ({ take }) => {
      take.tracks[0]!.channel = { kind: "node", node: "node_0", path: "scale" };
    }, /scale channel.*unsupported/u],
    ["refuses weight channels for humanoid conversion", ({ take }) => {
      take.tracks[0]!.channel = { kind: "node", node: "node_0", path: "weights" };
    }, /weights channel.*unsupported/u],
  ];
  for (const [title, change, reason] of cases)
    test(title, (): void => {
      const value: IAdoptionFixture = fixture();
      change(value);
      assert.throws(() => adoptExternalModelMotion(value.props), reason);
    });

  test("requires the complete resident byte count", (): void => {
    const { props } = fixture();
    for (const incorrect of [0, 40, 42.5]) {
      props.source.byteLength = incorrect;
      assert.throws(() => adoptExternalModelMotion(props), /does not match inspected byteLength/u);
    }
  });

  test("retains a lowercase SHA-256 identity and refuses malformed source digests", (): void => {
    const { props } = fixture();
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
        () => adoptExternalModelMotion(props),
        /must be a lowercase SHA-256 digest/u,
      );
    }
    assert.equal(receipt.source.digest, digest);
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
