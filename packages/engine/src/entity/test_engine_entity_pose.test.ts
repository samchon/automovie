import {
  AutoMovieEngineEntity,
  AutoMovieEngineMotionFrame,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieEntity,
  IAutoMovieMotionCycle,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionEntityReader,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionPose,
  IAutoMoviePhysicalShapeBox,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * `AutoMovieEngineEntity` admits an entity of any kind, poses its links, sites
 * and effectors by one typed-joint forward kinematics, and reads a planned
 * entity for every law.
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
 *    differs, two slots on one site, a zero capacity, a broken effector chain
 *    and a part riding two links. A pose rotating a revolute link is refused.
 * 5. The reader of a plan answers root, link and site frames at film seconds, the
 *    root's analytic rate (and null elsewhere, so the engine frame
 *    differentiates a site centrally: the handle moves at the plan's 1 m/s),
 *    its cycle by name, and proves rest only through the plan's start.
 * 6. A collider tilted 30 degrees about the door's long axis intersects the middle
 *    station's front ray at its depth divided by cos 30 degrees. The hit and
 *    its outward normal follow the animated door and the placed car. A valid
 *    station beyond the panel misses, and a reader keeps its original collider
 *    extent if the author's record is edited later.
 */
export function test_engine_entity_pose(): void {
  // 1. Door and handle.
  const car: IAutoMovieEntity.IPrepared<Link, Site> =
    AutoMovieEngineEntity.prepare(entity());
  const rest: IAutoMovieEntity.IPosed<Link, Site> = car.pose(pose({}));
  TestValidator.predicate(
    "handle at rest",
    vclose(rest.sites.handle.position, { x: 0.8, y: 1, z: 0 }, 1e-12),
  );
  const open: IAutoMovieEntity.IPosed<Link, Site> = car.pose(
    pose({ door: 90 }),
  );
  TestValidator.predicate(
    "handle with the door at 90",
    vclose(open.sites.handle.position, { x: 0, y: 1, z: -0.8 }, 1e-12),
  );
  const moved: IAutoMovieEntity.IPosed<Link, Site> = car.pose({
    ...pose({ door: 90 }),
    root: { position: { x: 10, y: 0, z: 5 }, rotation: IDENTITY },
  });
  TestValidator.predicate(
    "root placement carries the sites",
    vclose(moved.sites.handle.position, { x: 10, y: 1, z: 4.2 }, 1e-12),
  );

  // 2. Steering coupling and the wheel's contact patch.
  const steered: IAutoMovieEntity.IPosed<Link, Site> = car.pose(
    pose({ column: 180, wheel: 1234 }),
  );
  const knuckle: IAutoMovieRigidTransform = steered.links.knuckle;
  const expected: IAutoMovieRigidTransform["rotation"] =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(20);
  TestValidator.predicate(
    "knuckle follows the column by the table",
    Math.abs(
      Math.abs(
        knuckle.rotation.x * expected.x +
          knuckle.rotation.y * expected.y +
          knuckle.rotation.z * expected.z +
          knuckle.rotation.w * expected.w,
      ) - 1,
    ) < 1e-12,
  );
  TestValidator.predicate(
    "the contact patch stays under the axle",
    vclose(
      steered.effectors.frontLeft!.position,
      below(steered.links.wheel.position, 0.3),
      1e-12,
    ),
  );

  // 3. A spherical joint rotated by a quaternion.
  const leaned: IAutoMovieEntity.IPosed<Link, Site> = car.pose({
    ...pose({}),
    links: {
      seatback: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(
        30,
      ),
    },
  });
  TestValidator.predicate(
    "spherical seatback carries its point",
    vclose(
      leaned.sites.seat.position,
      { x: 0, y: 0.6 * Math.cos(Math.PI / 6), z: 0.6 * Math.sin(Math.PI / 6) },
      1e-9,
    ),
  );

  // 4. Admission.
  const findings: string[] = [];
  for (const [label, damage] of [
    [
      "site on a missing link",
      (e: IAutoMovieEntity<Link, Site>): void => {
        e.sites[0]!.link = "nowhere" as Link;
      },
    ],
    [
      "site affordance id differs",
      (e: IAutoMovieEntity<Link, Site>): void => {
        e.sites[0]!.affordance.id = "seat";
      },
    ],
    [
      "two slots on one site",
      (e: IAutoMovieEntity<Link, Site>): void => {
        e.slots.push({ ...e.slots[0]! });
      },
    ],
    [
      "zero capacity",
      (e: IAutoMovieEntity<Link, Site>): void => {
        e.slots[0]!.capacity = 0;
      },
    ],
    [
      "broken effector chain",
      (e: IAutoMovieEntity<Link, Site>): void => {
        e.effectors[0]!.chain = ["chassis", "wheel"];
      },
    ],
    [
      "part on two links",
      (e: IAutoMovieEntity<Link, Site>): void => {
        e.bodies[1]!.parts = ["body"];
      },
    ],
  ] as const) {
    const damaged: IAutoMovieEntity<Link, Site> = entity();
    damage(damaged);
    try {
      AutoMovieEngineEntity.prepare(damaged);
      findings.push(`${label} was admitted`);
    } catch {}
  }
  try {
    car.pose({ ...pose({}), links: { door: IDENTITY } });
    findings.push("a rotated revolute link was posed");
  } catch {}
  TestValidator.equals("admission refusals", findings, []);

  // 5. The reader of a plan.
  const cycle: IAutoMovieMotionCycle = {
    name: "stride",
    phase: (seconds: number): number => seconds % 1,
    count: (seconds: number): number => Math.floor(seconds),
    period: (): number => 1,
    footfalls: (): readonly IAutoMovieMotionCycle.IFootfall[] => [],
  };
  const plan: IAutoMovieMotionEntityPlan<Link> = {
    entity: entity(),
    start: 1,
    end: 5,
    pose: (seconds: number): IAutoMovieMotionPose<Link> => ({
      ...pose({}),
      root: {
        position: { x: Math.max(0, seconds - 1), y: 0, z: 0 },
        rotation: IDENTITY,
      },
    }),
    rate: (seconds: number): IAutoMovieMotionFrameSample | null =>
      seconds > 1
        ? {
            transform: {
              position: { x: seconds - 1, y: 0, z: 0 },
              rotation: IDENTITY,
            },
            velocity: { x: 1, y: 0, z: 0 },
            angularVelocity: ZERO,
            acceleration: ZERO,
          }
        : null,
    cycles: [cycle],
    instants: [],
  };
  const reader: IAutoMovieMotionEntityReader =
    AutoMovieEngineEntity.prepareReader(plan);
  const scope: IAutoMovieMotionEntityReader.IScope = {
    actor: "car",
    reader: (): IAutoMovieMotionEntityReader => reader,
  };
  const handleTarget = { type: "site", site: "handle" } as const;
  const handle = AutoMovieEngineMotionFrame.prepareSample(scope, handleTarget)(
    handleTarget,
  )(3);
  TestValidator.predicate(
    "reader frames and rates",
    vclose(reader.root(3).position, { x: 2, y: 0, z: 0 }) &&
      vclose(reader.link("door")(3).position, { x: 2, y: 1, z: 0 }) &&
      vclose(handle.transform.position, { x: 2.8, y: 1, z: 0 }) &&
      vclose(handle.velocity, { x: 1, y: 0, z: 0 }, 1e-9) &&
      reader.rate({ type: "root" })(3) !== null &&
      reader.rate({ type: "site", site: "handle" })(3) === null &&
      reader.cycle("stride") === cycle &&
      reader.cycle("crank") === undefined &&
      reader.restsThrough(0.5) &&
      !reader.restsThrough(2),
  );

  // A segment runs from a link toward its only child. Branching links and
  // faces without a collider are refused.
  const knuckle3: IAutoMovieRigidTransform = reader.link("knuckle")(3);
  const segmentTarget = {
    type: "segment",
    link: "knuckle",
    share: 0.5,
  } as const;
  const segment = AutoMovieEngineMotionFrame.prepareTransform(scope, segmentTarget)(
    segmentTarget,
  )(3);
  let refusedBranch: boolean = false;
  try {
    reader.segment("chassis", 0.5, undefined)(3);
  } catch {
    refusedBranch = true;
  }
  let refusedFace: boolean = false;
  try {
    reader.segment("knuckle", 0.5, "front")(3);
  } catch {
    refusedFace = true;
  }
  TestValidator.predicate(
    "segment along a single child, refusals otherwise",
    vclose(segment.position, knuckle3.position) && refusedBranch && refusedFace,
  );

  // 6. The tilted face on a posed door.
  const door: IAutoMovieEntity<Link, Site> = entity();
  door.rig.bones.push({
    bone: "doorTip",
    parent: "door",
    rest: {
      translation: { x: 1, y: 0, z: 0 },
      rotation: IDENTITY,
      scale: { x: 1, y: 1, z: 1 },
    },
    joint: { type: "fixed" },
  });
  const panel: IAutoMoviePhysicalShapeBox = {
    id: "panel",
    material: "door",
    kind: "box",
    halfExtents: { x: 0.25, y: 0.4, z: 0.2 },
    transform: {
      position: { x: 0.5, y: 0, z: 0.1 },
      rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(
        30,
      ),
    },
  };
  door.bodies[1]!.shapes.push(panel);
  const faced: IAutoMovieMotionEntityReader = AutoMovieEngineEntity.prepareReader(
    {
      ...plan,
      entity: door,
      pose: (seconds: number): IAutoMovieMotionPose<Link> => ({
        ...pose({ door: seconds <= 1 ? 0 : 90 }),
        root: {
          position: { x: 10, y: 0, z: 20 },
          rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
            90,
          ),
        },
      }),
    },
  );
  // The reader's collider frame and bounds must come from one owned snapshot.
  panel.halfExtents.z = 0.5;
  panel.transform.position.z = 0.3;
  const cosine: number = Math.sqrt(3) / 2;
  const depth: number = 0.1 + 0.2 / cosine;
  const faceTarget = {
    type: "segment",
    link: "door",
    share: 0.5,
    face: "front",
  } as const;
  const readFace = AutoMovieEngineMotionFrame.prepareTransform(
    { ...scope, reader: (): IAutoMovieMotionEntityReader => faced },
    faceTarget,
  )(faceTarget);
  for (const { seconds, point, normal, along } of [
    {
      seconds: 1,
      point: { x: 10 + depth, y: 1, z: 19.5 },
      normal: { x: cosine, y: -0.5, z: 0 },
      along: { x: 0, y: 0, z: -1 },
    },
    {
      seconds: 2,
      point: { x: 9.5, y: 1, z: 20 - depth },
      normal: { x: 0, y: -0.5, z: -cosine },
      along: { x: -1, y: 0, z: 0 },
    },
  ]) {
    const frame: IAutoMovieRigidTransform = readFace(seconds);
    TestValidator.predicate(
      `tilted door face at ${seconds} s`,
      vclose(frame.position, point, 2e-5) &&
        vclose(
          AutoMovieEngineQuaternion.rotateVector(frame.rotation, {
            x: 0,
            y: 1,
            z: 0,
          }),
          normal,
          1e-6,
        ) &&
        vclose(
          AutoMovieEngineQuaternion.rotateVector(frame.rotation, {
            x: 0,
            y: 0,
            z: 1,
          }),
          along,
          1e-6,
        ),
    );
  }
  TestValidator.error("a station beyond the collider has no face", () =>
    faced.segment("door", 0.1, "front")(2),
  );
}
type Link =
  | "chassis"
  | "column"
  | "knuckle"
  | "wheel"
  | "door"
  | "doorTip"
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
    slots: [
      { site: "seat", roles: ["seat"], capacity: 1, load: Infinity },
      { site: "rim", roles: ["grip"], capacity: 2, load: Infinity },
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
