import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanProp,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeBox,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanHand,
  AutoMovieMotionHumanHandFrame,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";
import { ZERO } from "../internal/reference-frames/ZERO";

const X: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
/** Exercise the fixed zipper and button preparations. */
export async function test_motions_authoring_hand_fasten(): Promise<void> {
  await checkZipper();
  await checkButton();
  await checkFlatPlacket();
}
const APPROACH: number = 1;
const DONE: number = 2;
const RETURNED: number = 3;
const STROKE: number = 0.026;
const WIDTH: number = 0.008;

const FIXTURE: string = "fastener";

/**
 * An oriented flat button passes through a fixed placket on its named faces.
 *
 * Scenarios:
 * 1. Both pads follow their own face of the box across the aperture.
 * 2. The box's side edges intrude by 1.75 mm at passage, and reversal
 *    withdraws the same material on the same stroke.
 * 3. Narrowing the slot by 1 mm refuses the 2.25 mm intrusion.
 *
 * @evidence contracts/development/common.md#meaningful-documentation State the faces, direction and boundary that the case checks.
 * @evidence contracts/development/testing.md#behavioral-verification Call Hand.fasten then read its drives, posed button and displayed pads through public entries.
 * @evidence contracts/development/testing.md#independent-expectations Use the box's authored half extents, the known slot width and closed-form stroke shares to derive the expectations.
 */
