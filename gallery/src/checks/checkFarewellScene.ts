import type { AutoMovieCompiler } from "@automovie/compiler";
import {
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometryFilmToleranceOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanVerdicts,
  IAutoMoviePerformanceReader,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanHandFrame } from "@automovie/motions";
import assert from "node:assert/strict";

import { PlaygroundPerformance } from "../playground/package/PlaygroundPerformance";
import type { IPlaygroundComposition } from "../playground/structures/IPlaygroundComposition";
import { SCENES_DAILY } from "../scenes/data/SCENES_DAILY";
import type { IScene } from "../scenes/structures/IScene";
import { FILM_FPS } from "../takes/FILM_FPS";
import { readPerformance } from "../takes/package/readPerformance";
import type { checkSceneTakes } from "./checkSceneTakes";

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
 * 2. The fist bump brings both fists and the pinky promise both little fingers
 *    together at the same instants, after the kisses, and part on the way in and
 *    out.
 * 3. Uli waits for Val's hand to clear, pats the left shoulder and rests a
 *    palm on the right without moving either foot. Tia's exit ends the cut.
 * 4. No two friends pass into each other, and every segment boundary is
 *    continuous.
 * 5. Val moved 0.7 m away puts Tia's cheek kiss out of the solver's reach.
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
        checkTake(played.compiler, played.performance, played.composition),
    },
  ];

  /** The scene's four playing takes, and scenario 5. */
  export function probe(): void {
    const scene: IScene | undefined = SCENES_DAILY.find(
      (candidate: IScene): boolean => candidate.id === "farewell",
    );
    assert(scene?.composition);
    const composition: IPlaygroundComposition = scene.composition;
    assert.equal(scene.takes.length, 4);

    const distant: IPlaygroundComposition = structuredClone(composition);
    const val: IPlaygroundComposition.IPerformer | undefined =
      distant.performers.find(
        (person: IPlaygroundComposition.IPerformer): boolean =>
          person.subject === "val",
      );
    assert(val);
    val.z += 0.7;
    const missed = PlaygroundPerformance.prepare(distant);
    assert(!missed.success);
    assert(missed.value !== null, "the pair is drawn without the kiss it cannot reach");
    // Only a solver's verdict carries a termination, so an action that no law
    // plays does not count as out of reach.
    assert(missed.errors.some(
      (error) =>
        error.domain === "compiler" &&
        error.location?.subject === "tia" &&
        error.location.act === "cheekKiss" &&
        error.termination !== undefined,
    ));
  }
}

