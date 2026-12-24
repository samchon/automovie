import assert from "node:assert/strict";

import type { IAutoMovieHumanPreparedSkinMouthPart } from "@automovie/interface";
import { AutoMovieRenderCollisionSource } from "@automovie/render";
import * as THREE from "three";
import { describe, test } from "vitest";

import { seatHumanTeeth } from "./seatHumanTeeth";

const MOUTH: readonly Pick<IAutoMovieHumanPreparedSkinMouthPart, "bone" | "name" | "material">[] = [
  { bone: "head", name: "mouth.teeth.upper", material: "human.enamel" },
  { bone: "head", name: "mouth.gum.upper", material: "human.gingiva" },
  { bone: "jaw", name: "mouth.teeth.lower", material: "human.enamel" },
  { bone: "jaw", name: "mouth.gum.lower", material: "human.gingiva" },
  { bone: "jaw", name: "mouth.tongue", material: "human.tongue" },
];

describe("the seat of the teeth", (): void => {
  test("joins the teeth to the gum of their own jaw and to nothing else", (): void => {
    const object: THREE.Group = new THREE.Group();
    const parts: ReadonlyMap<string, THREE.Object3D> = new Map(MOUTH.map(({ name }): [string, THREE.Object3D] => {
      const part: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry());
      part.name = name;
      object.add(part);
      return [name, part];
    }));
    seatHumanTeeth(MOUTH, { object, parts });
    const body = AutoMovieRenderCollisionSource.jointedBody(object)!;
    assert.deepEqual(body.exclusions.map((pair) => pair.map(({ name }): string => name)), [
      ["mouth.teeth.upper", "mouth.gum.upper"],
      ["mouth.teeth.lower", "mouth.gum.lower"],
    ]);
    assert.equal(body.give, 0);
    assert.ok(body.parts.every(({ name }): boolean => name !== "mouth.tongue"));
  });

  test("refuses a person whose mouth is not drawn", (): void => {
    assert.throws((): void => seatHumanTeeth(MOUTH, { object: new THREE.Group(), parts: new Map() }), /mouth\.teeth\.upper/u);
  });
});
