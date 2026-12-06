import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanReach,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanReach,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { testAffordance } from "../../../../tooling/test-runner/src/support/motions/testAffordance";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { preparedMotion } from "../../../../tooling/test-runner/src/support/motions/preparedMotion";
import { qclose } from "../../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";
import { ZERO as ORIGIN } from "../internal/reference-frames/ZERO";
import { IDENTITY } from "../internal/reference-frames/IDENTITY";

const ARRIVE: number = 2;
const LEAVE: number = 4;
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/** Exercise hand and held-prop reaches and their public input refusals. */
export async function test_motions_authoring_reach_face(): Promise<void> {
  await checkHandContacts();
  await checkHeldContacts();
  await checkRefusals();
}

/**
 * Display the hand's anatomical contact at the face on the authored clock.
 *
 * Scenarios:
 * 1. The index tip touches the nose and the opposite palm covers a cheek.
 * 2. A wipe crosses the mouth in both directions and returns to its centre.
 * 3. Omitting release leaves the palm at the face through the last active sample.
 * 4. A backwards read preserves the same wrist and head at the same second.
 */
async function checkHandContacts(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const phases: Phases = facePhases(context);
  const cases: readonly IHandCase[] = [
    {
      contact: "touch",
      region: "nose",
      side: "right",
      surface: "indexTipRight",
    },
    { contact: "cover", region: "cheekLeft", side: "left", surface: "palmLeft" },
    { contact: "wipe", region: "mouth", side: "right", surface: "palmRight" },
  ];
  for (const { surface, ...act } of cases) {
    const part: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanReach.face(
      context,
      {
        ...act,
        phases,
        start: "arrive",
        ...(act.contact === "cover" ? {} : { end: "leave" as const }),
      },
    );
    const shown: Display = prepareShown(context, phases, part);
    const bearing = part.contacts.find(
      (window) => window.part === `${act.side}Hand`,
    );
    const finish: number = act.contact === "cover" ? phases.end : LEAVE;
    TestValidator.predicate(
      `${act.contact} records the authored window and arrival`,
      bearing !== undefined &&
        nclose(bearing.start * phases.end, ARRIVE) &&
        nclose(bearing.end * phases.end, finish) &&
        bearing.support.kind === "person" &&
        "region" in bearing.support &&
        bearing.support.region === act.region &&
        part.events.some((event) => event.name === "arrive" && nclose(event.time, ARRIVE)),
    );
    const entered: IAutoMovieResolvedBones = shown(0);
    const arrived: IAutoMovieResolvedBones = shown(ARRIVE);
    const lastActive: number = finish === phases.end ? finish - 1e-6 : finish;
    const final: IAutoMovieResolvedBones = shown(lastActive);
    TestValidator.predicate(
      `${act.contact} starts away from the target`,
      gap(body, entered, surface, act.region) > 0.05,
    );
    for (const [sample, seconds] of [
      [arrived, ARRIVE],
      [final, lastActive],
    ] as const) {
      const error: number = act.contact === "touch"
        ? gap(body, sample, surface, act.region)
        : Math.max(
            tangentGap(body, sample, surface, act.region),
            palmGap(body, sample, surface, act.region),
          );
      TestValidator.predicate(
        `${act.contact} reaches the site's skin at ${seconds} s (${error} m)`,
        error <= AutoMovieEngineFilmTolerance.SELF,
      );
    }
    if (act.contact === "cover")
      TestValidator.predicate(
        "the head flexes as the cover arrives",
        !qclose(
          bone(arrived, "head").worldRotation,
          bone(entered, "head").worldRotation,
          0.001,
        ),
      );
    if (act.contact === "wipe") {
      const first: IAutoMovieResolvedBones = shown(
        ARRIVE + (LEAVE - ARRIVE) / 4,
      );
      const second: IAutoMovieResolvedBones = shown(
        LEAVE - (LEAVE - ARRIVE) / 4,
      );
      // The performer faces +Z. The one-cycle wipe is on opposite sides of the
      // mouth at its two quarter points. Its outward normal gap stays at skin.
      const a: IAutoMovieVector3 = relativeSite(
        body,
        first,
        surface,
        act.region,
      );
      const b: IAutoMovieVector3 = relativeSite(
        body,
        second,
        surface,
        act.region,
      );
      const lift: number = Math.max(
        palmGap(body, first, surface, act.region),
        palmGap(body, second, surface, act.region),
      );
      TestValidator.predicate(
        `the two halves wipe opposite sides without lifting off the tangent plane (${lift} m)`,
        a.x * b.x < 0 &&
          Math.min(Math.abs(a.x), Math.abs(b.x)) > AutoMovieEngineFilmTolerance.SITE &&
          lift <= AutoMovieEngineFilmTolerance.SELF,
      );
    }
    const wrist = `${act.side}Hand` as const;
    shown(0);
    const replay: IAutoMovieResolvedBones = shown(ARRIVE);
    TestValidator.predicate(
      `${act.contact} replays after a backward read`,
      vclose(bone(arrived, wrist).worldPosition, bone(replay, wrist).worldPosition) &&
        qclose(bone(arrived, wrist).worldRotation, bone(replay, wrist).worldRotation) &&
        qclose(bone(arrived, "head").worldRotation, bone(replay, "head").worldRotation),
    );
  }
}