/** Check one take's kisses, hand meetings, clearances and continuity. */
function checkTake(
  compiler: AutoMovieCompiler,
  film: IAutoMoviePerformanceReader,
  composition: IPlaygroundComposition,
): void {
  const tia = readPerformance.actions(film, "tia", false);
  const val = readPerformance.actions(film, "val", false);
  const first: number = kiss(compiler, composition, film, "tia", "val", "cheekKiss", "cheekLeft");
  const second: number = kiss(compiler, composition, film, "val", "tia", "cheekKiss", "cheekLeft");
  const forehead: number = kiss(compiler, composition, film, "val", "tia", "foreheadKiss", "forehead");
  assert(
    first < second && second < forehead,
    "the three kisses are distinct beats",
  );
  let lastContact: number = forehead;
  // Two fists bump, two little fingers hook.
  for (const [name, surface] of [["fistBump", "fist"], ["pinkyPromise", "littlePad"]] as const) {
    const tiaHand = prepareHand(compiler, composition, film, "tia", surface);
    const valHand = prepareHand(compiler, composition, film, "val", surface);
    const a = named(tia, name);
    const b = named(val, name);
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
        tiaHand(seconds),
        valHand(seconds),
      );
    }
    assert(
      [meet, (meet + rebound) / 2, rebound].every(
        (seconds: number): boolean => gap(seconds) <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
      ),
      name + " brings both displayed hands together",
    );
    assert(
      gap(Math.min(a.entry, b.entry)) > AutoMovieGeometryFilmToleranceOperations.FILM_SITE &&
        gap(Math.max(a.interval.end, b.interval.end)) > AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
      name + " separates on the way in and out",
    );
  }
  const people = composition.performers.map(({ subject }) => subject);
  const shaped = PlaygroundPerformance.prepare(composition, undefined, undefined, false, {
    keypoints: people,
    shapes: people,
    mass: people,
  }, compiler);
  if (!shaped.success) throw new Error(JSON.stringify(shaped.errors));
  const verdicts = readPerformance.humanVerdicts(compiler, shaped.value.performance, FILM_FPS);
  if (!verdicts.success) throw new Error(JSON.stringify(verdicts.errors));
  for (const { first: a, second: b } of PAIRS) {
    const pairKey = `${a}+${b}`;
    const reverseKey = `${b}+${a}`;
    const hit: IAutoMovieMotionHumanVerdicts.IFinding | undefined =
      verdicts.value.findings.find(
      (finding) =>
        finding.check === "partner" &&
        (finding.subject === pairKey || finding.subject === reverseKey),
    );
    if (hit !== undefined)
      assert.fail(
        `${hit.where} penetrates by ${hit.value} m, over ${hit.limit} m, at ${hit.time} s. ` +
          [a, b].map((subject: string): string =>
            describeSupport(film, subject, hit.time),
          ).join(". "),
      );
  }
  const uli = readPerformance.actions(film, "uli", false);
  const pat = named(uli, "shoulderPat");
  const comfort = named(uli, "comfort");
  assert(
    pat.entry >= named(val, "handOnHeart").interval.end,
    "the shoulder approach follows hand release",
  );
  assert(at(comfort, "ready") >= at(pat, "relax"), "comfort follows the pat");
  const stance: IAutoMovieResolvedBones = readPerformance.bones(film, "uli")(pat.entry);
  checkShoulder(compiler, composition, film, pat, "left", stance);
  checkShoulder(compiler, composition, film, comfort, "right", stance);
  named(tia, "blownKissSend");
  assert.equal(tia.at(-1)?.program, "trudge");
  assert.equal(val.at(-1)?.program, "handOnHeart");
  assert(Math.abs(film.interval.end - named(tia, "trudge").interval.end) < 1e-9);
  for (const { subject } of composition.performers) {
    for (const segment of readPerformance.actions(film, subject, false))
      continuous(film, subject, segment.entry, segment.interval.end);
    assert(readPerformance.bones(film, subject)(film.interval.end)[AutoMovieGeometryBoneIndex.head]);
  }
}

