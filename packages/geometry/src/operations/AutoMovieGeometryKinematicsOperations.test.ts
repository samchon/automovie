import { AutoMovieGeometryQuaternion } from "../math/algebra/AutoMovieGeometryQuaternion";
import assert from "node:assert/strict";
import { vclose } from "@automovie/config";
import type { IAutoMovieAffordance, IAutoMovieArticulatedRig, IAutoMovieEntity, IAutoMovieJoint, IAutoMovieMotionPose, IAutoMovieQuaternion, IAutoMovieRigidTransform, IAutoMovieTransform, IAutoMovieVector3 } from "@automovie/interface";
import { describe, test } from "vitest";

import { prepareEntity } from "../internal/entity-preparation/prepareEntity";

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

describe("prepareEntity", () => {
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
    const prepared = prepareEntity(authored);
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
    const shuffled = prepareEntity(entity([child, parent]));
    const ordered = prepareEntity(entity([parent, child]));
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
      () => prepareEntity(entity([child, parent, { ...child }])),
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
    assert.throws(() => prepareEntity(authored), {
      name: "RangeError",
      message: "Link constructor has two bodies",
    });

    authored.bodies.pop();
    authored.sites.unshift(site);
    assert.throws(() => prepareEntity(authored), {
      name: "RangeError",
      message: "Site toString names no link missing",
    });

    authored.sites[1] = {
      ...site,
      affordance: { ...site.affordance, id: "different" },
    };
    assert.throws(() => prepareEntity(authored), {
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
      const prepared = prepareEntity(authored);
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
          prepareEntity({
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

describe("Entity preparation scoped link reads", (): void => {
  type Link = "trunk" | "shoulder" | "arm" | "hand" | "tail";

  function entity(): IAutoMovieEntity<Link, never> {
    const at = (x: number, y: number, z: number): IAutoMovieTransform => ({
      translation: { x, y, z },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    });
    return {
      id: "scoped",
      profile: null,
      rig: {
        id: "scoped",
        bones: [
          {
            bone: "trunk",
            parent: null,
            rest: at(0, 0, 0),
            joint: { type: "fixed" },
          },
          {
            bone: "shoulder",
            parent: "trunk",
            rest: at(0, 1, 0),
            joint: {
              type: "spherical",
              axes: {
                flexion: { x: 0, y: 0, z: 1 },
                abduction: { x: 1, y: 0, z: 0 },
                twist: { x: 0, y: 1, z: 0 },
              },
              limit: { type: "free" },
            },
          },
          {
            bone: "arm",
            parent: "shoulder",
            rest: at(0, 0.5, 0),
            joint: {
              type: "revolute",
              axis: { x: 0, y: 0, z: 1 },
              limit: { type: "range", min: -180, max: 180 },
            },
          },
          {
            bone: "hand",
            parent: "arm",
            rest: at(0, 0.3, 0),
            joint: { type: "fixed" },
          },
          {
            bone: "tail",
            parent: "trunk",
            rest: at(0, 0, -0.4),
            joint: {
              type: "revolute",
              axis: { x: 1, y: 0, z: 0 },
              limit: { type: "range", min: 0, max: 90 },
            },
          },
        ],
      },
      bodies: [],
      sites: [],
      effectors: [],
    };
  }

  /**
   * An entity's scoped read gives some links' frames, each the one its whole pose
   * gives, without composing the rest.
   *
   * Fixture: a fixed trunk; a spherical shoulder 1 m up the trunk; an arm turning
   * about +Z 0.5 m along the shoulder; a hand 0.3 m along the arm; and a tail
   * turning about +X 0.4 m behind the trunk, limited to 0-90 degrees.
   *
   * Scenarios:
   *
   * 1. With the shoulder turned 30 degrees and the arm and tail at 40 degrees,
   *    reading the hand composes the hand, the arm, the shoulder and the trunk,
   *    and not the tail; each frame equals the whole pose's, component for
   *    component.
   * 2. The hand's position is the closed-form chain: the trunk's 1 m, then the
   *    shoulder's 0.5 m and the arm's 0.3 m turned 30 + 40 degrees about +Z.
   * 3. The same prepared read at another pose gives that pose's frames, and
   *    preparing a read of a link the rig lacks is refused.
   * 4. A tail travel outside its limit is refused by a read that does not compose
   *    the tail, as by the whole pose: every travel is resolved before any
   *    frame.
   */
  test("an entity's scoped read gives some links' frames, each the one its whole pose gives, without composing the rest", (): void => {
    const prepared: IAutoMovieEntity.IPrepared<Link, never> =
      prepareEntity(entity());
    const scoped: ReturnType<NonNullable<typeof prepared.links>> =
      prepared.links!(["hand"]);

    // 1.
    const at: IAutoMovieMotionPose<Link> = pose(30, 40, 40);
    const whole: Readonly<Record<Link, IAutoMovieRigidTransform>> =
      prepared.pose(at).links;
    const read: Readonly<Partial<Record<Link, IAutoMovieRigidTransform>>> =
      scoped(at);
    assert.deepEqual(Object.keys(read).sort((a: string, b: string): number =>
        a.localeCompare(b),
      ), ["arm", "hand", "shoulder", "trunk"], "the hand's chain alone is composed");
    for (const link of ["trunk", "shoulder", "arm", "hand"] as const)
      assert.deepEqual(read[link], whole[link], `${link} is the whole pose's frame`);

    // 2.
    const turn: number = ((30 + 40) * Math.PI) / 180;
    const shoulder: number = (30 * Math.PI) / 180;
    assert.ok(vclose(
        read.hand!.position,
        {
          x: -0.5 * Math.sin(shoulder) - 0.3 * Math.sin(turn),
          y: 1 + 0.5 * Math.cos(shoulder) + 0.3 * Math.cos(turn),
          z: 0,
        },
        1e-12,
      ), "the hand lies on the closed-form chain");

    // 3.
    const other: IAutoMovieMotionPose<Link> = pose(-20, 10, 0);
    assert.deepEqual(scoped(other).hand, prepared.pose(other).links.hand, "the same reader at another pose reads that pose");
    assert.ok((() => {
        try {
          prepared.links!(["wing" as Link]);
          return false;
        } catch (error) {
          return error instanceof RangeError;
        }
      })(), "a link the rig lacks is refused");

    // 4.
    const bent: IAutoMovieMotionPose<Link> = pose(0, 0, 120);
    for (const [label, read4] of [
      ["the whole pose", (): unknown => prepared.pose(bent)],
      ["a read of the hand", (): unknown => scoped(bent)],
    ] as const)
      assert.ok((() => {
          try {
            read4();
            return false;
          } catch (error) {
            return error instanceof RangeError;
          }
        })(), `${label} refuses the tail past its limit`);

    /** The shoulder's flexion about +Z, the arm's turn and the tail's. */
    function pose(
      shoulderDeg: number,
      armDeg: number,
      tailDeg: number,
    ): IAutoMovieMotionPose<Link> {
      return {
        root: {
          position: { x: 0, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
        links: {
          shoulder: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(
            shoulderDeg,
          ),
        },
        travels: { arm: armDeg, tail: tailDeg },
      };
    }
  });
});

describe("entity pose", (): void => {
  type Link =
    | "chassis"
    | "column"
    | "knuckle"
    | "wheel"
    | "door"
    | "seatback";

  type Site = "rim" | "handle" | "seat";

  const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

  const IDENTITY: IAutoMovieRigidTransform["rotation"] = {
    x: 0,
    y: 0,
    z: 0,
    w: 1,
  };

  function below(point: IAutoMovieVector3, depth: number): IAutoMovieVector3 {
    return { x: point.x, y: point.y - depth, z: point.z };
  }

  function pose(
    travels: Partial<Record<Link, number>>,
  ): IAutoMovieMotionPose<Link> {
    return {
      root: { position: ZERO, rotation: IDENTITY },
      links: {},
      travels,
    };
  }

  function affordance(
    id: Site,
    x: number,
    y: number,
  ): IAutoMovieAffordance<Site> {
    return {
      id,
      kind: id === "seat" ? "seat" : "handle",
      frame: {
        translation: { x, y, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      },
      extent: null,
    };
  }

  /*
   * The column turns about +Z at the dashboard; the knuckle steers about +Y,
   * following the column by a table (180 degrees of column give 20 of knuckle);
   * the wheel spins about +X below the knuckle; the door's hinge is at the
   * chassis origin, 1 m up; the seatback's point sits 0.6 m up its link.
   */
  function entity(): IAutoMovieEntity<Link, Site> {
    const at = (x: number, y: number, z: number): IAutoMovieTransform => ({
      translation: { x, y, z },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    });
    return {
      id: "car",
      profile: null,
      rig: {
        id: "car",
        bones: [
          {
            bone: "chassis",
            parent: null,
            rest: at(0, 0, 0),
            joint: { type: "fixed" },
          },
          {
            bone: "column",
            parent: "chassis",
            rest: at(0, 1, 1),
            joint: {
              type: "revolute",
              axis: { x: 0, y: 0, z: 1 },
              limit: { type: "range", min: -540, max: 540 },
            },
          },
          {
            bone: "knuckle",
            parent: "chassis",
            rest: at(1, 0.3, 2),
            joint: {
              type: "revolute",
              axis: { x: 0, y: 1, z: 0 },
              limit: { type: "range", min: -40, max: 40 },
              coupling: {
                type: "table",
                leader: "column",
                points: [
                  { leader: -540, follower: -40 },
                  { leader: 0, follower: 0 },
                  { leader: 180, follower: 20 },
                  { leader: 540, follower: 40 },
                ],
              },
            },
          },
          {
            bone: "wheel",
            parent: "knuckle",
            rest: at(0, 0, 0),
            joint: { type: "continuous", axis: { x: 1, y: 0, z: 0 } },
          },
          {
            bone: "door",
            parent: "chassis",
            rest: at(0, 1, 0),
            joint: {
              type: "revolute",
              axis: { x: 0, y: 1, z: 0 },
              limit: { type: "range", min: 0, max: 90 },
            },
          },
          {
            bone: "seatback",
            parent: "chassis",
            rest: at(0, 0, 0),
            joint: {
              type: "spherical",
              axes: {
                flexion: { x: 1, y: 0, z: 0 },
                abduction: { x: 0, y: 0, z: 1 },
                twist: { x: 0, y: 1, z: 0 },
              },
              limit: { type: "free" },
            },
          },
        ],
      },
      bodies: [
        {
          link: "chassis",
          body: { mass: 1200, centerOfMass: null },
          shapes: [],
          parts: ["body"],
        },
        {
          link: "door",
          body: { mass: 30, centerOfMass: null },
          shapes: [],
          parts: ["leaf"],
        },
      ],
      sites: [
        { id: "handle", link: "door", affordance: affordance("handle", 0.8, 0) },
        { id: "rim", link: "column", affordance: affordance("rim", 0, 0) },
        { id: "seat", link: "seatback", affordance: affordance("seat", 0, 0.6) },
      ],
      effectors: [
        {
          id: "frontLeft",
          kind: "wheel",
          link: "knuckle",
          contact: {
            position: { x: 0, y: -0.3, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          },
          chain: ["chassis", "knuckle"],
        },
      ],
    };
  }

  /**
   * `Entity preparation` admits an entity of any kind and poses its links, sites
   * and effectors by one typed-joint forward kinematics.
   *
   * Scenarios:
   *
   * 1. A car-like entity: a steering column (revolute about +Z) leads a front
   *    knuckle through a table coupling, a wheel spins on the knuckle (continuous
   *    about +X), a door leaf swings on a hinge (revolute about +Y) and carries a
   *    handle site 0.8 m from the hinge. Turning the door 90° moves the handle
   *    from (0.8, 1, 0) to (0, 1, -0.8) in the chassis frame, and the root's
   *    placement carries everything.
   * 2. The column at 180° turns the knuckle to the table's 20°; the wheel's contact
   *    patch, an effector on the knuckle 0.3 m below the axle, stays below it
   *    whatever the wheel's spin.
   * 3. A spherical seatback rotated by a quaternion of 30° about its flexion axis
   *    (+X) carries its point 0.6 m up to (0, 0.6 cos 30°, 0.6 sin 30°).
   * 4. Admission refuses a site on a missing link, a site whose affordance id
   *    differs, a broken effector chain and a part riding two links. A pose rotating a revolute link is refused.
   */
  test("Entity preparation admits an entity of any kind, poses its links, sites and effectors by one typed-joint forward kinematics", (): void => {
    // 1. Door and handle.
    const car: IAutoMovieEntity.IPrepared<Link, Site> =
      prepareEntity(entity());
    const rest: IAutoMovieEntity.IPosed<Link, Site> = car.pose(pose({}));
    assert.ok(vclose(rest.sites.handle.position, { x: 0.8, y: 1, z: 0 }, 1e-12), "handle at rest");
    const open: IAutoMovieEntity.IPosed<Link, Site> = car.pose(
      pose({ door: 90 }),
    );
    assert.ok(vclose(open.sites.handle.position, { x: 0, y: 1, z: -0.8 }, 1e-12), "handle with the door at 90");
    const moved: IAutoMovieEntity.IPosed<Link, Site> = car.pose({
      ...pose({ door: 90 }),
      root: { position: { x: 10, y: 0, z: 5 }, rotation: IDENTITY },
    });
    assert.ok(vclose(moved.sites.handle.position, { x: 10, y: 1, z: 4.2 }, 1e-12), "root placement carries the sites");

    // 2. Steering coupling and the wheel's contact patch.
    const steered: IAutoMovieEntity.IPosed<Link, Site> = car.pose(
      pose({ column: 180, wheel: 1234 }),
    );
    const knuckle: IAutoMovieRigidTransform = steered.links.knuckle;
    const expected: IAutoMovieRigidTransform["rotation"] =
      AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(20);
    assert.ok(Math.abs(
        Math.abs(
          knuckle.rotation.x * expected.x +
            knuckle.rotation.y * expected.y +
            knuckle.rotation.z * expected.z +
            knuckle.rotation.w * expected.w,
        ) - 1,
      ) < 1e-12, "knuckle follows the column by the table");
    assert.ok(vclose(
        steered.effectors.frontLeft!.position,
        below(steered.links.wheel.position, 0.3),
        1e-12,
      ), "the contact patch stays under the axle");

    // 3. A spherical joint rotated by a quaternion.
    const leaned: IAutoMovieEntity.IPosed<Link, Site> = car.pose({
      ...pose({}),
      links: {
        seatback: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(
          30,
        ),
      },
    });
    assert.ok(vclose(
        leaned.sites.seat.position,
        { x: 0, y: 0.6 * Math.cos(Math.PI / 6), z: 0.6 * Math.sin(Math.PI / 6) },
        1e-9,
      ), "spherical seatback carries its point");

    // 4. Admission.
    const findings: string[] = [];
    /** Record a finding unless the task throws this very range refusal. */
    function refuses(label: string, task: () => unknown, message: string): void {
      try {
        task();
        findings.push(`${label} was admitted`);
      } catch (error: unknown) {
        // Only the admission's own refusal counts; any other error is a crash.
        if (!(error instanceof RangeError && error.message === message))
          findings.push(`${label} was refused for another reason: ${String(error)}`);
      }
    }
    for (const [label, damage, message] of [
      [
        "site on a missing link",
        (e: IAutoMovieEntity<Link, Site>): void => {
          e.sites[0]!.link = "nowhere" as Link;
        },
        "Site handle names no link nowhere",
      ],
      [
        "site affordance id differs",
        (e: IAutoMovieEntity<Link, Site>): void => {
          e.sites[0]!.affordance.id = "seat";
        },
        "Site handle carries affordance seat",
      ],
      [
        "broken effector chain",
        (e: IAutoMovieEntity<Link, Site>): void => {
          e.effectors[0]!.chain = ["chassis", "wheel"];
        },
        "Effector frontLeft's chain ends off its link",
      ],
      [
        "part on two links",
        (e: IAutoMovieEntity<Link, Site>): void => {
          e.bodies[1]!.parts = ["body"];
        },
        "Part body rides two links",
      ],
    ] as const) {
      const damaged: IAutoMovieEntity<Link, Site> = entity();
      damage(damaged);
      refuses(label, (): unknown => prepareEntity(damaged), message);
    }
    refuses(
      "a rotated revolute link",
      (): unknown => car.pose({ ...pose({}), links: { door: IDENTITY } }),
      "No spherical link door to rotate",
    );
    assert.deepEqual(findings, [], "admission refusals");
  });
});