/**
 * Preserve the material contact of a cup and a phone in their acquired grips.
 *
 * Scenarios:
 * 1. The lip lies on the round cup's rim at contact and while the head tips.
 * 2. The phone's off-axis screen point meets the right ear.
 * 3. Custody continues for both props, and shuffling reads preserves the pose.
 */
async function checkHeldContacts(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const radius: number = 0.035;
  const rimHeight: number = 0.055;
  const graspAngle: number = (20 * Math.PI) / 180;
  const cupAxis: IAutoMovieVector3 = {
    x: -Math.sin(graspAngle),
    y: 0,
    z: Math.cos(graspAngle),
  };
  const cupRotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    AutoMovieEngineQuaternion.prepareAxisAngle(UP)(-20),
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(90),
  );
  const grip: IAutoMovieVector3 = body.surfaces.sockets.gripRight.point;
  const rimCentre: IAutoMovieVector3 = {
    x: grip.x,
    y: grip.y - 0.2 * body.measure.hand + radius,
    z: grip.z + 0.4 * body.measure.hand,
  };
  const cup: IAutoMovieRigidTransform = {
    position: AutoMovieEngineVector3.subtract(
      rimCentre,
      AutoMovieEngineVector3.scale(cupAxis, rimHeight),
    ),
    rotation: cupRotation,
  };
  const phone: IAutoMovieRigidTransform = {
    position: ORIGIN,
    rotation: IDENTITY,
  };
  const palm: IAutoMovieVector3 = body.surfaces.sockets.palmRight.point;
  const screen: IAutoMovieVector3 = {
    x: palm.x,
    y: palm.y - 0.025,
    z: palm.z + 0.006,
  };
  const fixtures: readonly IHeldCase[] = [
    {
      contact: "drink",
      region: "mouth",
      site: "lip",
      point: { x: 0, y: rimHeight, z: radius },
      normal: IDENTITY,
      carried: cup,
    },
    {
      contact: "phone",
      region: "earRight",
      site: "screen",
      point: screen,
      normal: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(
        180,
      ),
      carried: phone,
    },
  ];
  for (const fixture of fixtures) {
    const context: IAutoMovieMotionHumanActionContext = motionActionContext(
      body,
      {},
      {
        offset: 12,
        props: [heldProp(fixture.site, fixture.point, fixture.normal)],
        holds: { right: "prop" },
        carried: { right: fixture.carried },
        ...(fixture.contact === "drink"
          ? { uses: { right: { tip: "lip", at: "mouth", line: "square" } } }
          : {}),
      },
    );
    const phases: Phases = facePhases(context);
    const part: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanReach.face(
      context,
      {
        phases,
        start: "arrive",
        end: "leave",
        side: "right",
        region: fixture.region,
        contact: fixture.contact,
        prop: "prop",
      },
    );
    TestValidator.predicate(
      `${fixture.contact} keeps its acquired right-hand grip`,
      part.holds.some(
        (hold) => hold.side === "right" && hold.prop === "prop" && nclose(hold.start, 0),
      ),
    );
    const shown: Display = prepareShown(context, phases, part);
    const arrival: IAutoMovieResolvedBones = shown(ARRIVE);
    if (fixture.contact === "drink")
      TestValidator.predicate(
        "the head tilts after the cup arrives",
        !qclose(
          bone(arrival, "head").worldRotation,
          bone(shown(LEAVE), "head").worldRotation,
          0.001,
        ),
      );
    for (const t of [LEAVE, ARRIVE, (ARRIVE + LEAVE) / 2, ARRIVE]) {
      const bones: IAutoMovieResolvedBones = shown(t);
      const wrist: IAutoMovieResolvedBone = bone(bones, "rightHand");
      const at: IAutoMovieVector3 = site(body, bones, fixture.region);
      // Transform the target into the prop frame with the fixed entry grip.
      // The minimum distance to a circle is hypot(radial error, axial error).
      const inHand: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.inverse(wrist.worldRotation),
        AutoMovieEngineVector3.subtract(at, wrist.worldPosition),
      );
      const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.inverse(fixture.carried.rotation),
        AutoMovieEngineVector3.subtract(inHand, fixture.carried.position),
      );
      const distance: number = fixture.contact === "drink"
        ? Math.hypot(Math.hypot(local.x, local.z) - radius, local.y - rimHeight)
        : AutoMovieEngineVector3.distance(local, screen);
      TestValidator.predicate(
        `${fixture.contact} material contact at ${t} s`,
        distance <= AutoMovieEngineFilmTolerance.SITE,
      );
      if (t === ARRIVE)
        TestValidator.predicate(
          `${fixture.contact} wrist replays`,
          vclose(wrist.worldPosition, bone(arrival, "rightHand").worldPosition) &&
            qclose(wrist.worldRotation, bone(arrival, "rightHand").worldRotation),
        );
    }
  }
}

