import type {
  IAutoMovieClipContact,
  IAutoMovieClipMap,
  IAutoMovieExternalMotionAdoptionReceipt,
  IAutoMovieExternalMotionInspection,
  IAutoMovieExternalMotionRetargetDecision,
  IAutoMovieTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieIngestExternalModel } from "../../../model/AutoMovieIngestExternalModel";

describe("adoptMotion", (): void => {
  const adopt = AutoMovieIngestExternalModel.adoptMotion;
  const paths = (receipt: IAutoMovieExternalMotionAdoptionReceipt): readonly string[] => receipt.findings.map(({ path }) => path);

  test("gives the take and the tree of the file with the map of the author", (): void => {
    const { props, motion, decision } = fixture();
    const receipt: IAutoMovieExternalMotionAdoptionReceipt = adopt(props);
    assert.deepEqual(receipt, {
      source: props.source, mode: "retarget", take: motion.takes[0],
      links: motion.nodes.map(({ id, parent, transform }) => ({ id, parent, rest: transform })),
      findings: [], handoff: { mode: "retarget", target: "crane-2", map: decision.map },
    });
    const before: IAutoMovieExternalMotionAdoptionReceipt = structuredClone(receipt);
    motion.takes[0]!.tracks[0]!.values.fill(9);
    motion.nodes[1]!.transform.translation.y = 9;
    (decision.map.place.root.position as { x: number }).x = 9;
    assert.deepEqual(receipt, before);
  });

  test("plays a take on its own model by the names of the nodes", (): void => {
    const { props, motion } = fixture();
    motion.nodes[0]!.transform.translation = { x: 1, y: 2, z: 3 };
    motion.takes[0]!.tracks.push({ channel: { kind: "node", node: "node_0", path: "translation" }, times: [0], values: [1, 2, 3], interpolation: "linear" });
    const receipt: IAutoMovieExternalMotionAdoptionReceipt = adopt({ ...props, decision: { mode: "native", take: "clip_0" } });
    assert.ok(receipt.mode === "native");
    const { map } = receipt.handoff;
    assert.deepEqual(map.pairs, ["node_0", "node_1", "node_2", "node_3"].map((id) => ({ from: id, to: id, align: "attitude" })));
    // The boom slides below its column, and the topmost node carries the model.
    assert.deepEqual(map.slides, [{ from: "node_2", to: "node_2", scale: 1 }]);
    assert.deepEqual([map.place.root.position, map.scale, map.pace], [{ x: 1, y: 2, z: 3 }, 1, 1]);
    assert.deepEqual(receipt.findings, []);
  });

  test("tells what does not agree with the inspection and gives its take all the same", (): void => {
    const cases: readonly (readonly [path: string, change: (value: IFixture) => void])[] = [
      ["inspection.profile", ({ props }): void => { props.inspection.profile = "gltf-static-v1"; }],
      ["source.path", ({ props }): void => { props.source.path = "other.gltf"; }],
      ["source.byteLength", ({ props }): void => { props.source.byteLength = 41; }],
      ["source.digest", ({ props }): void => { props.source.digest = `sha256:${"AB".repeat(32)}`; }],
      ["decision.target", ({ decision }): void => { decision.target = " "; }],
    ];
    for (const [path, change] of cases) {
      const value: IFixture = fixture();
      change(value);
      const receipt: IAutoMovieExternalMotionAdoptionReceipt = adopt(value.props);
      assert.deepEqual(paths(receipt), [path]);
      assert.deepEqual(receipt.take, value.motion.takes[0]);
    }
  });

  test("rests a body where the file has no such take or was not read for motion", (): void => {
    const { props, decision, motion } = fixture();
    decision.take = "clip_7";
    const missing: IAutoMovieExternalMotionAdoptionReceipt = adopt(props);
    assert.deepEqual([paths(missing), missing.take.tracks, missing.links.length], [["take"], [], motion.nodes.length]);
    delete props.inspection.motion;
    decision.map = { ...decision.map, pairs: [], chains: [], slides: [] };
    const unread: IAutoMovieExternalMotionAdoptionReceipt = adopt(props);
    assert.deepEqual([paths(unread), unread.links], [["inspection.motion", "take"], []]);
  });

  test("tells each entry of a map that does not fit the tree", (): void => {
    const { props, decision } = fixture();
    const at: IAutoMovieClipContact["stands"] = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
    const map: IAutoMovieClipMap = decision.map;
    decision.map = {
      ...map, carrier: "nowhere",
      pairs: [...map.pairs, { from: "node_9", to: "hook", align: "attitude" }, { from: "node_3", to: "hook", align: "attitude" }],
      chains: [{ from: ["node_3", "node_1"], to: ["a", "b"], align: "attitude" }, { from: ["node_1", "node_3"], to: ["c", "d"], align: "attitude" }],
      slides: [{ from: "node_8", to: "boom", scale: 1 }],
      channels: [{ node: "node_7", path: "weights", component: 0, to: "lamp", factor: 1, offset: 0, error: 0.01 }],
      ends: [{ end: "hook", carrier: "node_1", tip: { link: "node_6", at } }],
      contacts: [{
        id: "lifts", chain: "hook", carrier: "node_1", point: { link: "node_3", at }, support: { link: null, at }, stands: at,
        a: { type: "body", body: "crate" }, meet: "surfaces", when: { type: "stated", spans: [] },
      }],
    };
    const receipt: IAutoMovieExternalMotionAdoptionReceipt = adopt(props);
    assert.deepEqual(paths(receipt), [
      "carrier", "pairs[2].from", "pairs[3].to", "chains[0].from", "slides[0].from", "channels[0].node", "ends[0].tip.link",
    ].map((path) => `decision.map.${path}`));
    assert.deepEqual(receipt.handoff.map, decision.map);
  });
});

