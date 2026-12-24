import { nclose } from "@automovie/config";
import type { IAutoMovieEntity, IAutoMovieLinkBody, IAutoMovieModelProducts, IAutoMovieRigLink } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { modelSource } from "../test/modelSource";
import type { IModelSource } from "./IModelSource";
import { modelLinks } from "./modelLinks";
import { modelTree } from "./modelTree";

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

/** An arm on a base with a cap that is fixed 1 m along it. */
function supplied(bodies: IAutoMovieEntity["bodies"]): IModelSource {
  const rest = { translation: { x: 1, y: 0, z: 0 }, rotation: upright, scale: { x: 1, y: 1, z: 1 } };
  return modelSource({
    joints: [arm],
    unweighed: ["beam", "cap"],
    entity: {
      id: "thing", bodies, sites: [], effectors: [],
      rig: { id: "thing", bones: [
        { bone: "base", parent: null, rest: { ...rest, translation: origin }, joint: { type: "fixed" } },
        { bone: "arm", parent: "base", rest: arm.rest, joint: {
          type: "revolute", axis: { x: 0, y: 1, z: 0 }, limit: { type: "range", min: 0, max: 90 },
        } },
        { bone: "cap", parent: "arm", rest, joint: { type: "fixed" } },
      ] },
    },
    restLinks: {
      base: { position: origin, rotation: upright },
      arm: { position: { x: 0, y: 1, z: 0 }, rotation: upright },
      cap: { position: { x: 1, y: 1, z: 0 }, rotation: upright },
    },
  });
}

function read(source: IModelSource): (id: string) => IAutoMovieRigLink {
  const links = modelLinks(source, modelTree(source));
  return (id) => links.find((link) => link.id === id)!;
}

describe("The mass and the solids of the links", (): void => {
  test("a link that is held fixed gives its matter to the one that carries it", (): void => {
    const link = read(supplied([body("arm", 2, 0, "beam"), body("cap", 1, 0.1, "cap")]))("arm");
    assert.ok(link.mass !== null);
    assert.equal(link.mass.mass, 3);
    assert.ok(nclose(link.mass.centre.x, 1.1 / 3, 0.001) && nclose(link.mass.centre.y, 0, 0.001));
    // The two centres lie 1.1 m apart, so their reduced mass of 2/3 kg adds to the turn about Y.
    assert.ok(nclose(link.mass.moments.y, 0.4 + (2 / 3) * 1.21, 0.001) && nclose(link.mass.moments.x, 0.2, 0.001));
    assert.deepEqual(link.solids.map((solid) => solid.kind === "sphere" && [solid.id, solid.transform.position.x]), [["beam", 0], ["cap", 1]]);
  });

  test("a body without a measured inertia and parts without a body leave the mass unknown", (): void => {
    const light = { ...body("arm", 2, 0, "beam"), inertia: undefined } as IAutoMovieLinkBody;
    assert.equal(read(supplied([light]))("arm").mass, null);
    assert.equal(read(supplied([]))("arm").mass, null);
    assert.equal(read(supplied([]))("base").mass?.mass, 0);
  });

  test("a mass without a place or a part without a mass is unknown, and a stated 0 is not", (): void => {
    const still = (given: Partial<IModelSource>): IAutoMovieRigLink => read(modelSource({ fixedParts: ["frame"], ...given }))("root");
    assert.equal(still({ masses: { frame: 2 } }).mass, null);
    assert.equal(still({ unweighed: ["frame"] }).mass, null);
    // A part that is only drawn has no matter.
    assert.equal(still({}).mass?.mass, 0);
    assert.equal(still({ masses: { frame: 0 } }).mass?.mass, 0);
    const known = still({
      masses: { frame: 2 },
      moments: { frame: { mass: 2, centerOfMass: { x: 1, y: 0, z: 0 }, inertia: { x: 1, y: 2, z: 3 }, inertiaRotation: upright } },
    });
    assert.deepEqual([known.mass?.mass, known.mass?.centre.x], [2, 1]);
  });

  test("one part without a mass leaves the mass of its whole link unknown, and of no other", (): void => {
    const known = { mass: 2, centerOfMass: origin, inertia: { x: 1, y: 2, z: 3 }, inertiaRotation: upright };
    const given: Partial<IModelSource> = { fixedParts: ["frame"], masses: { beam: 2, frame: 2 }, moments: { beam: known, frame: known } };
    const joint = { ...arm, parts: ["beam", "lid"] };
    const loose = read(modelSource({ ...given, joints: [joint], unweighed: ["lid"] }));
    assert.deepEqual([loose("arm").mass, loose("root").mass?.mass], [null, 2]);
    // The body of an entity is the sum of its parts where they have masses of their own.
    const { entity, restLinks } = supplied([{ ...body("arm", 2, 0, "beam"), parts: ["beam", "lid"] }]);
    const summed = { entity, restLinks, joints: [joint], masses: { beam: 2 }, moments: { beam: known } };
    assert.equal(read(modelSource({ ...summed, unweighed: ["lid"] }))("arm").mass, null);
    assert.equal(read(modelSource(summed))("arm").mass?.mass, 2);
    const unknown: IAutoMovieLinkBody = { link: "arm", parts: ["beam"], shapes: [], body: null };
    assert.equal(read(supplied([unknown]))("arm").mass, null);
  });

  test("what lies in a room goes with its link, as full as at rest", (): void => {
    const still = { inertia: origin, inertiaRotation: upright };
    const source: IModelSource = modelSource({
      joints: [arm],
      fills: [{
        part: "beam", share: 0.25, channels: [{ id: "filling", factor: 0.5 }],
        rows: [
          { share: 0, mass: { mass: 0, centerOfMass: origin, ...still } },
          { share: 1, mass: { mass: 4, centerOfMass: { x: 0, y: 1.5, z: 0 }, ...still } },
        ],
      }],
      statedRig: { channels: [{ id: "filling", unit: "share", range: null, rest: 0.5 }] },
    });
    const link = read(source)("arm");
    assert.equal(link.mass?.mass, 2);
    assert.deepEqual(link.mass?.centre, { x: 0, y: 0.5, z: 0 });
    assert.equal(link.contents?.length, 1);
    assert.equal(link.contents?.[0]?.rows[1]?.mass.mass, 4);
    assert.equal(read(source)("root")?.contents, undefined);
  });
});
