import {
  AutoMovieGeometryHumanoidRings,
  AutoMovieGeometryKinematicsOperations,
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryPhysics,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import { AutoMovieHumanSurfaceOperations as Surface } from "../../../kinematics/skeleton/AutoMovieHumanSurfaceOperations";
import { AutoMovieHumanoidRestFrame } from "../../../rom/AutoMovieHumanoidRestFrame";
import { nclose, vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import type {
  AutoMovieHumanoidRegion,
  IAutoMovieHumanCanonicalBody,
  IAutoMovieHumanParameters,
  IAutoMovieHumanoidSurfaces,
  IAutoMoviePhysicalSegment,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeBox,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { F_AVERAGE } from "../../test/people/F_AVERAGE";
import { M_AVERAGE } from "../../test/people/M_AVERAGE";
import { createHumanParameterExample } from "../../test/people/createHumanParameterExample";

import { humanCanonicalBodyPlace } from "./humanCanonicalBodyPlace";
import { humanCanonicalBodyPrepare } from "./humanCanonicalBodyPrepare";
import { humanCanonicalBodyPrepareDisplay } from "./humanCanonicalBodyPrepareDisplay";

test("a measured wrist closes the palm and forearm at the same circumference", () => {
  const input = createHumanParameterExample();
  input.body.anatomy.wristCircumference = 160;
  const body = humanCanonicalBodyPrepare(input, { id: "wrist", mass: 68 });
  const modules = AutoMovieGeometryHumanoidRings.resolve(
    humanCanonicalBodyPrepareDisplay(body).bones,
  );
  for (const side of ["left", "right"]) {
    const joint = body.joints.find((j) => j.bone === side + "Hand")!;
    const [z, y, x] = joint.position;
    for (const bone of [side + "Hand", side + "LowerArm"]) {
      const ring = modules.find((m) => m.bone === bone)!.rings.find(
        (r) => vclose(r.centre, { x, y, z }, TOLERANCE),
      );
      assert.ok(ring, bone);
      const collision = hullPoints(segment(body, bone), bone);
      for (const p of ring.points) {
        const radius = Math.hypot(p.x - x, p.y - y, p.z - z);
        assert.ok(nclose(2 * Math.PI * radius, 0.16, TOLERANCE), bone);
        assert.ok(collision.some((q) => vclose(q, { x: p.z, y: p.y, z: p.x }, TOLERANCE)), bone);
      }
    }
  }
});

test("every joint of a body states its range and axes, and the body its shared limits and follows", () => {
  const { bones, sumLimits, follows } = humanCanonicalBodyPrepare(M_AVERAGE.params, { id: "stated", mass: M_AVERAGE.mass }).skeleton;
  assert.deepEqual(bones.filter(({ constraint }) => constraint === null).map(({ bone }) => bone), ["hips"]);
  assert.ok(bones.every(({ axes }) => axes !== undefined));
  assert.equal(sumLimits?.length, 1);
  assert.deepEqual(follows?.map(({ bone }) => bone), ["leftShoulder", "rightShoulder"]);
});

test("each hand's joint tapes scale its own digit contact radii", () => {
  const input = createHumanParameterExample();
  const left = { handBreadth: 90, handLength: 185, palmLength: 108, thumbLength: 65 };
  input.extremities = { hands: { left, right: { ...left } } };
  const before = humanCanonicalBodyPrepare(input, { id: "symmetric", mass: 68 });
  left.handLength = 195;
  const after = humanCanonicalBodyPrepare(input, { id: "asymmetric", mass: 68 });
  const digits = after.joints.filter((j) => /Thumb|Index|Middle|Ring|Little/.test(j.bone));
  assert.equal(digits.length, 30);
  for (const joint of digits) {
    const prior = before.joints.find((j) => j.bone === joint.bone)!;
    const ratio = joint.bone.startsWith("left") ? 195 / 185 : 1;
    assert.ok(nclose(joint.radius / prior.radius, ratio, TOLERANCE), joint.bone);
    const capsule = segment(after, joint.bone).shapes.find((s) => s.kind === "capsule");
    assert.ok(capsule?.kind === "capsule");
    assert.ok(nclose(capsule.radius, joint.radius, TOLERANCE), joint.bone);
  }
});

test("the displayed and colliding torso retain measured calipers at the natural waist", () => {
  const input = createHumanParameterExample();
  input.body.anatomy = {
    stature: 1600, chestBreadth: 360, chestDepth: 240,
    waistHeight: 1000, waistBreadth: 280, waistDepth: 200,
    hipBreadth: 330, buttockDepth: 230,
  };
  let reads = 0;
  Object.defineProperty(input.body.anatomy, "waistHeight", {
    enumerable: true,
    get(): number { ++reads; return 1000; },
  });
  const body = humanCanonicalBodyPrepare(input, { id: "calipers", mass: 68 });
  assert.equal(reads, 1);
  const modules = AutoMovieGeometryHumanoidRings.resolve(
    humanCanonicalBodyPrepareDisplay(body).bones,
  );
  for (const [bone, breadth, depth] of [
    ["hips", 0.33, 0.23], ["spine", 0.28, 0.2], ["chest", 0.36, 0.24],
  ] as const) {
    const pivot = body.joints.find((j) => j.bone === bone)!;
    const height = bone === "spine" ? 1 : pivot.position[1];
    const ring = modules.find((m) => m.bone === bone)!.rings.find(
      (r) => nclose(r.centre.y, height, TOLERANCE),
    );
    assert.ok(ring);
    const collision = hullPoints(segment(body, bone), bone);
    function span(axis: "x" | "z"): number {
      const values = ring!.points.map((p) => p[axis]);
      return Math.max(...values) - Math.min(...values);
    }
    assert.ok(nclose(span("z"), breadth, TOLERANCE));
    assert.ok(nclose(span("x"), depth, TOLERANCE));
    for (const { x, y, z } of ring.points)
      assert.ok(collision.some((p) => vclose(p, { x: z, y, z: x }, TOLERANCE)), bone);
  }
});

test("canonical bind and profile read one stature and use the bilateral hand mean", () => {
  const input: IAutoMovieHumanParameters = createHumanParameterExample();
  let reads: number = 0;
  Object.defineProperty(input.body.anatomy, "stature", {
    enumerable: true,
    get(): number {
      ++reads;
      return 1800;
    },
  });
  input.extremities = {
    hands: {
      left: { handBreadth: 86, handLength: 182, palmLength: 103, thumbLength: 60 },
      right: { handBreadth: 92, handLength: 182, palmLength: 103, thumbLength: 60 },
    },
  };
  const body: IAutoMovieHumanCanonicalBody.IBody = humanCanonicalBodyPrepare(input, { id: "bilateral", mass: 72 });
  assert.equal(body.anthropometry.handBreadth, 0.089);
  assert.equal(reads, 1);
});

test("registers the facial sites on the head hull and the neck sites on the neck hull", () => {
  for (const [id, person] of [
    ["m-average", M_AVERAGE],
    ["f-average", F_AVERAGE],
  ] as const) {
    const body: IAutoMovieHumanCanonicalBody.IBody = humanCanonicalBodyPrepare(
      person.params,
      { id, mass: person.mass },
    );
    const { regions }: IAutoMovieHumanoidSurfaces.ISurfaces =
      Surface.resolveHumanoidSurfaces(
        body.skeleton,
        body.profile,
      );
    const sites: readonly [AutoMovieHumanoidRegion, string][] = [
      ["face", "head"],
      ["nose", "head"],
      ["mouth", "head"],
      ["chin", "head"],
      ["cheekRight", "head"],
      ["jawRight", "head"],
      ["throat", "neck"],
      ["nape", "neck"],
    ];
    for (const [site, bone] of sites) {
      const carrier: IAutoMoviePhysicalSegment = segment(body, bone);
      const frame: IAutoMovieHumanoidSurfaces.IFrame = regions[site];
      assert.equal(frame.bone, bone, `${id} ${site} carrier`);
      const point: IAutoMovieVector3 = AutoMovieGeometryVector3.add(
        carrier.neutral.position,
        frame.point,
      );
      assert(
        nclose(hullDistance(carrier)(carrier.neutral, point), 0, TOLERANCE),
        `${id} ${site} lies on its hull`,
      );
      assert(
        nclose(AutoMovieGeometryVector3.length(frame.normal), 1, TOLERANCE),
        `${id} ${site} normal is unit`,
      );
    }
    // The median plane is x = 0, so the left cheek is the right one with x negated.
    for (const field of ["point", "normal"] as const) {
      const right: IAutoMovieVector3 = regions.cheekRight[field];
      assert(
        vclose(regions.cheekLeft[field], { ...right, x: -right.x }, TOLERANCE),
        `${id} cheek ${field} reflects`,
      );
    }
  }
});

test("posed head modules share the pivot and carry the mouth in the head frame", () => {
  for (const [id, person] of [
    ["m-average", M_AVERAGE],
    ["f-average", F_AVERAGE],
  ] as const) {
    const body: IAutoMovieHumanCanonicalBody.IBody = humanCanonicalBodyPrepare(
      person.params,
      { id, mass: person.mass },
    );
    const head: IAutoMoviePhysicalSegment = segment(body, "head");
    const headDistance = hullDistance(head);
    const neckDistance = hullDistance(segment(body, "neck"));
    const mouth: IAutoMovieHumanoidSurfaces.IFrame = surfaces(body).regions.mouth;
    const mouthAt =
      Surface.prepareResolveHumanoidSurfacePlace(mouth);
    const translation: IAutoMovieVector3 = { x: 0.4, y: -0.2, z: 0.7 };
    const pivot: IAutoMovieVector3 = AutoMovieGeometryVector3.add(
      head.neutral.position,
      translation,
    );
    // Two millimetres under the pivot both rigid modules must still overlap.
    const seam: IAutoMovieVector3 = { ...pivot, y: pivot.y - 0.002 };
    for (const [bone, flexion, twist] of [
      ["head", 0, 0],
      ["head", 25, 0],
      ["head", 0, 30],
      ["jaw", 12, 0],
    ] as const) {
      const label: string = `${id} ${bone} flexion ${flexion} twist ${twist}`;
      const placed: IAutoMovieHumanCanonicalBody.IPlacement[] =
        humanCanonicalBodyPlace(body, {
          skeleton: id,
          root: {
            translation,
            rotation: { x: 0, y: 0, z: 0, w: 1 },
            scale: { x: 1, y: 1, z: 1 },
          },
          joints: [{ bone, flexion, twist, abduction: null }],
        });
      const at = (name: string): IAutoMovieHumanCanonicalBody.IPlacement =>
        placed.find((entry) => entry.bone === name)!;
      assert(vclose(at("head").position, pivot, TOLERANCE), `${label} pivot`);
      assert(headDistance(at("head"), seam) < -TOLERANCE, `${label} head seam`);
      assert(neckDistance(at("neck"), seam) < -TOLERANCE, `${label} neck seam`);

      // Flexion turns about +X (y toward z) and twist about +Y (z toward x);
      // a jaw turn leaves the head frame, and so the mouth, unturned.
      const angle: number =
        bone === "jaw" ? 0 : ((flexion + twist) * Math.PI) / 180;
      const c: number = Math.cos(angle);
      const s: number = Math.sin(angle);
      const turn = ({ x, y, z }: IAutoMovieVector3): IAutoMovieVector3 =>
        twist === 0
          ? { x, y: c * y - s * z, z: s * y + c * z }
          : { x: c * x + s * z, y, z: -s * x + c * z };
      const observed: IAutoMovieHumanoidSurfaces.IPlaceResult = mouthAt({
        worldPosition: at("head").position,
        worldRotation: at("head").rotation,
      });
      assert(
        vclose(
          observed.point,
          AutoMovieGeometryVector3.add(pivot, turn(mouth.point)),
          TOLERANCE,
        ),
        `${label} mouth point`,
      );
      assert(vclose(observed.normal, turn(mouth.normal), TOLERANCE));
      if (bone === "jaw")
        assert(Math.abs(at("jaw").rotation.x) > 0.05, `${label} turns the jaw`);
    }
  }
});

test("plants each foot's sites on its own hull extremes and carriers", () => {
  const params: IAutoMovieHumanParameters = structuredClone(M_AVERAGE.params);
  const options: IAutoMovieHumanCanonicalBody.IPrepareOptions = {
    id: "plant-sites",
    mass: M_AVERAGE.mass,
  };
  const even: IAutoMovieHumanoidSurfaces.ISurfaces = surfaces(
    humanCanonicalBodyPrepare(params, options),
  );
  const left: IAutoMovieVector3 = even.sockets.toeLeft.point;
  const right: IAutoMovieVector3 = even.sockets.toeRight.point;
  assert(Object.is(left.x, -right.x), "equal feet mirror the toe x exactly");
  assert(Object.is(left.y, right.y) && Object.is(left.z, right.z));

  params.extremities!.feet!.left.footLength += 30;
  const body: IAutoMovieHumanCanonicalBody.IBody = humanCanonicalBodyPrepare(
    params,
    options,
  );
  const uneven: IAutoMovieHumanoidSurfaces.ISurfaces = surfaces(body);
  for (const site of ["toeRight", "heelRight"] as const)
    assert(
      vclose(uneven.sockets[site].point, even.sockets[site].point, TOLERANCE),
      `a longer left foot leaves ${site} in place`,
    );
  assert(
    Math.abs(uneven.sockets.soleLeft.point.z - uneven.sockets.soleRight.point.z) >
      0.001,
    "the uneven feet keep distinct sole spans",
  );

  for (const [side, suffix] of [
    ["left", "Left"],
    ["right", "Right"],
  ] as const) {
    const foot: IAutoMoviePhysicalSegment = segment(body, `${side}Foot`);
    const toes: IAutoMoviePhysicalSegment = segment(body, `${side}Toes`);
    const heel: IAutoMovieVector3[] = hullPoints(foot, `${side}Subtalar`);
    const fore: IAutoMovieVector3[] = hullPoints(foot, `${side}Midfoot`);
    const tips: IAutoMovieVector3[] = hullPoints(toes);
    const back: number = Math.min(...[...heel, ...fore].map((p) => p.z));
    const front: number = Math.max(...tips.map((p) => p.z));
    const floor: number = Math.min(...[...heel, ...fore].map((p) => p.y));
    const ankle: IAutoMovieVector3 = foot.neutral.position;
    const joint: IAutoMovieVector3 = toes.neutral.position;
    const expected: readonly [string, IAutoMovieVector3, IAutoMoviePhysicalSegment][] =
      [
        ["heel", { x: ankle.x, y: floor, z: back }, foot],
        ["ball", { x: joint.x, y: floor, z: joint.z }, foot],
        ["toe", { x: ankle.x, y: floor, z: front }, toes],
        ["sole", { x: ankle.x, y: floor, z: (back + front) / 2 }, foot],
      ];
    for (const [site, world, carrier] of expected) {
      const frame: IAutoMovieHumanoidSurfaces.IFrame =
        uneven.sockets[`${site}${suffix}` as keyof typeof uneven.sockets];
      assert.equal(frame.bone, carrier.bone, `${side} ${site} carrier`);
      assert(
        vclose(
          frame.point,
          AutoMovieGeometryVector3.subtract(world, carrier.neutral.position),
          TOLERANCE,
        ),
        `${side} ${site} sits at its hull extreme`,
      );
    }
    for (const site of [`heel${suffix}`, `sole${suffix}`] as const)
      assert(
        vclose(uneven.regions[site].point, uneven.sockets[site].point, TOLERANCE),
        `${site} region agrees with its socket`,
      );

    const sole: IAutoMoviePhysicalShapeBox | undefined = foot.contactShapes?.find(
      (shape: IAutoMoviePhysicalShape): shape is IAutoMoviePhysicalShapeBox =>
        shape.kind === "box",
    );
    assert(sole !== undefined, `${side} foot has a contact sole`);
    assert(foot.shapes.every((shape) => shape.id !== sole.id));
    assert(sole.halfExtents.x > 0 && sole.halfExtents.z > 0);
    const up: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
      sole.transform.rotation,
      { x: 0, y: 1, z: 0 },
    );
    const base: IAutoMovieVector3 = AutoMovieGeometryVector3.add(
      ankle,
      AutoMovieGeometryVector3.subtract(
        sole.transform.position,
        AutoMovieGeometryVector3.scale(up, sole.halfExtents.y),
      ),
    );
    const height = (points: readonly IAutoMovieVector3[]): number =>
      Math.min(
        ...points.map((p) =>
          AutoMovieGeometryVector3.dot(AutoMovieGeometryVector3.subtract(p, base), up),
        ),
      );
    assert(up.y > 0, `${side} sole faces up`);
    assert(nclose(height(heel), 0, TOLERANCE), `${side} sole touches the heel`);
    assert(nclose(height(fore), 0, TOLERANCE), `${side} sole touches the forefoot`);
  }
});

test("each hand has the sites of its own measures, and equal hands are exact mirrors", () => {
  const input: IAutoMovieHumanParameters = createHumanParameterExample();
  const left = { handBreadth: 90, handLength: 185, palmLength: 108, thumbLength: 65 };
  input.extremities = { hands: { left, right: { ...left } } };
  const even: IAutoMovieHumanoidSurfaces.ISurfaces = surfaces(humanCanonicalBodyPrepare(input, { id: "even", mass: 68 }));
  left.handLength = 200;
  left.palmLength = 116;
  const body: IAutoMovieHumanCanonicalBody.IBody = humanCanonicalBodyPrepare(input, { id: "uneven", mass: 68 });
  const uneven: IAutoMovieHumanoidSurfaces.ISurfaces = surfaces(body);
  for (const name of ["palm", "indexTip", "thumbPad"] as const) {
    const [own, twin] = [even.regions[`${name}Left`].point, even.regions[`${name}Right`].point];
    assert(Object.is(own.x, -twin.x) && Object.is(own.y, twin.y) && Object.is(own.z, twin.z), `${name} of equal hands`);
    assert(vclose(uneven.regions[`${name}Right`].point, twin, TOLERANCE), `${name} of the unchanged hand`);
    assert(
      AutoMovieGeometryVector3.distance(uneven.regions[`${name}Left`].point, own) > 0.0001,
      `${name} of the longer hand`,
    );
  }
  // The palm's site lies halfway along the hand's own middle metacarpal.
  for (const [side, suffix] of [["left", "Left"], ["right", "Right"]] as const) {
    const knuckle: IAutoMovieVector3 = segment(body, `${side}MiddleProximal`).neutral.position;
    const reach: number = knuckle.x - segment(body, `${side}Hand`).neutral.position.x;
    assert(nclose(uneven.sockets[`palm${suffix}`].point.x, reach / 2, TOLERANCE), `${side} palm`);
  }
});

test("the pad of a thumb faces the fingers and theirs face the floor", () => {
  const body: IAutoMovieHumanCanonicalBody.IBody = humanCanonicalBodyPrepare(
    M_AVERAGE.params, { id: "pads", mass: M_AVERAGE.mass });
  const { regions }: IAutoMovieHumanoidSurfaces.ISurfaces = surfaces(body);
  for (const [side, suffix] of [["left", "Left"], ["right", "Right"]] as const) {
    const thumb: IAutoMovieVector3 = segment(body, `${side}ThumbDistal`).neutral.position;
    const index: IAutoMovieVector3 = segment(body, `${side}IndexProximal`).neutral.position;
    const across: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(index, thumb);
    assert(regions[`thumbPad${suffix}`].normal.z * across.z > 0, `${side} thumb`);
    assert(regions[`indexPad${suffix}`].normal.y < -0.9, `${side} index`);
  }
});

test("a head's brow keeps the breadth and length that a person states", () => {
  const input: IAutoMovieHumanParameters = createHumanParameterExample();
  for (const cephalicIndex of [72, 90]) {
    input.head.cephalicIndex = cephalicIndex;
    const { bones } = humanCanonicalBodyPrepareDisplay(humanCanonicalBodyPrepare(input, { id: "vault", mass: 68 }));
    const brow = AutoMovieGeometryHumanoidRings.resolve(bones).find(({ bone }) => bone === "head")!.rings[1]!;
    assert(nclose(brow.breadth / brow.depth, cephalicIndex / 100, TOLERANCE));
  }
});

test("toe flexion turns the toe site about its joint and keeps the sole", () => {
  const body: IAutoMovieHumanCanonicalBody.IBody = humanCanonicalBodyPrepare(
    M_AVERAGE.params,
    { id: "toe-flexion", mass: M_AVERAGE.mass },
  );
  const { sockets }: IAutoMovieHumanoidSurfaces.ISurfaces = surfaces(body);
  const degrees: number = 18;
  const bones: IAutoMovieResolvedBone[] =
    AutoMovieGeometryKinematicsOperations.prepareResolvePose(
      body.skeleton,
      AutoMovieGeometryHumanoidJointAxes,
      AutoMovieHumanoidRestFrame,
    )({
      skeleton: body.skeleton.id,
      root: null,
      joints: [{ bone: "leftToes", flexion: degrees, abduction: null, twist: null }],
    });
  const toes: IAutoMovieResolvedBone = bones.find((b) => b.bone === "leftToes")!;
  const foot: IAutoMovieResolvedBone = bones.find((b) => b.bone === "leftFoot")!;
  // Positive toe flexion turns about canonical -X: +Z rises toward +Y.
  const angle: number = (degrees * Math.PI) / 180;
  const { y, z, x } = sockets.toeLeft.point;
  const turned: IAutoMovieVector3 = {
    x,
    y: Math.cos(angle) * y + Math.sin(angle) * z,
    z: -Math.sin(angle) * y + Math.cos(angle) * z,
  };
  assert(
    vclose(
      Surface.prepareResolveHumanoidSurfacePoint(
        sockets.toeLeft,
      )(toes),
      AutoMovieGeometryVector3.add(toes.worldPosition, turned),
      TOLERANCE,
    ),
  );
  assert(
    vclose(
      Surface.prepareResolveHumanoidSurfacePoint(
        sockets.soleLeft,
      )(foot),
      AutoMovieGeometryVector3.add(foot.worldPosition, sockets.soleLeft.point),
      TOLERANCE,
    ),
  );
});

/** Double-precision rigid placements and hull queries agree to a nanometre. */
const TOLERANCE: number = 1e-9;

function surfaces(
  body: IAutoMovieHumanCanonicalBody.IBody,
): IAutoMovieHumanoidSurfaces.ISurfaces {
  return Surface.resolveHumanoidSurfaces(
    body.skeleton,
    body.profile,
  );
}

function segment(
  body: IAutoMovieHumanCanonicalBody.IBody,
  bone: string,
): IAutoMoviePhysicalSegment {
  return body.profile.segments.find((s) => s.bone === bone)!;
}

/** Signed distance from a point to the union of a segment's shapes. */
function hullDistance(
  carrier: IAutoMoviePhysicalSegment,
): (
  pose: IAutoMovieRigidTransform,
  point: IAutoMovieVector3,
) => number {
  const shapes = carrier.shapes.map((shape) =>
    AutoMovieGeometryPhysics.preparePhysicalShapeSegmentDistance(shape),
  );
  return (pose, point) =>
    Math.min(...shapes.map((distance) => distance(pose)(point, point)));
}

/** World vertices of a segment's neutral hulls, optionally one module's. */
function hullPoints(
  carrier: IAutoMoviePhysicalSegment,
  module?: string,
): IAutoMovieVector3[] {
  const place = AutoMovieGeometryRigidTransform.prepareCompose(carrier.neutral);
  return carrier.shapes.flatMap((shape) =>
    shape.kind !== "hull" ||
    (module !== undefined && shape.id !== module && !shape.id.startsWith(`${module}.`))
      ? []
      : shape.points.map(
          AutoMovieGeometryRigidTransform.preparePoint(place(shape.transform)),
        ),
  );
}