async function checkFlatPlacket(): Promise<void> {
  const fixture: IFastenFixture = await fastenFixture();
  const axis: IAutoMovieVector3 = fixture.axis;
  const rotation: IAutoMovieResolvedBone["worldRotation"] = AutoMovieEngineMath.rotationBetween(
    UP,
    axis,
  );
  const through: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    rotation,
    { x: 0, y: 0, z: 1 },
  );
  const available: number = AutoMovieEngineVector3.dot(
    AutoMovieEngineVector3.subtract(fixture.wrist.worldPosition, fixture.centre),
    axis,
  );
  const centre: IAutoMovieVector3 = shifted(
    fixture.centre,
    axis,
    Math.min(0, available - WIDTH),
  );
  const halfExtents: IAutoMovieVector3 = { x: 0.011, y: WIDTH / 2, z: 0.008 };
  const box: IAutoMoviePhysicalShapeBox = {
    id: "hardware",
    kind: "box",
    halfExtents,
    material: "button",
    transform: { position: centre, rotation },
  };
  const thumb: IAutoMovieAffordance = {
    ...site("face", "surface", shifted(centre, axis, halfExtents.y), axis, "slider"),
    materialPart: box.id,
  };
  const index: IAutoMovieAffordance = {
    ...site("reverse-face", "surface", shifted(centre, axis, -halfExtents.y), AutoMovieEngineVector3.scale(axis, -1), "slider"),
    materialPart: box.id,
  };
  const midplane: IAutoMovieVector3 = shifted(centre, through, STROKE / 2);
  const opening: IAutoMovieAffordance = {
    id: "slot",
    kind: "aperture",
    extent: null,
    materialPart: "placket",
    width: 2 * (halfExtents.x - 0.00175),
    height: 0.014,
    frame: {
      translation: shifted(midplane, axis, -0.007),
      rotation,
      scale: { x: 1, y: 1, z: 1 },
    },
  };
  const context: IAutoMovieMotionHumanActionContext = withFixture(
    fixture,
    [thumb, index, opening],
    0,
    [box],
    through,
  );
  const request: IAutoMovieMotionHumanHand.IFasten<Instant> = {
    ...fixture.request,
    fastener: {
      type: "button",
      button: target(thumb.id),
      opposite: target(index.id),
      opening: target(opening.id),
    },
  };
  const part: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanHand.fasten(
    context,
    request,
  );
  const reverse: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanHand.fasten(
    withFixture(fixture, [thumb, index, opening], STROKE, [box], through),
    { ...request, direction: "open" },
  );
  TestValidator.equals(
    "contacts keep the distinct material site ids",
    part.contacts.map(({ support }) =>
      support.kind === "prop" ? support.point : undefined,
    ),
    [thumb.id, index.id],
  );
  const read: (t: number) => IAutoMoviePose = displayed(context, part);
  const thumbPad = AutoMovieMotionHumanHandFrame.prepareOfPose(
    context.body,
    "right",
    "thumbPad",
  );
  const indexPad = AutoMovieMotionHumanHandFrame.prepareOfPose(
    context.body,
    "right",
    "indexPad",
  );
  const material = context.prop(FIXTURE).prop.articulate!;
  const slotPoint = AutoMovieEngineRigidTransform.prepareLocalPoint({
    position: opening.frame.translation,
    rotation,
  });
  for (const [time, share] of [
    [2, 1],
    [1.25, 53 / 512],
    [1.5, 0.5],
    [1, 0],
    [1.5, 0.5],
  ] as const) {
    const travel: number = driveAt(part.drives[0]!.travel, time);
    TestValidator.predicate(`both directions replay the stroke at ${time} s`,
      nclose(travel, STROKE * share, 1e-10) &&
        nclose(driveAt(reverse.drives[0]!.travel, time), STROKE * (1 - share), 1e-10),
    );
    const shown: IAutoMoviePose = read(time);
    for (const [face, pad] of [
      [thumb, thumbPad],
      [index, indexPad],
    ] as const) {
      const moved: IAutoMovieVector3 = shifted(
        face.frame.translation,
        through,
        STROKE * share,
      );
      TestValidator.predicate(
        `the pad meets ${face.id} at ${time} s`,
        AutoMovieEngineVector3.distance(moved, pad(shown).point) <= AutoMovieEngineFilmTolerance.SITE,
      );
    }
    const place = AutoMovieEngineRigidTransform.preparePoint(
      material({ slider: travel }).shapes![0]!.transform,
    );
    for (const sign of [-1, 1] as const) {
      const edge: IAutoMovieVector3 = slotPoint(
        place({ x: sign * halfExtents.x, y: 0, z: 0 }),
      );
      TestValidator.predicate(`the ${sign} material edge passes the slot at ${time} s`,
        nclose(edge.z, STROKE * (share - 0.5), 1e-10) &&
          nclose(sign * edge.x - opening.width! / 2, 0.00175, 1e-10) &&
          (time !== APPROACH && time !== DONE || Math.abs(edge.z) > halfExtents.z),
      );
    }
  }
  TestValidator.equals(
    "a slot 1 mm narrower refuses the adjacent material penetration",
    refusal(() =>
      AutoMovieMotionHumanHand.fasten(
        withFixture(
          fixture,
          [
            thumb,
            index,
            {
              ...opening,
              width: opening.width! - 0.001,
            },
          ],
          0,
          [box],
          through,
        ),
        request,
      ),
    ),
    ["affordance", "fastener.opening"],
  );
}

/**
 * A zipper's two pads stay on its opposed faces while the slider moves.
 *
 * Scenarios:
 *
 * 1. A partly drawn slider advances to an absolute travel at the prescribed
 *    speed profile. The displayed pads meet both moving faces.
 * 2. Out-of-order reads keep the same pad positions and final drive.
 * 3. Co-facing sites, travel just past the stop and coinciding phases refuse.
 */
