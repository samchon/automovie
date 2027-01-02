import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type { IAutoMovieEntity, IAutoMovieLinkBody, IAutoMovieModelProducts, IAutoMovieRigLink } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { modelSource } from "../test/modelSource";
import type { IModelSource } from "./IModelSource";
import { linkParts } from "./linkParts";
import { modelLinks } from "./modelLinks";

const upright = { x: 0, y: 0, z: 0, w: 1 };
const origin = { x: 0, y: 0, z: 0 };

const arm: IAutoMovieModelProducts.IJoint = {
  id: "arm", kind: "hinge", parent: null, parts: ["beam"],
  rest: { translation: { x: 0, y: 1, z: 0 }, rotation: upright, scale: { x: 1, y: 1, z: 1 } },
  axes: [{ channel: "travel", direction: { x: 0, y: 1, z: 0 }, unit: "deg", range: [0, 90] }],
};

function body(link: string, mass: number, x: number, part: string): IAutoMovieLinkBody {
  return {
    link, parts: [part], body: { mass, centerOfMass: { x, y: 0, z: 0 } }, inertia: { x: 0.1, y: 0.2, z: 0.3 },
    shapes: [{ kind: "sphere", id: part, material: "steel", radius: 0.1, transform: { position: origin, rotation: upright } }],
  };
}

function supplied(bodies: IAutoMovieEntity["bodies"]): IModelSource {
  return modelSource({
    joints: [arm],
    unweighed: ["beam", "cap"],
    entity: {
      id: "thing", bodies, sites: [],
      root: { id: "base", frame: { position: origin, rotation: upright } },
    },
  });
}

function read(source: IModelSource): (id: string) => IAutoMovieRigLink {
  const tree = AutoMovieGeometryRigReadingOperations.modelTree(source);
  const links = modelLinks(source, tree, linkParts(source, tree));
  return (id) => links.find((link) => link.id === id)!;
}

describe("The solids of links (mass omitted in pure kinematics)", (): void => {
  test("preserves link solids and omits mass aggregation", (): void => {
    const link = read(supplied([body("arm", 2, 0, "beam"), body("arm", 1, 1.1, "cap")]))("arm");
    assert.equal(link.mass, null);
    assert.deepEqual(link.solids.map((solid) => solid.kind === "sphere" && [solid.id, solid.transform.position.x]), [["beam", 0], ["cap", 0]]);
  });

  test("omits mass on both fixed and jointed links regardless of declared mass inputs", (): void => {
    const still = (given: Partial<IModelSource>): IAutoMovieRigLink => read(modelSource({ fixedParts: ["frame"], ...given }))("root");
    assert.equal(still({ masses: { frame: 2 } }).mass, null);
    assert.equal(still({}).mass, null);
    assert.equal(still({
      masses: { frame: 2 },
      moments: { frame: { mass: 2, centerOfMass: { x: 1, y: 0, z: 0 }, inertia: { x: 1, y: 2, z: 3 }, inertiaRotation: upright } },
    }).mass, null);
  });
});
