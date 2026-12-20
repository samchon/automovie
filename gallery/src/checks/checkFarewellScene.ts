import { AutoMovieCoreKinematics } from "@automovie/core";
import { AutoMovieGeometryBoneIndex, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanAuditMeasure,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanSegment,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanHandFrame,
  AutoMovieMotionHumanVerdicts,
} from "@automovie/motions";
import { strict as assert } from "node:assert";

import { PlaygroundPerformance } from "../playground/package/PlaygroundPerformance";
import type { IPlaygroundComposition } from "../playground/structures/IPlaygroundComposition";
import { SCENES_DAILY } from "../scenes/data/SCENES_DAILY";
import type { IScene } from "../scenes/structures/IScene";
import type { checkSceneTakes } from "./checkSceneTakes";
import { requireSceneResult } from "./requireSceneResult";

/** The face contact allowance in metres from the kiss law. */
const FACE: number = 0.005;

/** The hand contact and partner penetration allowance in metres. */
const TOUCH: number = 0.01;

/**
 * A tenth of a millisecond on either side distinguishes a pose jump from
 * motion.
 */
const STEP: number = 0.0001;

/** The landmarks that must remain continuous into and out of a held contact. */
const LANDMARKS: readonly AutoMovieHumanoidBone[] = [
  "hips",
  "head",
  "leftHand",
  "rightHand",
];

/** The three pairs of friends whose bodies must not pass into each other. */
const PAIRS: readonly IFriendPair[] = [
  { first: "tia", second: "val" },
  { first: "tia", second: "uli" },
  { first: "uli", second: "val" },
];

interface IFriendPair {
  first: string;
  second: string;
}

/**
 * Play all four authored Farewell takes. Read the actual mouth, cheek, forehead
 * and fist frames from the displayed skeletons at their events.
 *
 * Scenarios:
 *
 * 1. Tia's and Val's cheek kisses and Val's forehead kiss each meet their region
 *    through the hold and are apart at entry and exit, in that order.
 * 2. The fist bump and pinky promise each bring both fists together at the same
 *    instants, after the kisses, and part on the way in and out.
 * 3. Uli waits for Val's hand to clear, pats the left shoulder and rests a
 *    palm on the right without moving either foot. Tia's exit ends the cut.
 * 4. No two friends pass into each other, and every segment boundary is
 *    continuous.
 * 5. Val moved 0.7 m away makes Tia's cheek kiss refuse on its region.
 *
 * Scenarios 1 to 4 read each of the four takes as its job plays it; the probe
 * checks the scene's four takes and plays scenario 5.
 */
export namespace checkFarewellScene {
  /** The played takes scenarios 1 to 4 read: all four authored takes. */
  export const READERS: readonly checkSceneTakes.IReader[] = [
    {
      scene: "farewell",
      takes: [0, 1, 2, 3],
      read: (played: checkSceneTakes.IPlayed): void =>
        checkTake(played.performance, played.scene.composition!),
    },
  ];

  /** The scene's four playing takes, and scenario 5. */
  export function probe(): void {
    const scene: IScene | undefined = SCENES_DAILY.find(
      (candidate: IScene): boolean => candidate.id === "farewell",
    );
    assert(scene?.composition);
    const composition: IPlaygroundComposition = scene.composition;
    assert.equal(scene.refusedUntil, undefined);
    assert.equal(scene.takes.length, 4);

    const distant: IPlaygroundComposition = structuredClone(composition);
    const val: IPlaygroundComposition.IPerformer | undefined =
      distant.performers.find(
        (person: IPlaygroundComposition.IPerformer): boolean =>
          person.subject === "val",
      );
    assert(val);
    val.z += 0.7;
    const refused = PlaygroundPerformance.prepare(distant);
    assert.equal(refused.success, false);
    assert(refused.errors.some(
      (error) =>
        error.domain === "motion" &&
        error.performer === "tia" &&
        error.act === "cheekKiss" &&
        error.axis === "region",
    ));
  }
}