/** Locate a failed overlap in each person's action and world support. */
function describeSupport(
  film: IAutoMoviePerformanceReader,
  subject: string,
  seconds: number,
): string {
  const segments = readPerformance.actions(film, subject, false);
  let current: IAutoMoviePerformanceReader.IAction | undefined;
  for (const segment of segments) {
    if (segment.entry > seconds) break;
    current = segment;
  }
  const action: string = current === undefined
    ? "initial stance"
    : `${current.program} [${current.entry}, ${current.interval.end}]${seconds > current.interval.end ? " held" : ""}`;
  const read = readPerformance.bones(film, subject);
  const entry: IAutoMovieResolvedBones = read(current?.entry ?? 0);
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
  compiler: AutoMovieCompiler,
  composition: IPlaygroundComposition,
  film: IAutoMoviePerformanceReader,
  action: IAutoMoviePerformanceReader.IAction,
  side: "left" | "right",
  stance: IAutoMovieResolvedBones,
): void {
  const seconds: number = at(action, "ready");
  const release: number = at(action, "relax");
  const read = readPerformance.bones(film, "uli");
  const bonesAtContact = read(seconds);
  const uliBody = readPerformance.bodyOf(composition, "uli");
  const valBody = readPerformance.bodyOf(composition, "val");
  const palmSite = readPerformance.prepareBoneSite(
    compiler,
    uliBody,
    AutoMovieMotionHumanHandFrame.site(side, "palm"),
    "uli",
  );
  const palm: IAutoMovieVector3 = palmSite.at(bonesAtContact).point;
  const shoulderSite = readPerformance.prepareBoneSite(
    compiler,
    valBody,
    side === "left" ? "shoulderLeft" : "shoulderRight",
    "val",
  );
  const radius: number | undefined = shoulderSite.site.radius;
  assert(radius !== undefined, `Val's ${side} shoulder supplies a contact radius`);
  const site = shoulderSite.at(readPerformance.bones(film, "val")(seconds));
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
  assert(Math.abs(normal) <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE, `the palm is ${normal} m off the shoulder`);
  assert(
    tangent <= radius,
    `the palm lies outside the shoulder by ${tangent - radius} m`,
  );
  for (const time of [
    action.entry,
    (action.entry + seconds) / 2,
    seconds,
    (seconds + release) / 2,
    release,
    (release + action.interval.end) / 2,
    action.interval.end,
  ]) {
    const frame = time === seconds ? bonesAtContact : read(time);
    for (const toe of ["leftToes", "rightToes"] as const) {
      const index = AutoMovieGeometryBoneIndex[toe];
      const drift: number = AutoMovieGeometryVector3.distance(
        stance[index]!.worldPosition,
        frame[index]!.worldPosition,
      );
      assert(drift <= AutoMovieGeometryFilmToleranceOperations.FILM_SLIP, `${action.program} ${toe} moved ${drift} m at ${time} s`);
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
  compiler: AutoMovieCompiler,
  composition: IPlaygroundComposition,
  film: IAutoMoviePerformanceReader,
  actor: string,
  target: string,
  name: string,
  region: AutoMovieHumanoidRegion,
): number {
  const segment = named(readPerformance.actions(film, actor, false), name);
  const contact: number = at(segment, "contact");
  const part: number = at(segment, "part");
  assert(contact < part, name + " holds");
  const actorMouth = readPerformance.prepareBoneSite(compiler, readPerformance.bodyOf(composition, actor), "mouth", actor);
  const targetRegion = readPerformance.prepareBoneSite(compiler, readPerformance.bodyOf(composition, target), region, target);
  const actorBones = readPerformance.bones(film, actor);
  const targetBones = readPerformance.bones(film, target);
  function gap(seconds: number): number {
    return AutoMovieGeometryVector3.distance(
      actorMouth.at(actorBones(seconds)).point,
      targetRegion.at(targetBones(seconds)).point,
    );
  }
  assert(
    [contact, (contact + part) / 2, part].every(
      (seconds: number): boolean => gap(seconds) <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
    ),
    name + " meets " + region + " through the hold",
  );
  assert(
    gap(segment.entry) > AutoMovieGeometryFilmToleranceOperations.FILM_SITE &&
      gap(segment.interval.end) > AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
    name + " separates at entry and exit",
  );
  return part;
}

/** The first segment of an action. */
function named(
  segments: readonly IAutoMoviePerformanceReader.IAction[],
  name: string,
): IAutoMoviePerformanceReader.IAction {
  const segment = segments.find(
    (candidate): boolean => candidate.program === name,
  );
  assert(segment, name + " is in the authored take");
  return segment;
}

/** The film second of a named action event. */
function at(segment: IAutoMoviePerformanceReader.IAction, name: string): number {
  return readPerformance.eventTime(segment, name);
}

/** A contact surface of the right hand. */
function prepareHand(
  compiler: AutoMovieCompiler,
  composition: IPlaygroundComposition,
  film: IAutoMoviePerformanceReader,
  subject: string,
  surface: "fist" | "littlePad",
): (seconds: number) => IAutoMovieVector3 {
  const body = readPerformance.bodyOf(composition, subject);
  const site = readPerformance.prepareBoneSite(compiler, body, AutoMovieMotionHumanHandFrame.site("right", surface), subject);
  const bones = readPerformance.bones(film, subject);
  return (seconds: number): IAutoMovieVector3 => site.at(bones(seconds)).point;
}

/**
 * No landmark jumps across a segment boundary inside the film: the step over
 * the boundary is no longer than the equal steps beside it, but for a change of
 * speed that a hand held to a site could not show over one film frame.
 */
function continuous(
  film: IAutoMoviePerformanceReader,
  subject: string,
  entry: number,
  exit: number,
): void {
  const read = readPerformance.bones(film, subject);
  const allowed: number = AutoMovieGeometryFilmToleranceOperations.FILM_SITE * 2 * STEP * FILM_FPS;
  for (const seconds of [entry, exit]) {
    if (seconds <= 3 * STEP || seconds >= film.interval.end - 3 * STEP) continue;
    const poses: readonly IAutoMovieResolvedBones[] = [-3, -1, 1, 3].map(
      (steps: number): IAutoMovieResolvedBones => read(seconds + steps * STEP),
    );
    for (const site of LANDMARKS) {
      const index: number = AutoMovieGeometryBoneIndex[site];
      const [before, across, after] = [0, 1, 2].map((at: number): number =>
        AutoMovieGeometryVector3.distance(
          poses[at]![index]!.worldPosition,
          poses[at + 1]![index]!.worldPosition,
        )) as [number, number, number];
      const jump: number = across - Math.max(before, after);
      assert(
        jump <= allowed,
        subject + " " + site + " jumps " + jump + " m beyond its own motion at " + seconds + " s",
      );
    }
  }
}
