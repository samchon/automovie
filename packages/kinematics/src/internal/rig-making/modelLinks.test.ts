import { nclose } from "@automovie/config";
import { AutoMovieGeometryRigidTransform, AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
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

/** An arm on a base, whose bodies state their mass themselves. */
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

describe("The mass and the solids of the links", (): void => {
  test("two bodies of one link are one mass", (): void => {
    const link = read(supplied([body("arm", 2, 0, "beam"), body("arm", 1, 1.1, "cap")]))("arm");
    assert.ok(link.mass !== null);
    assert.equal(link.mass.mass, 3);
    assert.ok(nclose(link.mass.centre.x, 1.1 / 3, 0.001) && nclose(link.mass.centre.y, 0, 0.001));
    // The two centres lie 1.1 m apart, so their reduced mass of 2/3 kg adds to the turn about Y.
    assert.ok(nclose(link.mass.moments.y, 0.4 + (2 / 3) * 1.21, 0.001) && nclose(link.mass.moments.x, 0.2, 0.001));
    assert.deepEqual(link.solids.map((solid) => solid.kind === "sphere" && [solid.id, solid.transform.position.x]), [["beam", 0], ["cap", 0]]);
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
    const { entity } = supplied([{ ...body("arm", 2, 0, "beam"), parts: ["beam", "lid"] }]);
    const summed = { entity, joints: [joint], masses: { beam: 2 }, moments: { beam: known } };
    assert.equal(read(modelSource({ ...summed, unweighed: ["lid"] }))("arm").mass, null);
    assert.equal(read(modelSource(summed))("arm").mass?.mass, 2);
    const unknown: IAutoMovieLinkBody = { link: "arm", parts: ["beam"], shapes: [], body: null };
    assert.equal(read(supplied([unknown]))("arm").mass, null);
  });

  test("the frame of a link is turned round once, however many parts ride it", (): void => {
    const mass = { mass: 1, centerOfMass: origin, inertia: { x: 1, y: 2, z: 3 }, inertiaRotation: upright };
    for (const links of [1, 2])
      for (const count of [20, 40]) {
        const parts: readonly string[] = Array.from({ length: links * count }, (_, i) => `part${i}`);
        const riding = (link: number): readonly string[] => parts.slice(link * count, (link + 1) * count);
        const source = modelSource({
          fixedParts: [...riding(0)],
          joints: links === 1 ? [] : [{ ...arm, parts: [...riding(1)] }],
          masses: Object.fromEntries(parts.map((part) => [part, 1])),
          moments: Object.fromEntries(parts.map((part, i) => [part, { ...mass, centerOfMass: { x: i % count, y: 0, z: 0 } }])),
          solids: Object.fromEntries(parts.map((part) => [part, body("root", 1, 0, part).shapes])),
        });
        const tree = AutoMovieGeometryRigReadingOperations.modelTree(source);
        // Turning a frame round reads its attitude, so this counts every turn of it.
        const turned = new Map<string, number>();
        const frames = new Map([...tree.frames].map(([id, { position, rotation }]) => [id, {
          position,
          get rotation() {
            turned.set(id, (turned.get(id) ?? 0) + 1);
            return rotation;
          },
        }]));
        const watched = { ...tree, frames };
        const ids: readonly string[] = links === 1 ? ["root"] : ["root", "arm"];
        AutoMovieGeometryRigidTransform.inverse(frames.get("root")!);
        const once: number = turned.get("root")!;
        assert.ok(once > 0);
        turned.clear();
        const found = modelLinks(source, watched, linkParts(source, watched));
        assert.deepEqual(turned, new Map(ids.map((id) => [id, once])));
        for (const [index, id] of ids.entries()) {
          const link = found.find((one) => one.id === id)!;
          assert.deepEqual(link.solids.map((solid) => solid.id), riding(index));
          assert.deepEqual([link.mass?.mass, link.mass?.centre.x], [count, (count - 1) / 2]);
        }
      }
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

  test("two nonempty fill rows turn into the arm frame before their inertia is combined", (): void => {
    const rotation = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };
    const link = read(modelSource({
      joints: [{ ...arm, rest: { ...arm.rest, rotation } }],
      statedRig: { channels: [{ id: "add", unit: "share", range: null, rest: 0.5 }] },
      fills: [{
        part: "beam", share: 0.5, channels: [{ id: "add", factor: 0.5 }],
        rows: [
          { share: 0, mass: { mass: 0, centerOfMass: origin, inertia: origin, inertiaRotation: upright } },
          { share: 0.5, mass: {
            mass: 2, centerOfMass: { x: 0, y: 1, z: 0 }, inertia: { x: 1, y: 2, z: 2 }, inertiaRotation: upright,
          } },
          { share: 1, mass: {
            mass: 4, centerOfMass: { x: 3, y: 1, z: 0 }, inertia: { x: 3, y: 4, z: 5 }, inertiaRotation: upright,
          } },
        ],
      }],
    }))("arm");
    // At three quarters the rows contribute 1 and 2 kg, 3 m apart along local Z.
    // The shift adds 1 * 2² + 2 * 1² to both transverse moments.
    assert.ok(link.mass && link.mass.mass === 3);
    const { centre, moments } = link.mass;
    assert.ok(nclose(centre.x, 0, 1e-12) && nclose(centre.y, 0, 1e-12) && nclose(centre.z, 2, 1e-12));
    assert.ok(nclose(moments.x, 9.5, 1e-12) && nclose(moments.y, 9, 1e-12) && nclose(moments.z, 2, 1e-12));
    const full = link.contents?.[0]?.rows[2]?.mass;
    assert.ok(full && full.mass === 4 && nclose(full.centre.z, 3, 1e-12) && nclose(full.moments.x, 5, 1e-12));
  });
});