/**
 * Refuse inputs adjacent to supported reach and custody combinations.
 *
 * Scenarios:
 * 1. A phone to a cheek and a fingertip to the sternum refuse on region.
 * 2. Reversing the interval and collapsing a wipe refuse on end.
 * 3. An empty hand, a cup gripped for transport alone, and a held phone with
 *    a missing screen report typed affordance refusals.
 */
async function checkRefusals(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const phases: Phases = facePhases(context);
  const refuse = (
    overrides: Partial<IAutoMovieMotionHumanReach.IFace<Instant>>,
    input: IAutoMovieMotionHumanActionContext = context,
  ): AutoMovieMotionHumanRefusal | null =>
    captureRefusal(AutoMovieMotionHumanRefusal, () =>
      AutoMovieMotionHumanReach.face(input, {
        phases,
        start: "arrive",
        end: "leave",
        side: "right",
        region: "nose",
        contact: "touch",
        ...overrides,
      }),
    );
  TestValidator.equals(
    "a phone needs an ear",
    refuse({ contact: "phone", region: "cheekRight" })?.axis,
    "region",
  );
  TestValidator.equals(
    "the sternum is below the face",
    refuse({ region: "sternum" })?.axis,
    "region",
  );
  TestValidator.equals(
    "release before arrival",
    refuse({ end: "start" })?.axis,
    "end",
  );
  TestValidator.equals(
    "a wipe needs positive time",
    refuse({ contact: "wipe", end: "arrive" })?.axis,
    "end",
  );
  const call = { contact: "phone", region: "earRight", prop: "prop" } as const;
  TestValidator.equals(
    "an empty hand cannot present a phone",
    refuse(call)?.kind,
    "affordance",
  );

  const held: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    {
      props: [heldProp("lip", ORIGIN, IDENTITY)],
      holds: { right: "prop" },
      carried: { right: { position: ORIGIN, rotation: IDENTITY } },
    },
  );
  TestValidator.equals(
    "a drinking grip needs a mouth use",
    refuse({ contact: "drink", region: "mouth", prop: "prop" }, held)?.axis,
    "prop",
  );
  TestValidator.equals(
    "the phone's site must exist",
    refuse(call, held)?.axis,
    "point",
  );
}

type Instant = "start" | "approach" | "arrive" | "leave" | "end";
type Phases = IAutoMovieMotionHumanPhases<Instant>;
type Display = (t: number) => IAutoMovieResolvedBones;

interface IHandCase extends Pick<
  IAutoMovieMotionHumanReach.IFace<Instant>,
  "region" | "side" | "contact"
> {
  surface: AutoMovieHumanoidRegion;
}

interface IHeldCase extends Pick<
  IAutoMovieMotionHumanReach.IFace<Instant>,
  "region" | "contact"
> {
  site: string;
  point: IAutoMovieVector3;
  normal: IAutoMovieQuaternion;
  carried: IAutoMovieRigidTransform;
}

function facePhases(context: IAutoMovieMotionHumanActionContext): Phases {
  return AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "approach", length: ARRIVE, fixed: true, event: false },
      { name: "arrive", length: LEAVE - ARRIVE, fixed: true },
      { name: "leave", length: 2, fixed: true },
    ],
  });
}

