import {
  AutoMovieEngineHumanoidJointAxes,
  AutoMovieEngineHumanoidRestFrame,
  AutoMovieEngineKinematics,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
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

import { F_AVERAGE } from "../../../../../../tooling/test-runner/src/support/people/F_AVERAGE";
import { M_AVERAGE } from "../../../../../../tooling/test-runner/src/support/people/M_AVERAGE";
import { nclose } from "../../../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { humanCanonicalBodyPlace } from "./humanCanonicalBodyPlace";
import { humanCanonicalBodyPrepare } from "./humanCanonicalBodyPrepare";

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
      AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfaces(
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
      const point: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        carrier.neutral.position,
        frame.point,
      );
      assert(
        nclose(hullDistance(carrier)(carrier.neutral, point), 0, TOLERANCE),
        `${id} ${site} lies on its hull`,
      );
      assert(
        nclose(AutoMovieEngineVector3.length(frame.normal), 1, TOLERANCE),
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
      AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(mouth);
    const translation: IAutoMovieVector3 = { x: 0.4, y: -0.2, z: 0.7 };
    const pivot: IAutoMovieVector3 = AutoMovieEngineVector3.add(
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
          AutoMovieEngineVector3.add(pivot, turn(mouth.point)),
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
          AutoMovieEngineVector3.subtract(world, carrier.neutral.position),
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
    const up: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      sole.transform.rotation,
      { x: 0, y: 1, z: 0 },
    );
    const base: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      ankle,
      AutoMovieEngineVector3.subtract(
        sole.transform.position,
        AutoMovieEngineVector3.scale(up, sole.halfExtents.y),
      ),
    );
    const height = (points: readonly IAutoMovieVector3[]): number =>
      Math.min(
        ...points.map((p) =>
          AutoMovieEngineVector3.dot(AutoMovieEngineVector3.subtract(p, base), up),
        ),
      );
    assert(up.y > 0, `${side} sole faces up`);
    assert(nclose(height(heel), 0, TOLERANCE), `${side} sole touches the heel`);
    assert(nclose(height(fore), 0, TOLERANCE), `${side} sole touches the forefoot`);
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
    AutoMovieEngineKinematics.prepareResolvePose(
      body.skeleton,
      AutoMovieEngineHumanoidJointAxes,
      AutoMovieEngineHumanoidRestFrame,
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
      AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
        sockets.toeLeft,
      )(toes),
      AutoMovieEngineVector3.add(toes.worldPosition, turned),
      TOLERANCE,
    ),
  );
  assert(
    vclose(
      AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
        sockets.soleLeft,
      )(foot),
      AutoMovieEngineVector3.add(foot.worldPosition, sockets.soleLeft.point),
      TOLERANCE,
    ),
  );
});

/** Double-precision rigid placements and hull queries agree to a nanometre. */
const TOLERANCE: number = 1e-9;

function surfaces(
  body: IAutoMovieHumanCanonicalBody.IBody,
): IAutoMovieHumanoidSurfaces.ISurfaces {
  return AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfaces(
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
    AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance(shape),
  );
  return (pose, point) =>
    Math.min(...shapes.map((distance) => distance(pose)(point, point)));
}

/** World vertices of a segment's neutral hulls, optionally one module's. */
function hullPoints(
  carrier: IAutoMoviePhysicalSegment,
  module?: string,
): IAutoMovieVector3[] {
  const place = AutoMovieEngineRigidTransform.prepareCompose(carrier.neutral);
  return carrier.shapes.flatMap((shape) =>
    shape.kind !== "hull" ||
    (module !== undefined && shape.id !== module && !shape.id.startsWith(`${module}.`))
      ? []
      : shape.points.map(
          AutoMovieEngineRigidTransform.preparePoint(place(shape.transform)),
        ),
  );
}