async function checkZipper(): Promise<void> {
  const fixture: IFastenFixture = await fastenFixture();
  const base: number = 0.01;
  const thumb: IAutoMovieAffordance = site(
    "thumb",
    "surface",
    shifted(fixture.centre, fixture.axis, WIDTH / 2),
    fixture.axis,
    "slider",
  );
  const index: IAutoMovieAffordance = site(
    "index",
    "surface",
    shifted(fixture.centre, fixture.axis, -WIDTH / 2),
    AutoMovieEngineVector3.scale(fixture.axis, -1),
    "slider",
  );
  const context: IAutoMovieMotionHumanActionContext = withFixture(
    fixture,
    [thumb, index],
    base,
  );
  const fastener: IAutoMovieMotionHumanHand.IFastener = {
    type: "zip",
    pull: [target("thumb"), target("index")],
    articulation: "slider",
    travel: STROKE,
  };
  const request: IAutoMovieMotionHumanHand.IFasten<Instant> = {
    ...fixture.request,
    fastener,
    direction: "open",
  };
  const part: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanHand.fasten(
    context,
    request,
  );
  const read: (t: number) => IAutoMoviePose = displayed(context, part);
  const thumbPad = AutoMovieMotionHumanHandFrame.prepareOfPose(
    context.body,
    "right",
    "thumbPad",
  );
  const indexPad = AutoMovieMotionHumanHandFrame.prepareOfPose(
    context.body,
    "right",
    "indexPad",
  );
  const drive: IAutoMovieMotionHumanPreparedCurve = part.drives[0]!.travel;
  TestValidator.predicate(
    "two contacts share exactly the worked interval",
    part.contacts.length === 2 &&
      part.contacts.every((contact) =>
        nclose(contact.start, 1 / 3) && nclose(contact.end, 2 / 3) &&
        contact.support.kind === "prop" && contact.support.carries === false,
      ),
  );
  TestValidator.equals(
    "the drive belongs to the slider",
    part.drives[0]!.articulation,
    "slider",
  );
  TestValidator.predicate(
    "pinched and fastened use the authored instants",
    part.events.length === 2 && part.events[0]!.name === "pinched" &&
      nclose(part.events[0]!.time, APPROACH) && part.events[1]!.name === "fastened" &&
      nclose(part.events[1]!.time, DONE),
  );
  const quarter: IAutoMovieVector3 = thumbPad(read(1.25)).point;
  for (const [time, share] of [
    [2, 1],
    [1.25, 53 / 512],
    [1, 0],
    [1.75, 459 / 512],
    [1.25, 53 / 512],
  ] as const) {
    const expected: number = base + (STROKE - base) * share;
    const shown: IAutoMoviePose = read(time);
    TestValidator.predicate(
      `the degree-five stroke advances the slider at ${time} s`,
      nclose(driveAt(drive, time), expected, 1e-10),
    );
    for (const [pad, face, sign] of [
      [thumbPad, thumb, 1],
      [indexPad, index, -1],
    ] as const) {
      const surface: IAutoMovieMotionHumanHand.IFrame = pad(shown);
      const point: IAutoMovieVector3 = shifted(
        face.frame.translation,
        X,
        expected,
      );
      TestValidator.predicate(
        `the ${face.id} pad meets its face at ${time} s`,
        AutoMovieEngineVector3.distance(surface.point, point) <= AutoMovieEngineFilmTolerance.SITE &&
          AutoMovieEngineVector3.dot(surface.normal, fixture.axis) * sign < -0.98,
      );
    }
  }
  TestValidator.predicate(
    "the quarter-second pad position replays",
    vclose(thumbPad(read(1.25)).point, quarter),
  );
  TestValidator.predicate(
    "the released slider stays at its end",
    nclose(driveAt(drive, RETURNED), STROKE),
  );
  const skewed: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.prepareAxisAngle(across(fixture.axis))(9),
    AutoMovieEngineVector3.scale(fixture.axis, -1),
  );
  const slanted: IAutoMovieAffordance = site(
    "index",
    "surface",
    index.frame.translation,
    skewed,
    "slider",
  );
  TestValidator.equals(
    "a 9 degree tilt fails the 0.99 opposing projection",
    refusal(() =>
      AutoMovieMotionHumanHand.fasten(
        withFixture(fixture, [thumb, slanted], base),
        request,
      ),
    ),
    ["affordance", "fastener.pull"],
  );
  TestValidator.equals(
    "a travel just beyond the upper stop refuses",
    refusal(() =>
      AutoMovieMotionHumanHand.fasten(context, {
        ...request,
        fastener: { ...fastener, travel: STROKE + 0.0001 },
      }),
    ),
    ["parameter", "fastener.travel"],
  );
  TestValidator.equals(
    "the stroke must begin after the approach",
    refusal(() =>
      AutoMovieMotionHumanHand.fasten(context, { ...request, time: "start" }),
    ),
    ["parameter", "at"],
  );
}

