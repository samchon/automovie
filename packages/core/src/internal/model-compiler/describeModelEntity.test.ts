import { vclose } from "@automovie/config";
import type {
  IAutoMovieEntity,
  IAutoMovieModelDeclaration,
  IAutoMovieModelJoint,
  IAutoMovieMotionPose,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { prepareEntity } from "../entity-preparation/prepareEntity";
import { prepareFromEuler } from "../rotation/quaternion/prepareFromEuler";
import { compileModelDeclaration } from "./compileModelDeclaration";

const LATERAL = { x: 1, y: 0, z: 0 } as const;

/** A table-high body on one leg of two bars, 0.4 m each, with a lamp on a hinge. */
function declare(
  changes: Partial<IAutoMovieModelDeclaration> = {},
): IAutoMovieModelDeclaration {
  return {
    name: "walker",
    dimensions: {
      family: "walker",
      values: {},
      choices: {},
      bands: {},
      figures: {},
      units: {},
    },
    parts: [
      {
        id: "trunk",
        shape: { type: "box", width: 0.3, height: 0.2, depth: 0.6 },
        share: 6,
      },
      {
        id: "thigh",
        shape: {
          type: "strut",
          radius: 0.05,
          from: { part: null, offset: { y: 0.8 } },
          to: { part: null, offset: { y: 0.4 } },
        },
        share: 3,
      },
      {
        id: "shank",
        shape: {
          type: "strut",
          radius: 0.05,
          from: { part: "thigh", align: { y: "max" } },
          to: { part: null },
        },
        share: 1,
      },
      {
        id: "lamp",
        shape: { type: "box", width: 0.1, height: 0.1, depth: 0.1 },
        share: 0,
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { y: 0.8 } },
        child: { part: "trunk", align: { y: "min" } },
      },
      {
        parent: { part: "shank", axes: "model", offset: { z: 0.1 } },
        child: { part: "lamp" },
      },
    ],
    joints: [
      {
        id: "hip",
        kind: "ball",
        at: { part: "thigh", align: { y: "min" } },
        lateral: LATERAL,
        flexion: { min: -100, max: 30 },
        carries: ["thigh"],
        rides: null,
      },
      {
        id: "knee",
        kind: "ball",
        at: { part: "thigh", align: { y: "max" } },
        lateral: LATERAL,
        carries: ["shank"],
      },
      {
        id: "shade",
        kind: "hinge",
        at: { part: "shank" },
        travel: 90,
        carries: ["lamp"],
      },
    ],
    sites: [
      {
        id: "hook",
        kind: "hook",
        at: { part: "lamp", align: { y: "max" } },
      },
    ],
    entity: {
      root: "trunk",
      effectors: [
        {
          id: "foot",
          kind: "foot",
          at: {
            part: "shank",
            align: { y: "max" },
            axes: "model",
            facing: { out: { x: 0, y: -1, z: 0 }, along: { x: -1, y: 0, z: 0 } },
          },
          chain: ["hip", "knee"],
        },
      ],
    },
    physics: { mass: 10, material: "skin" },
    ...changes,
  };
}

function compile(changes?: Partial<IAutoMovieModelDeclaration>) {
  const result = compileModelDeclaration(declare(changes));
  assert.deepEqual(result.success ? [] : result.errors, []);
  if (!result.success) throw new Error("refused");
  return result.value.model;
}