function prepareShown(
  context: IAutoMovieMotionHumanActionContext,
  phases: Phases,
  part: IAutoMovieMotionHumanPreparedPart,
): Display {
  const { body, entry } = context;
  const motion = AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: preparedMotion.part(),
    parts: [part],
  });
  const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
  const pose = AutoMovieMotionHumanPosture.prepareDisplay(body);
  return (t: number): IAutoMovieResolvedBones => {
    const posture: IAutoMovieMotionHumanPosture = read(
      t,
      [],
      undefined,
      entry.posture,
    );
    return body.poseResolution.resolveMap(pose(posture));
  };
}

function bone(
  bones: IAutoMovieResolvedBones,
  name: keyof typeof AutoMovieEngineBoneIndex,
): IAutoMovieResolvedBone {
  return bones[AutoMovieEngineBoneIndex[name]]!;
}

function site(
  body: IAutoMovieMotionHumanBody,
  bones: IAutoMovieResolvedBones,
  region: AutoMovieHumanoidRegion,
): IAutoMovieVector3 {
  const frame = body.surfaces.regions[region];
  const at: IAutoMovieResolvedBone = bone(bones, frame.bone);
  return AutoMovieEngineVector3.add(
    at.worldPosition,
    AutoMovieEngineQuaternion.rotateVector(at.worldRotation, frame.point),
  );
}

function relativeSite(
  body: IAutoMovieMotionHumanBody,
  bones: IAutoMovieResolvedBones,
  hand: AutoMovieHumanoidRegion,
  face: AutoMovieHumanoidRegion,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.subtract(
    site(body, bones, hand),
    site(body, bones, face),
  );
}

function gap(
  body: IAutoMovieMotionHumanBody,
  bones: IAutoMovieResolvedBones,
  hand: AutoMovieHumanoidRegion,
  face: AutoMovieHumanoidRegion,
): number {
  return AutoMovieEngineVector3.length(relativeSite(body, bones, hand, face));
}

/** Compare the nominal effector and the target only along the face tangent. */
function tangentGap(
  body: IAutoMovieMotionHumanBody,
  bones: IAutoMovieResolvedBones,
  hand: AutoMovieHumanoidRegion,
  face: AutoMovieHumanoidRegion,
): number {
  return AutoMovieEngineVector3.length(tangentOffset(body, bones, hand, face));
}

/** Read the physical palm at the effector's projection on the target plane. */
function palmGap(
  body: IAutoMovieMotionHumanBody,
  bones: IAutoMovieResolvedBones,
  hand: AutoMovieHumanoidRegion,
  face: AutoMovieHumanoidRegion,
): number {
  const name = body.surfaces.regions[hand].bone;
  const wrist: IAutoMovieResolvedBone = bone(bones, name);
  const place = AutoMovieEngineRigidTransform.prepareCompose({
    position: wrist.worldPosition,
    rotation: wrist.worldRotation,
  });
  const point: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    site(body, bones, face),
    tangentOffset(body, bones, hand, face),
  );
  let distance: number = Infinity;
  for (const segment of body.colliders.segments) {
    if (segment.bone !== name) continue;
    const pose: IAutoMovieRigidTransform = place({
      position: segment.offset,
      rotation: segment.rotation,
    });
    for (const shape of segment.shapes)
      distance = Math.min(
        distance,
        AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance(shape)(pose)(point, point),
      );
  }
  return Math.abs(distance);
}

/** The measured displacement along the face, independent of collider depth. */
function tangentOffset(
  body: IAutoMovieMotionHumanBody,
  bones: IAutoMovieResolvedBones,
  hand: AutoMovieHumanoidRegion,
  face: AutoMovieHumanoidRegion,
): IAutoMovieVector3 {
  const frame = body.surfaces.regions[face];
  const axis: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineQuaternion.rotateVector(
      bone(bones, frame.bone).worldRotation,
      frame.normal,
    ),
  );
  const gap: IAutoMovieVector3 = relativeSite(body, bones, hand, face);
  return AutoMovieEngineVector3.subtract(
    gap,
    AutoMovieEngineVector3.scale(axis, AutoMovieEngineVector3.dot(gap, axis)),
  );
}

function heldProp(
  id: string,
  translation: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
): IAutoMovieMotionHumanProp {
  return {
    subject: "prop",
    frame: { position: ORIGIN, rotation: IDENTITY },
    points: {},
    affordances: [testAffordance(id, "surface", translation, rotation)],
  };
}