interface IFixture {
  props: IAutoMovieExternalMotionAdoptionReceipt.IProps;
  motion: IAutoMovieExternalMotionInspection;
  decision: IAutoMovieExternalMotionRetargetDecision;
}

/** A crane: a column that turns, a boom that slides on it and a hook. */
function fixture(): IFixture {
  const rest = (y: number): IAutoMovieTransform => ({ translation: { x: 0, y, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } });
  const motion: IAutoMovieExternalMotionInspection = {
    path: "crane.gltf", byteLength: 42, interpretation: "gltf-2.0-meter-right-handed-y-up",
    nodes: ["Base", "Column", "Boom", "Hook"].map((name, index) => ({ id: `node_${index}`, index, name, parent: index ? `node_${index - 1}` : null, transform: rest(index) })),
    nodeIds: ["node_0", "node_1", "node_2", "node_3"],
    takes: [{
      id: "clip_0", name: "Lift", duration: 1, loop: "none",
      tracks: [
        { channel: { kind: "node", node: "node_1", path: "rotation" }, times: [0, 1], values: [0, 0, 0, 1, 0, 1, 0, 0], interpolation: "linear" },
        { channel: { kind: "node", node: "node_2", path: "translation" }, times: [0, 1], values: [0, 2, 0, 0, 2, 2], interpolation: "linear" },
      ],
    }],
  };
  const decision: IAutoMovieExternalMotionRetargetDecision = {
    mode: "retarget", take: "clip_0", target: "crane-2",
    map: {
      place: { in: { type: "world" }, turn: { x: 0, y: 0, z: 0, w: 1 }, root: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
      pairs: [{ from: "node_0", to: "foot", align: "attitude" }, { from: "node_1", to: "column", align: "attitude" }],
      chains: [], slides: [{ from: "node_2", to: "boom", scale: 0.8 }], channels: [], ends: [], contacts: [], scale: 0.8, pace: 1,
    },
  };
  return {
    props: {
      inspection: {
        profile: "gltf-motion-v1", format: "gltf", version: "2.0", counts: { nodes: 4, meshes: 0, skins: 0, animations: 1 },
        extensions: [], resources: [], humanoidBones: [], motion,
      },
      source: { path: "crane.gltf", byteLength: 42, digest: `sha256:${"ab".repeat(32)}` },
      decision,
    },
    motion, decision,
  };
}