/** Check one take's kisses, hand meetings, clearances and continuity. */
function checkTake(
  film: IAutoMovieMotionHumanPerformance.IView,
  composition: IPlaygroundComposition,
): void {
  const tia: readonly IAutoMovieMotionHumanSegment[] = film.segments("tia");
  const val: readonly IAutoMovieMotionHumanSegment[] = film.segments("val");
  const first: number = kiss(film, "tia", "val", "cheekKiss", "cheekLeft");
  const second: number = kiss(film, "val", "tia", "cheekKiss", "cheekLeft");
  const forehead: number = kiss(film, "val", "tia", "foreheadKiss", "forehead");
  assert(
    first < second && second < forehead,
    "the three kisses are distinct beats",
  );
  let lastContact: number = forehead;
  for (const name of ["fistBump", "pinkyPromise"]) {
    const a: IAutoMovieMotionHumanSegment = named(tia, name);
    const b: IAutoMovieMotionHumanSegment = named(val, name);
    const meet: number = at(a, "meet");
    const rebound: number = at(a, "rebound");
    assert(
      lastContact < meet && meet < rebound,
      name + " is a separate held contact",
    );
    lastContact = rebound;
    assert(Math.abs(meet - at(b, "meet")) < 1e-9);
    assert(Math.abs(rebound - at(b, "rebound")) < 1e-9);
    function gap(seconds: number): number {
      return AutoMovieGeometryVector3.distance(
        fist(film, "tia", seconds),
        fist(film, "val", seconds),
      );
    }
    assert(
      [meet, (meet + rebound) / 2, rebound].every(
        (seconds: number): boolean => gap(seconds) <= TOUCH,
      ),
      name + " brings both displayed fists together",
    );
    assert(
      gap(Math.min(a.entryTime, b.entryTime)) > TOUCH &&
        gap(Math.max(a.end, b.end)) > TOUCH,
      name + " separates on the way in and out",
    );
  }
  for (const { first: a, second: b } of PAIRS) {
    const audit: IAutoMovieMotionHumanAuditMeasure =
      requireSceneResult(AutoMovieMotionHumanVerdicts.partner(
        {
          end: film.end,
          bones: (subject) => film.bones(subject),
          segments: (subject) => film.segments(subject).map((segment) => ({
            ...segment, plan: segment.motion,
          })),
        },
        { subject: a, body: body(film, a) },
        { subject: b, body: body(film, b) },
      )).worst;
    if (!(audit.value <= TOUCH))
      assert.fail(
        `${audit.where} penetrates by ${audit.value} m at ${audit.time} s. ` +
          [a, b].map((subject: string): string =>
            describeSupport(film, subject, audit.time),
          ).join(". "),
      );
  }
  const uli: readonly IAutoMovieMotionHumanSegment[] = film.segments("uli");
  const pat: IAutoMovieMotionHumanSegment = named(uli, "shoulderPat");
  const comfort: IAutoMovieMotionHumanSegment = named(uli, "comfort");
  assert(
    pat.entryTime >= named(val, "handOnHeart").end,
    "the shoulder approach follows hand release",
  );
  assert(at(comfort, "ready") >= at(pat, "relax"), "comfort follows the pat");
  const stance: IAutoMovieResolvedBones = film.bones("uli")(pat.entryTime);
  checkShoulder(film, pat, "left", stance);
  checkShoulder(film, comfort, "right", stance);
  named(tia, "blownKissSend");
  assert.equal(tia.at(-1)?.name, "trudge");
  assert.equal(val.at(-1)?.name, "handOnHeart");
  assert(Math.abs(film.end - named(tia, "trudge").end) < 1e-9);
  for (const { subject } of composition.performers) {
    for (const segment of film.segments(subject))
      continuous(film, subject, segment.entryTime, segment.end);
    assert(film.bones(subject)(film.end)[AutoMovieGeometryBoneIndex.head]);
  }
}

/** Locate a failed overlap in each person's action and world support. */
function describeSupport(
  film: IAutoMovieMotionHumanPerformance.IView,
  subject: string,
  seconds: number,
): string {
  const segments: readonly IAutoMovieMotionHumanSegment[] = film.segments(subject);
  let current: IAutoMovieMotionHumanSegment | undefined;
  for (const segment of segments) {
    if (segment.entryTime > seconds) break;
    current = segment;
  }
  const action: string = current === undefined
    ? "initial stance"
    : `${current.name} [${current.entryTime}, ${current.end}]${seconds > current.end ? " held" : ""}`;
  const read = film.bones(subject);
  const entry: IAutoMovieResolvedBones = read(current?.entryTime ?? 0);
  const shown: IAutoMovieResolvedBones = read(seconds);
  const points: string[] = (["hips", "leftToes", "rightToes"] as const).map((bone) => {
    const index = AutoMovieGeometryBoneIndex[bone];
    const point: IAutoMovieVector3 = shown[index]!.worldPosition;
    const travel: number = AutoMovieGeometryVector3.distance(entry[index]!.worldPosition, point);
    return `${bone} (${point.x}, ${point.y}, ${point.z}) moved ${travel} m from entry`;
  });
  return `${subject} ${action}, ${points.join(", ")}`;
}

