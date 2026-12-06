import type {
  IAutoMovieCamera,
  IAutoMovieLight,
  IAutoMovieScene,
  IAutoMovieSceneNode,
} from "@automovie/interface";

import { IDENTITY_TRANSFORM } from "../../../../../../tooling/test-runner/src/support/engine/IDENTITY_TRANSFORM";
import { createDoorPropSpec } from "../../../../../../tooling/test-runner/src/support/engine/createDoorPropSpec";
import { createModel } from "../../../../../../tooling/test-runner/src/support/engine/createModel";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { sceneToNodes } from "./sceneToNodes";

function placed(id: string, model: string): IAutoMovieSceneNode {
  return {
    id,
    model,
    transform: IDENTITY_TRANSFORM,
    motion: null,
    pose: null,
  };
}

function scene(nodes: IAutoMovieSceneNode[]): IAutoMovieScene {
  return { id: "hall", name: null, nodes, cameras: [], lights: [] };
}

describe("scene node lowering", () => {
  test("preserves staged order and references without model registries", () => {
    const stand = placed("stand", "unregistered");
    const camera: IAutoMovieCamera = {
      id: "camera",
      transform: {
        ...IDENTITY_TRANSFORM,
        translation: { x: 3, y: 2, z: 1 },
      },
      fovY: 40,
      near: 0.1,
      far: 100,
      depthPrecision: {
        minimumDepthBits: 24,
        maximumStepMeters: 0.01,
      },
    };
    const light: IAutoMovieLight = {
      id: "fill",
      type: "directional",
      transform: IDENTITY_TRANSFORM,
      color: { r: 1, g: 1, b: 1, a: null, hex: null },
      intensity: 2,
    };
    const nodes = sceneToNodes({
      scene: {
        ...scene([stand]),
        cameras: [camera],
        lights: [light],
      },
    });

    assert.deepEqual(
      nodes.map(({ id, kind, parent, camera, light }) => [
        id,
        kind,
        parent,
        camera,
        light,
      ]),
      [
        ["stand", "group", null, null, null],
        ["camera", "camera", null, "camera", null],
        ["fill", "light", null, null, "fill"],
      ],
    );
    assert.equal(nodes[0]!.transform, stand.transform);
    assert.equal(nodes[1]!.transform, camera.transform);
    assert.equal(nodes[2]!.transform, light.transform);
  });

  test("lowers model bones and prop joints under their placements", () => {
    const actor = { ...createModel(), id: "actor-model" };
    const door = createDoorPropSpec();
    const secondDoor = {
      ...door,
      node: "other-door",
      model: { ...door.model, id: "other-door" },
    };
    const nodes = sceneToNodes({
      scene: scene([
        placed("actor", actor.id),
        placed("front", door.node),
        placed("back", secondDoor.node),
      ]),
      models: { [actor.id]: actor },
      props: { [door.node]: door, [secondDoor.node]: secondDoor },
    });
    const byId = new Map(nodes.map((node) => [node.id, node]));

    assert.equal(byId.get("actor/root")?.parent, "actor");
    assert.equal(byId.get("actor/hips")?.parent, "actor/root");
    for (const side of ["front", "back"]) {
      assert.deepEqual(
        nodes
          .filter(({ id }) => id.startsWith(side + "/"))
          .map(({ id, parent }) => [id, parent]),
        [
          [side + "/root", side],
          [side + "/hinge", side + "/root"],
          [side + "/handleMirror", side + "/root"],
        ],
      );
      assert.equal(
        byId.get(side + "/hinge")?.transform,
        door.articulation!.nodes[1]!.transform,
      );
    }
  });

  test("admits a missing model only with partial models enabled", () => {
    const input = { scene: scene([placed("stand", "ghost")]), props: {} };

    assert.throws(
      () => sceneToNodes(input),
      /scene "hall".*model "ghost".*node "stand".*no such model/,
    );
    const allowed = sceneToNodes({ ...input, allowPartialModels: true });
    assert.deepEqual(allowed.map(({ id }) => id), ["stand"]);
  });

  test("refuses contradictory ownership in partial mode", () => {
    const door = createDoorPropSpec();

    assert.throws(
      () =>
        sceneToNodes({
          scene: scene([placed("front", door.node)]),
          props: { [door.node]: door },
          models: { [door.node]: door.model },
          allowPartialModels: true,
        }),
      /model "door".*node "front".*BOTH the props and models registries/,
    );
  });
});