/**
 * A button's swept sphere crosses the aperture within the film bound.
 *
 * Scenarios:
 *
 * 1. The sphere goes from wholly behind to wholly in front of the aperture.
 *    At its midplane the worst overlap is 1.75 mm.
 * 2. The reversed drive returns the sphere through the same hole.
 * 3. A 2.25 mm overlap and a working face facing away from the hand refuse.
 */
async function checkButton(): Promise<void> {
  const fixture: IFastenFixture = await fastenFixture();
  const axis: IAutoMovieVector3 = fixture.axis;
  const sliderAxis: IAutoMovieVector3 = across(axis);
  const available: number = AutoMovieEngineVector3.dot(
    AutoMovieEngineVector3.subtract(fixture.wrist.worldPosition, fixture.centre),
    axis,
  );
  const centreAtRest: IAutoMovieVector3 = shifted(
    fixture.centre,
    axis,
    Math.min(0, available - WIDTH),
  );
  const face: IAutoMovieAffordance = site(
    "face",
    "surface",
    shifted(centreAtRest, axis, WIDTH / 2),
    axis,
    "slider",
  );
  const opening: IAutoMovieAffordance = {
    ...site("opening", "circular-aperture", shifted(centreAtRest, sliderAxis, STROKE / 2), sliderAxis),
    radius: WIDTH / 2 - 0.00175,
  };
  const sphere: IAutoMoviePhysicalShape = {
    id: "hardware",
    kind: "sphere",
    radius: WIDTH / 2,
    material: "button",
    transform: {
      position: centreAtRest,
      rotation: AutoMovieEngineQuaternion.identity(),
    },
  };
  const context: IAutoMovieMotionHumanActionContext = withFixture(
    fixture,
    [face, opening],
    0,
    [sphere],
    sliderAxis,
  );
  const request: IAutoMovieMotionHumanHand.IFasten<Instant> = {
    ...fixture.request,
    fastener: {
      type: "button",
      button: target("face"),
      opening: target("opening"),
    },
  };
  const close: IAutoMovieMotionHumanPreparedCurve = AutoMovieMotionHumanHand.fasten(
    context,
    request,
  ).drives[0]!.travel;
  const openContext: IAutoMovieMotionHumanActionContext = withFixture(
    fixture,
    [face, opening],
    STROKE,
    [sphere],
    sliderAxis,
  );
  const open: IAutoMovieMotionHumanPreparedCurve = AutoMovieMotionHumanHand.fasten(
    openContext,
    { ...request, direction: "open" },
  ).drives[0]!.travel;
  const posed: NonNullable<IAutoMovieMotionHumanProp["articulate"]> = context.prop(
    FIXTURE,
  ).prop.articulate!;
  for (const [time, share] of [
    [2, 1],
    [1.5, 0.5],
    [1, 0],
    [1.25, 53 / 512],
    [1.5, 0.5],
  ] as const) {
    const centre: IAutoMovieVector3 = posed({
      slider: driveAt(close, time),
    }).shapes![0]!.transform.position;
    const plane: number = AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.subtract(centre, opening.frame.translation),
      sliderAxis,
    );
    TestValidator.predicate(
      `the material centre is on its independent quintic at ${time} s`,
      nclose(plane, STROKE * (share - 0.5), 1e-10) &&
        nclose(driveAt(open, time), STROKE * (1 - share), 1e-10),
    );
    const section: number = Math.sqrt(
      Math.max(0, (WIDTH / 2) ** 2 - plane ** 2),
    );
    TestValidator.predicate(
      `the sphere clears the aperture at ${time} s`,
      section - opening.radius! <= AutoMovieEngineFilmTolerance.RIGID,
    );
  }
  TestValidator.equals(
    "a further half millimetre of overlap refuses",
    refusal(() =>
      AutoMovieMotionHumanHand.fasten(
        withFixture(
          fixture,
          [face, { ...opening, radius: opening.radius! - 0.0005 }],
          0,
          [sphere],
          sliderAxis,
        ),
        request,
      ),
    ),
    ["affordance", "fastener.opening"],
  );
  const reversed: IAutoMovieVector3 = AutoMovieEngineVector3.scale(axis, -1);
  const away: IAutoMovieAffordance = site(
    "face",
    "surface",
    shifted(centreAtRest, reversed, WIDTH / 2),
    reversed,
    "slider",
  );
  TestValidator.equals(
    "an outward face on the far side of the button refuses",
    refusal(() =>
      AutoMovieMotionHumanHand.fasten(
        withFixture(fixture, [away, opening], 0, [sphere], sliderAxis),
        request,
      ),
    ),
    ["affordance", "fastener.button"],
  );
}

