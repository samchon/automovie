import type {
  IAutoMovieArticulatedRig,
  IAutoMovieEntity,
  IAutoMovieJoint,
  IAutoMovieMotionPose,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineEntity } from "../index";

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

describe("AutoMovieEngineEntity.prepare", () => {
  test("indexes each authored name in one pass and keeps later poses off the authored sheet", () => {
    const count = 32;
    let namesRead = 0;
    const bones = Array.from({ length: count }, (_, index) => ({
      ...bone(`link-${index}`, index === 0 ? null : "link-0", index),
      get bone(): string {
        ++namesRead;
        return `link-${index}`;
      },
    })).reverse();
    const authored = entity(bones);
    const prepared = AutoMovieEngineEntity.prepare(authored);
    const admissionReads: number = namesRead;
    assert.equal(admissionReads, count, "read " + admissionReads + " names");
    authored.rig.bones.length = 0;
    for (const x of [10, 0, -1, 10]) {
      const displayed = prepared.pose(pose(x));
      assert.deepEqual(displayed.links["link-31"]!.position, {
        x: x + 31,
        y: 0,
        z: 0,
      });
    }
    assert.equal(namesRead, admissionReads);
  });

  test("resolves prototype-like names in parent-first slots and preserves absent-name refusals", () => {
    const slide: IAutoMovieJoint = {
      type: "prismatic",
      axis: { x: 1, y: 0, z: 0 },
      limit: { type: "range", min: 0, max: 4 },
    };
    const pivot: IAutoMovieJoint = {
      type: "spherical",
      axes: {
        flexion: { x: 1, y: 0, z: 0 },
        abduction: { x: 0, y: 0, z: 1 },
        twist: { x: 0, y: 1, z: 0 },
      },
      limit: { type: "free" },
    };
    const child = bone("toString", "constructor", 1, slide);
    const parent = bone("constructor", null, 0, pivot);
    const shuffled = AutoMovieEngineEntity.prepare(entity([child, parent]));
    const ordered = AutoMovieEngineEntity.prepare(entity([parent, child]));
    const posed: IAutoMovieMotionPose = {
      ...pose(10),
      links: { constructor: IDENTITY },
      travels: { toString: 2 },
    };
    const displayed = shuffled.pose(posed);
    assert.deepEqual(displayed, ordered.pose(posed));
    assert.deepEqual(Object.keys(displayed.links), ["constructor", "toString"]);
    assert.deepEqual(displayed.links[child.bone]!.position, { x: 13, y: 0, z: 0 });
    assert.throws(
      () =>
        shuffled.pose({
          ...posed,
          links: { hasOwnProperty: IDENTITY },
          travels: { missing: 1 },
        }),
      { name: "RangeError", message: "No spherical link hasOwnProperty to rotate" },
    );
    assert.throws(
      () => shuffled.pose({ ...posed, travels: { hasOwnProperty: 1 } }),
      { name: "RangeError", message: "No one-axis articulated bone hasOwnProperty" },
    );
    assert.throws(
      () => AutoMovieEngineEntity.prepare(entity([child, parent, { ...child }])),
      { name: "RangeError", message: "Articulated bone names must be unique" },
    );
  });

  test("reports an unknown link before a repeat and a repeat before another defect", () => {
    const root = bone("constructor", null, 0);
    const authored = entity([root]);
    const body = {
      link: root.bone,
      body: { mass: 1, centerOfMass: null },
      shapes: [],
      parts: ["toString"],
    };
    const site = {
      id: "toString",
      link: root.bone,
      affordance: { id: "toString", kind: "handle", frame: root.rest, extent: null },
    } as const;
    authored.bodies = [body, { ...body }];
    authored.sites = [{ ...site, link: "missing" }];
    assert.throws(() => AutoMovieEngineEntity.prepare(authored), {
      name: "RangeError",
      message: "Link constructor has two bodies",
    });

    authored.bodies.pop();
    authored.sites.unshift(site);
    assert.throws(() => AutoMovieEngineEntity.prepare(authored), {
      name: "RangeError",
      message: "Site toString names no link missing",
    });

    authored.sites[1] = {
      ...site,
      affordance: { ...site.affordance, id: "different" },
    };
    assert.throws(() => AutoMovieEngineEntity.prepare(authored), {
      name: "RangeError",
      message: "Site toString repeats",
    });
  });

  test("checks an effector chain against the admitted rig, not a row replaced after admission", () => {
    const root = bone("root", null, 0);
    const tip = bone("tip", root.bone, 1);
    const side = bone("side", root.bone, 2);
    const foot = (
      link: string,
      chain: string[],
    ): IAutoMovieEntity["effectors"][number] => ({
      id: "foot",
      kind: "foot",
      link,
      contact: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
      chain,
    });
    for (const replacement of [
      { ...tip, bone: "renamed" },
      { ...tip, parent: null },
    ]) {
      const authored: IAutoMovieEntity = {
        ...entity([root, tip]),
        get effectors(): IAutoMovieEntity["effectors"] {
          this.rig.bones[1] = replacement;
          return [foot(tip.bone, [root.bone, tip.bone])];
        },
      };
      const prepared = AutoMovieEngineEntity.prepare(authored);
      assert.deepEqual(prepared.pose(pose(10)).links[tip.bone]!.position, {
        x: 11,
        y: 0,
        z: 0,
      });
    }
    for (const [effector, message] of [
      [foot("missing", []), "Effector foot names no link missing"],
      [foot(tip.bone, [side.bone, tip.bone]), "Effector foot's chain breaks at tip"],
    ] as const) {
      assert.throws(
        () =>
          AutoMovieEngineEntity.prepare({
            ...entity([root, tip, side]),
            effectors: [effector],
          }),
        { name: "RangeError", message },
      );
    }
  });
});

function entity(bones: IAutoMovieArticulatedRig.IBone[]): IAutoMovieEntity {
  return {
    id: "entity",
    profile: null,
    rig: { id: "rig", bones },
    bodies: [],
    sites: [],
    slots: [],
    effectors: [],
  };
}

function bone(
  name: string,
  parent: string | null,
  x: number,
  joint: IAutoMovieJoint = { type: "fixed" },
): IAutoMovieArticulatedRig.IBone {
  return {
    bone: name,
    parent,
    joint,
    rest: {
      translation: { x, y: 0, z: 0 },
      rotation: IDENTITY,
      scale: { x: 1, y: 1, z: 1 },
    },
  };
}

function pose(x: number): IAutoMovieMotionPose {
  return {
    root: { position: { x, y: 0, z: 0 }, rotation: IDENTITY },
    links: {},
    travels: {},
  };
}