function pose(
  entity: IAutoMovieEntity,
  links: IAutoMovieMotionPose["links"],
): IAutoMovieEntity.IPosed {
  return prepareEntity(entity).pose({
    root: {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
    links,
    travels: {},
  });
}

function refuse(joints: readonly IAutoMovieModelJoint[]): string[] {
  const result = compileModelDeclaration(declare({ joints }));
  assert.equal(result.success, false);
  return result.success ? [] : result.errors.map(({ reason }) => reason);
}

function expectPoint(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  assert.ok(
    vclose(actual, expected, 1e-9),
    `${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`,
  );
}

const [HIP, KNEE] = declare().joints!;

describe("describeModelEntity", () => {
  it("leaves a model of plain parts without an entity", () => {
    const model = compile({ joints: [], entity: undefined! });
    assert.equal(model.entity, null);
  });

  it("stands every effector and site where the model has it at rest", () => {
    const { entity } = compile();
    const rest = pose(entity!, {});
    expectPoint(rest.effectors["foot"]!.position, { x: 0, y: 0, z: 0 });
    expectPoint(rest.links["knee"]!.position, { x: 0, y: 0.4, z: 0 });
    expectPoint(rest.links["trunk"]!.position, { x: 0, y: 0.9, z: 0 });
    expectPoint(rest.sites["hook"]!.position, { x: 0, y: 0.25, z: 0.1 });
  });

  it("swings the foot about the lateral axis of the hip", () => {
    const { entity } = compile();
    const turned = pose(entity!, {
      hip: prepareFromEuler()({ x: -90, y: 0, z: 0, order: "XYZ" }),
    });
    // The bone points down, so its own X is the model's and the leg swings level.
    expectPoint(turned.links["hip"]!.position, { x: 0, y: 0.8, z: 0 });
    assert.ok(Math.abs(turned.effectors["foot"]!.position.y - 0.8) < 1e-9);
    assert.ok(Math.abs(turned.effectors["foot"]!.position.z) > 0.8 - 1e-9);
  });

  it("refuses a turn beyond a declared range and no turn of a free joint", () => {
    const { entity } = compile();
    const over = prepareFromEuler()({ x: 45, y: 0, z: 0, order: "XYZ" });
    assert.throws(() => pose(entity!, { hip: over }));
    pose(entity!, { knee: over });
  });

  it("gives every link the mass and centre of the parts it carries", () => {
    const { entity } = compile();
    const masses = Object.fromEntries(
      entity!.bodies.map(({ link, body }) => [link, body.mass]),
    );
    assert.deepEqual(masses, { trunk: 6, hip: 3, knee: 1, shade: 0 });
    const hip = entity!.bodies.find(({ link }) => link === "hip")!;
    // Half the bar's length along its own +Y from the joint.
    expectPoint(hip.body.centerOfMass!, { x: 0, y: 0.2, z: 0 });
  });

  it("hangs a hinge and its site on the ball joint that carries its part", () => {
    const model = compile();
    const bones = new Map(
      model.entity!.rig.bones.map(({ bone, parent }) => [bone, parent]),
    );
    assert.equal(bones.get("shade"), "knee");
    assert.equal(bones.get("knee"), "hip");
    assert.equal(bones.get("hip"), "trunk");
    assert.deepEqual(
      model.affordances.map(({ id, rides }) => [id, rides]),
      [
        ["shade", undefined],
        ["hook", "shade"],
      ],
    );
  });

  it("keeps a site and a ball joint of one name apart, each on its own carrier", () => {
    const declared = declare();
    const model = compile({
      sites: [
        ...declared.sites!,
        { id: "hip", kind: "hook", at: { part: "lamp", align: { y: "min" } } },
        { id: "knee", kind: "hook", at: { part: "shank", align: { y: "max" } } },
        { id: "tag", kind: "hook", at: { part: null, contact: "hip" } },
      ],
    });
    const bones = new Map(
      model.entity!.rig.bones.map(({ bone, parent }) => [bone, parent]),
    );
    assert.equal(bones.get("hip"), "trunk");
    assert.equal(bones.get("knee"), "hip");
    const links = new Map(
      model.entity!.sites.map(({ id, link }) => [id, link]),
    );
    // The site rides the hinge that carries its part, not the ball of its name.
    assert.equal(links.get("hip"), "shade");
    assert.equal(links.get("knee"), "knee");
    // A contact names the site, so the tag stands at the lamp's foot.
    const rest = pose(model.entity!, {});
    expectPoint(rest.sites["hip"]!.position, { x: 0, y: 0.15, z: 0.1 });
    expectPoint(rest.sites["tag"]!.position, rest.sites["hip"]!.position);
    expectPoint(rest.sites["knee"]!.position, { x: 0, y: 0, z: 0 });
    expectPoint(rest.links["knee"]!.position, { x: 0, y: 0.4, z: 0 });

    const clash = compileModelDeclaration(
      declare({
        sites: [{ id: "shade", kind: "hook", at: { part: "lamp" } }],
      }),
    );
    assert.equal(clash.success, false);
    assert.deepEqual(
      clash.success ? [] : clash.errors.map(({ reason }) => reason),
      ['two entries are named "shade"'],
    );
  });

  it("keeps the ball joints of a nested model under its id", () => {
    const { entity } = compile({
      parts: [
        {
          id: "pet",
          shape: { type: "assembly", model: declare({ entity: undefined! }) },
        },
      ],
      connections: [{ parent: { part: null, offset: { y: 1 } }, child: { part: "pet" } }],
      joints: [],
      sites: [],
      entity: undefined!,
      physics: { mass: 0, material: "skin" },
    });
    const rest = pose(entity!, {});
    expectPoint(rest.links["pet/knee"]!.position, { x: 0, y: 1.4, z: 0 });
  });

  it("refuses ball joints that ride nothing known, themselves or their own bone", () => {
    assert.match(
      refuse([{ ...HIP!, rides: "tail" }, KNEE!])[0]!,
      /rides "tail", which is no joint/,
    );
    assert.match(
      refuse([
        { ...HIP!, rides: "knee" },
        { ...KNEE!, rides: "hip" },
      ])[0]!,
      /rides itself/,
    );
    assert.match(
      refuse([
        { ...(HIP as IAutoMovieModelJoint & { kind: "ball" }), lateral: { x: 0, y: 1, z: 0 } },
      ])[0]!,
      /independent directions/,
    );
  });

  it("refuses an effector whose chain does not end at its joint", () => {
    const declared = declare();
    const result = compileModelDeclaration({
      ...declared,
      entity: {
        ...declared.entity!,
        effectors: [{ ...declared.entity!.effectors[0]!, chain: ["hip"] }],
      },
    });
    assert.equal(result.success, false);
  });
});