type Instant = "start" | "approach" | "pinch" | "release" | "end";

interface IFastenFixture {
  context: IAutoMovieMotionHumanActionContext;
  request: Omit<IAutoMovieMotionHumanHand.IFasten<Instant>, "fastener">;
  centre: IAutoMovieVector3;
  axis: IAutoMovieVector3;
  wrist: IAutoMovieResolvedBone;
}

/** Stage the target near the pads of a bent arm's authored entry pose. */
async function fastenFixture(): Promise<IFastenFixture> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const posture: IAutoMovieMotionHumanPosture = {
    root: ZERO,
    yaw: 0,
    pitch: 0,
    roll: 0,
    limbs: {},
    joints: {
      rightUpperArm: [35, 22, 0],
      rightLowerArm: [75, 0, 0],
      rightIndexProximal: [60, 0, 0],
      rightIndexIntermediate: [70, 0, 0],
      rightIndexDistal: [30, 0, 0],
      rightThumbProximal: [30, 0, 0],
      rightThumbDistal: [25, 0, 0],
    },
  };
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    { posture, offset: 4 },
  );
  const thumb: IAutoMovieMotionHumanHand.IFrame = AutoMovieMotionHumanHandFrame.prepareOfPose(body, "right", "thumbPad")(
    context.entry.pose,
  );
  const index: IAutoMovieMotionHumanHand.IFrame = AutoMovieMotionHumanHandFrame.prepareOfPose(body, "right", "indexPad")(
    context.entry.pose,
  );
  const phases: IAutoMovieMotionHumanPhases<Instant> = AutoMovieMotionHumanPhases.sequence(
    context,
    {
      phases: [
        { name: "approach", length: APPROACH, fixed: true },
        { name: "pinch", length: DONE - APPROACH, fixed: true },
        { name: "release", length: RETURNED - DONE, fixed: true },
      ],
    },
  );
  return {
    context,
    request: {
      phases,
      side: "right",
      start: "start",
      time: "pinch",
      holdEnd: "release",
      end: "end",
    },
    centre: shifted(
      index.point,
      AutoMovieEngineVector3.subtract(thumb.point, index.point),
      0.5,
    ),
    axis: AutoMovieEngineVector3.normalize(index.normal),
    wrist: body.poseResolution.prepareBones(["rightHand"]).map(context.entry.pose)[AutoMovieEngineBoneIndex.rightHand]!,
  };
}

