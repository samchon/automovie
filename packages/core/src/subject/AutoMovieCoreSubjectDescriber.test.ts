import assert from "node:assert/strict";
import { vclose } from "@automovie/config";
import { describe, test } from "vitest";
import type {
  IAutoMovieSceneNode,
  IAutoMovieSubjectArtifact,
  IAutoMovieSubjectBox,
  IAutoMovieSubjectDescription,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { boxModel } from "../internal/test/engine/boxModel";
import { AutoMovieCoreRenderTarget } from "../render/AutoMovieCoreRenderTarget";
import { material } from "../internal/test/engine/material";
import { AutoMovieCoreSubjectDescriber } from "./AutoMovieCoreSubjectDescriber";
import { AutoMovieCoreSubjects } from "./AutoMovieCoreSubjects";

/** A node two metres along +x, stretched twice along x. */
const PLACED: IAutoMovieTransform = {
  translation: { x: 2, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: { x: 2, y: 1, z: 1 },
};

function node(id: string, model: string): IAutoMovieSceneNode {
  return { id, model, transform: PLACED, motion: null, pose: null };
}

/** One two-part unit-box crate, placed once, and one node naming no model. */
function artifact(): IAutoMovieSubjectArtifact {
  return {
    revision: "r1",
    compiled: {
      eventSamples: [],
      scene: {
        id: "yard",
        name: null,
        nodes: [node("crate-1", "crate"), node("ghost-1", "ghost")],
        cameras: [],
        lights: [],
      },
      motions: [],
      shot: {
        id: "shot",
        name: null,
        scene: "yard",
        camera: "cam",
        cameraMotion: null,
        performances: [],
        objectMotions: [],
        duration: 1,
      },
      models: [
        boxModel({ id: "crate", parts: 2, materials: [material("oak"), material("pine")] }),
      ],
      formations: [],
      instanceSets: [],
      formationMotions: [],
      formationSlotMotions: [],
      effects: [],
    },
  };
}

function v(x: number, y: number, z: number): IAutoMovieVector3 {
  return { x, y, z };
}

function box(content: IAutoMovieSubjectBox | null, min: IAutoMovieVector3, max: IAutoMovieVector3): boolean {
  return content !== null && vclose(content.min, min, 1e-12) && vclose(content.max, max, 1e-12);
}

const PROTOTYPE: string = AutoMovieCoreSubjects.address("prototype", "crate");
const ELEMENT: string = AutoMovieCoreSubjects.address("element", "crate-1");
const PARTS: string[] = ["crate-part-0", "crate-part-1"];

describe("AutoMovieCoreSubjectDescriber", () => {
  test("describes a prototype and its parts in model space", () => {
    const describer = new AutoMovieCoreSubjectDescriber(artifact());
    const prototype: IAutoMovieSubjectDescription = describer.describe(PROTOTYPE);
    assert.equal(prototype.kind, "prototype");
    assert.equal(prototype.semanticKind, "object", "a model without a skeleton is an object");
    assert.equal(prototype.revision, "r1");
    assert.equal(prototype.bounds.coordinateSpace, "model");
    assert.ok(box(prototype.bounds.content, v(-0.5, -0.5, -0.5), v(0.5, 0.5, 0.5)));
    assert.deepEqual(prototype.materials.map((entry) => entry.id), ["oak", "pine"]);
    assert.deepEqual(
      prototype.members,
      AutoMovieCoreSubjects.memberSummary(
        PARTS.map((part: string): string => AutoMovieCoreSubjects.address("prototype-part", "crate", part)),
        0,
      ),
    );

    const part: IAutoMovieSubjectDescription = describer.describe(
      AutoMovieCoreSubjects.address("prototype-part", "crate", "crate-part-1"),
    );
    assert.equal(part.kind, "part");
    assert.equal(part.semanticKind, "primitive");
    assert.equal(part.owner, PROTOTYPE);
    assert.deepEqual(part.materials.map((entry) => entry.id), ["pine"], "a part carries only its own material");
    assert.equal(part.members.total, 0);
  });

  test("places an element and its parts in world space through the node's transform", () => {
    const describer = new AutoMovieCoreSubjectDescriber(artifact());
    const element: IAutoMovieSubjectDescription = describer.describe(ELEMENT);
    assert.equal(element.kind, "element");
    assert.equal(element.semanticKind, "scene-node");
    assert.equal(element.prototype, PROTOTYPE);
    assert.equal(element.placement, ELEMENT);
    assert.equal(element.bounds.coordinateSpace, "world");
    // x in [-0.5, 0.5] scaled by 2 and moved by 2 is [1, 3].
    assert.ok(box(element.bounds.content, v(1, -0.5, -0.5), v(3, 0.5, 0.5)));
    assert.deepEqual(element.transform, PLACED);
    assert.notEqual(element.transform, PLACED, "the transform is a copy");
    assert.deepEqual(
      element.members.items,
      AutoMovieCoreSubjects.memberSummary(
        PARTS.map((part: string): string => AutoMovieCoreSubjects.address("element-part", "crate-1", part)),
        0,
      ).items,
    );

    const part: IAutoMovieSubjectDescription = describer.describe(
      AutoMovieCoreSubjects.address("element-part", "crate-1", "crate-part-0"),
    );
    assert.equal(part.owner, ELEMENT);
    assert.equal(part.prototype, AutoMovieCoreSubjects.address("prototype-part", "crate", "crate-part-0"));
    assert.ok(box(part.bounds.content, v(1, -0.5, -0.5), v(3, 0.5, 0.5)));
    assert.deepEqual(part.materials.map((entry) => entry.id), ["oak"]);
  });

  test("describes a node whose model is not compiled without inventing geometry", () => {
    const ghost: IAutoMovieSubjectDescription = new AutoMovieCoreSubjectDescriber(artifact()).describe(
      AutoMovieCoreSubjects.address("element", "ghost-1"),
    );
    assert.equal(ghost.bounds.content, null);
    assert.deepEqual(ghost.materials, []);
    assert.equal(ghost.name, null);
    assert.equal(ghost.members.total, 0);
  });

  test("refuses an address no compiled subject has", () => {
    assert.throws(
      () => new AutoMovieCoreSubjectDescriber(artifact()).describe("element:nowhere"),
      /^Error: Compiled subject "element:nowhere" does not exist\.$/,
    );
  });

  test("lists every subject once in render-id order, each as describe reads it", () => {
    const describer = new AutoMovieCoreSubjectDescriber(artifact());
    const inventory: IAutoMovieSubjectDescription[] = describer.inventory();
    const ids: string[] = inventory.map((entry) => entry.id);
    // One prototype, two prototype parts and two elements.
    assert.equal(ids.length, 5);
    assert.equal(new Set(ids).size, 5);
    for (const entry of inventory) assert.deepEqual(entry, describer.describe(entry.id), entry.id);
    assert.deepEqual(ids, [...ids].sort(AutoMovieCoreRenderTarget.compareAutoMovieRenderIds));
  });
});