/** Both approaches and releases keep the same stance through the hand change. */
function checkShoulder(
  film: IAutoMovieMotionHumanPerformance.IView,
  action: IAutoMovieMotionHumanSegment,
  side: "left" | "right",
  stance: IAutoMovieResolvedBones,
): void {
  const seconds: number = at(action, "ready");
  const release: number = at(action, "relax");
  const read = film.bones("uli");
  const bonesAtContact = read(seconds);
  const palm: IAutoMovieVector3 = AutoMovieMotionHumanHandFrame.prepareOf(
    body(film, "uli"), side, "palm",
  )(bonesAtContact).point;
  const shoulder: IAutoMovieHumanoidSurfaces.IFrame = body(film, "val").surfaces
    .regions[side === "left" ? "shoulderLeft" : "shoulderRight"];
  const radius: number | undefined = shoulder.radius;
  assert(radius !== undefined, `Val's ${side} shoulder supplies a contact radius`);
  const site = AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(shoulder)(
    film.bones("val")(seconds)[AutoMovieGeometryBoneIndex[shoulder.bone]]!,
  );
  const gap: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
    palm,
    site.point,
  );
  const normal: number = AutoMovieGeometryVector3.dot(gap, site.normal);
  const tangent: number = AutoMovieGeometryVector3.length(
    AutoMovieGeometryVector3.subtract(
      gap,
      AutoMovieGeometryVector3.scale(site.normal, normal),
    ),
  );
  assert(Math.abs(normal) <= TOUCH, `the palm is ${normal} m off the shoulder`);
  assert(
    tangent <= radius,
    `the palm lies outside the shoulder by ${tangent - radius} m`,
  );
  for (const time of [
    action.entryTime,
    (action.entryTime + seconds) / 2,
    seconds,
    (seconds + release) / 2,
    release,
    (release + action.end) / 2,
    action.end,
  ]) {
    const frame = time === seconds ? bonesAtContact : read(time);
    for (const toe of ["leftToes", "rightToes"] as const) {
      const index = AutoMovieGeometryBoneIndex[toe];
      const drift: number = AutoMovieGeometryVector3.distance(
        stance[index]!.worldPosition,
        frame[index]!.worldPosition,
      );
      assert(drift <= TOUCH, `${action.name} ${toe} moved ${drift} m at ${time} s`);
    }
  }
}

/**
 * Check that one performer's kiss meets the partner's region through its hold
 * and is apart from it at entry and exit.
 *
 * @returns The film second the lips part.
 */
function kiss(
  film: IAutoMovieMotionHumanPerformance.IView,
  actor: string,
  target: string,
  name: string,
  region: AutoMovieHumanoidRegion,
): number {
  const segment: IAutoMovieMotionHumanSegment = named(
    film.segments(actor),
    name,
  );
  const contact: number = at(segment, "contact");
  const part: number = at(segment, "part");
  assert(contact < part, name + " holds");
  function gap(seconds: number): number {
    return AutoMovieGeometryVector3.distance(
      skin(film, actor, "mouth", seconds),
      skin(film, target, region, seconds),
    );
  }
  assert(
    [contact, (contact + part) / 2, part].every(
      (seconds: number): boolean => gap(seconds) <= FACE,
    ),
    name + " meets " + region + " through the hold",
  );
  assert(
    gap(segment.entryTime) > FACE && gap(segment.end) > FACE,
    name + " separates at entry and exit",
  );
  return part;
}

/** The first segment of an action. */
function named(
  segments: readonly IAutoMovieMotionHumanSegment[],
  name: string,
): IAutoMovieMotionHumanSegment {
  const segment: IAutoMovieMotionHumanSegment | undefined = segments.find(
    (candidate: IAutoMovieMotionHumanSegment): boolean =>
      candidate.name === name,
  );
  assert(segment, name + " is in the authored take");
  return segment;
}

/** The film second of a named action event. */
function at(segment: IAutoMovieMotionHumanSegment, name: string): number {
  const event: IAutoMovieMotionEvent | undefined = segment.motion.events.find(
    (candidate: IAutoMovieMotionEvent): boolean => candidate.name === name,
  );
  assert(event, segment.name + " supplies " + name);
  return segment.offset + event.time;
}

/** A performer's body. */
function body(
  film: IAutoMovieMotionHumanPerformance.IView,
  subject: string,
): IAutoMovieMotionHumanBody {
  return film.segments(subject)[0]!.context.body;
}

/** A named facial skin point in the displayed pose. */
function skin(
  film: IAutoMovieMotionHumanPerformance.IView,
  subject: string,
  region: AutoMovieHumanoidRegion,
  seconds: number,
): IAutoMovieVector3 {
  const frame: IAutoMovieHumanoidSurfaces.IFrame = body(film, subject).surfaces
    .regions[region];
  return AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(frame)(
    film.bones(subject)(seconds)[AutoMovieGeometryBoneIndex[frame.bone]]!,
  );
}

/** The contact surface of the closed right hand. */
function fist(
  film: IAutoMovieMotionHumanPerformance.IView,
  subject: string,
  seconds: number,
): IAutoMovieVector3 {
  return AutoMovieMotionHumanHandFrame.prepareAt(
    film, subject, "right", "fist", "fist",
  )(seconds).point;
}

/** No landmark jumps across a segment boundary inside the film. */
function continuous(
  film: IAutoMovieMotionHumanPerformance.IView,
  subject: string,
  entry: number,
  exit: number,
): void {
  for (const seconds of [entry, exit]) {
    if (seconds <= 0 || seconds >= film.end) continue;
    const prior: IAutoMovieResolvedBones =
      film.bones(subject)(seconds - STEP);
    const next: IAutoMovieResolvedBones = film.bones(
      subject,
    )(seconds + STEP);
    for (const site of LANDMARKS) {
      const distance: number = AutoMovieGeometryVector3.distance(
        prior[AutoMovieGeometryBoneIndex[site]]!.worldPosition,
        next[AutoMovieGeometryBoneIndex[site]]!.worldPosition,
      );
      assert(
        distance <= FACE,
        subject + " " + site + " jumps " + distance + " m",
      );
    }
  }
}