/** A fixed prop whose material moves along model X with the slider. */
function withFixture(
  fixture: IFastenFixture,
  sites: readonly IAutoMovieAffordance[],
  rest: number,
  shapes: readonly IAutoMoviePhysicalShape[] = [],
  axis: IAutoMovieVector3 = X,
): IAutoMovieMotionHumanActionContext {
  const restSlider: IAutoMovieAffordance = site("slider", "slider", ZERO, UP);
  const slider: IAutoMovieAffordance = {
    ...restSlider,
    frame: {
      ...restSlider.frame,
      rotation: AutoMovieEngineMath.rotationBetween(X, axis),
    },
    parts: ["hardware"],
    travel: STROKE,
  };
  const affordances: readonly IAutoMovieAffordance[] = [slider, ...sites];
  const prop: IAutoMovieMotionHumanProp = {
    subject: FIXTURE,
    frame: { position: ZERO, rotation: AutoMovieEngineQuaternion.identity() },
    points: {},
    fixed: true,
    affordances,
    shapes,
    articulate: (state: Readonly<Record<string, number>>): IAutoMovieMotionHumanProp.IPosed => ({
      affordances: affordances.map(
        (affordance: IAutoMovieAffordance): IAutoMovieAffordance =>
          affordance.rides === "slider"
            ? {
                ...affordance,
                frame: {
                  ...affordance.frame,
                  translation: shifted(
                    affordance.frame.translation,
                    axis,
                    state.slider ?? 0,
                  ),
                },
              }
            : affordance,
      ),
      shapes: shapes.map(
        (shape: IAutoMoviePhysicalShape): IAutoMoviePhysicalShape => ({
          ...shape,
          transform: {
            ...shape.transform,
            position: shifted(shape.transform.position, axis, state.slider ?? 0),
          },
        }),
      ),
    }),
  };
  return {
    ...fixture.context,
    prop: () => ({
      prop,
      frame: () => prop.frame,
      state: () => ({ slider: rest }),
    }),
  };
}

/** Evaluate the drive's public scalar polynomial independently of the evaluator. */
function driveAt(curve: IAutoMovieMotionHumanPreparedCurve, time: number): number {
  const seconds: number = Math.max(
    0,
    Math.min(time - curve.times[0]!, curve.times[1]! - curve.times[0]!),
  );
  return curve.coefficients.reduce(
    (sum: number, value: number, degree: number): number => sum + value * seconds ** degree,
    0,
  );
}

/** Evaluate the part on the same displayed entry used to place the test prop. */
function displayed(context: IAutoMovieMotionHumanActionContext, part: IAutoMovieMotionHumanPreparedPart): (t: number) => IAutoMoviePose {
  const read: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> =
    AutoMovieMotionHumanEvaluator.prepareRead(context.body, {
      ...part,
      end: RETURNED,
      interrupts: {},
    });
  const display: ReturnType<typeof AutoMovieMotionHumanPosture.prepareDisplay> =
    AutoMovieMotionHumanPosture.prepareDisplay(
      context.body,
      context.entry.pose,
    );
  return (t: number): IAutoMoviePose => display(
    read(t, [], undefined, context.entry.posture),
  );
}

function site(
  id: string, kind: IAutoMovieAffordance["kind"], translation: IAutoMovieVector3, normal: IAutoMovieVector3, rides?: string,
): IAutoMovieAffordance {
  return {
    id,
    kind,
    extent: null,
    frame: {
      translation,
      rotation: AutoMovieEngineMath.rotationBetween(UP, normal),
      scale: { x: 1, y: 1, z: 1 },
    },
    ...(rides === undefined ? {} : { rides }),
  };
}

function shifted(point: IAutoMovieVector3, axis: IAutoMovieVector3, distance: number): IAutoMovieVector3 {
  return AutoMovieEngineVector3.addScaled(point, axis, distance);
}

function across(axis: IAutoMovieVector3): IAutoMovieVector3 {
  return AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineMath.rotationBetween(UP, axis),
    X,
  );
}

function target(site: string): IAutoMovieMotionFrameTargetSite {
  return { type: "site", entity: FIXTURE, site };
}

function refusal(run: () => unknown): readonly [string, string] | null {
  const error: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    run,
  );
  return error === null ? null : [error.kind, error.axis];
}
