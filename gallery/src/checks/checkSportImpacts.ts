import { AutoMovieArchetypePuttingGreen } from "@automovie/archetypes";
import {
  AutoMovieGeometryFilmToleranceOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMoviePerformanceReader,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";

import { SceneArchetype } from "../scenes/package/SceneArchetype";
import { FILM_FPS } from "../takes/FILM_FPS";
import { readPerformance } from "../takes/package/readPerformance";
import { checkBallYard } from "./checkBallYard";
import type { checkSceneTakes } from "./checkSceneTakes";
import { sceneAffordanceFrame } from "./sceneAffordanceFrame";

/** The stock `contact.point` allowance at a displayed strike, in metres. */
const CONTACT_POINT: number = 0.001;

/** The normal scene job reads actual material contact and ball ownership. */
export namespace checkSportImpacts {
  /** Check ball transfers and releases on their played takes. */
  export const READERS: readonly checkSceneTakes.IReader[] = [
    { scene: "ball-yard", takes: [0, 1, 2, 3], read: checkBallYard },
    { scene: "at-bat", takes: [0, 1, 2, 3], read: atBat },
    { scene: "golf", takes: [0], read: golf },
    { scene: "throwing-circle", takes: [0], read: hammer },
  ];
}

function releasesOf(
  performance: IAutoMoviePerformanceReader,
  prop: string,
): readonly IAutoMoviePerformanceReader.IInteraction[] {
  return performance.interactions
    .filter((event) => event.kind === "release" && event.object === prop)
    .slice()
    .sort((a, b) => a.filmSecond - b.filmSecond);
}

function launchVelocity(
  performance: IAutoMoviePerformanceReader,
  release: IAutoMoviePerformanceReader.IInteraction,
  prop: string,
): IAutoMovieVector3 {
  if (release.velocity !== null) return release.velocity;
  const flight = readPerformance.sample(performance, release.filmSecond).flights.find(
    (candidate) => candidate.prop === prop,
  );
  assert(flight !== undefined, `${prop} has a flight velocity at ${release.filmSecond} s`);
  return flight.state.velocity;
}

function atBat(played: checkSceneTakes.IPlayed): void {
  const flights = releasesOf(played.performance, "baseball");
  assert.equal(flights.length, 2, "one ball is pitched and batted");
  const pitch = flights[0]!;
  const hit = flights[1]!;
  assert.equal(pitch.actor, "pit");
  assert.equal(hit.actor, "batter");
  assert(pitch.filmSecond < hit.filmSecond, "the bat meets the incoming pitch");
  const bat = mount(played, "bat");
  const baseball = mount(played, "baseball");
  const fielderGlove = mount(played, "fielder-glove");
  contact(bat, baseball, "baseball", hit.filmSecond, "bat", "strike");
  const pitchVelocity = launchVelocity(played.performance, pitch, "baseball");
  const hitVelocity = launchVelocity(played.performance, hit, "baseball");
  assert(
    pitchVelocity.x * hitVelocity.x + pitchVelocity.z * hitVelocity.z < 0,
    "the bat sends the ball back against the pitch",
  );
  const caught = played.performance.custody.find(
    (row) => row.prop === "baseball" && row.interval.start > hit.filmSecond,
  );
  assert(caught !== undefined && caught.interval.start > hit.filmSecond, "the fielder takes the ball out of play");
  const bounce = played.performance.interactions.find(
    (event) =>
      (event.kind === "contact" || event.kind === "hit") &&
      event.object === "baseball" &&
      event.filmSecond > hit.filmSecond &&
      event.outcome === "bounce",
  );
  assert(bounce !== undefined, "the batted ball bounces on the ground");
  assert(bounce.target === null || bounce.target === "ground", "the bounce strikes the ground");
  assert(bounce.filmSecond < caught.interval.start, "the ball bounces before it reaches the glove");
  const glove = fielderGlove(caught.interval.start)("pocket").pose;
  const ballSite = baseball(caught.interval.start)("grip");
  const diameter = ballSite.site.aperture;
  assert(diameter !== undefined && diameter > 0, "the caught ball declares its diameter");
  const gap = AutoMovieGeometryVector3.distance(glove.translation, ballSite.pose.translation);
  assert(gap <= diameter / 2 + CONTACT_POINT, `the live ball misses the glove's pocket by ${gap} m`);
}

function golf(played: checkSceneTakes.IPlayed): void {
  const drives = releasesOf(played.performance, "golfBall");
  const putts = releasesOf(played.performance, "puttBall");
  assert.equal(drives.length, 1, "the driver launches the ball once");
  assert.equal(putts.length, 1, "the putter launches the ball once");
  const drive = drives[0]!;
  const putt = putts[0]!;
  assert.equal(drive.actor, "g1");
  assert.equal(putt.actor, "g2");
  const driver = mount(played, "driver");
  const golfBall = mount(played, "golfBall");
  const putter = mount(played, "putter");
  const puttBall = mount(played, "puttBall");
  const teeMount = mount(played, "tee");
  const greenMount = mount(played, "green");
  contact(driver, golfBall, "golfBall", drive.filmSecond, "driver", "face");
  contact(putter, puttBall, "puttBall", putt.filmSecond, "putter", "face");
  const tee = teeMount(drive.filmSecond)("seat").pose.translation;
  const ballBase = readPerformance.prop(played.performance, "golfBall")(drive.filmSecond).position;
  assert(AutoMovieGeometryVector3.distance(tee, ballBase) <= CONTACT_POINT, "the driver starts with the ball resting on its tee");
  assert(launchVelocity(played.performance, drive, "golfBall").y > 0, "the drive lifts off the tee");
  assert.equal(launchVelocity(played.performance, putt, "puttBall").y, 0, "the putt leaves level with the green");

  const end = played.performance.interval.end;
  const cup = greenMount(end)("cup").pose.translation;
  const ball = puttBall(end)("grip").pose.translation;
  assert(
    Math.hypot(ball.x - cup.x, ball.z - cup.z) < AutoMovieArchetypePuttingGreen.CUP_DIAMETER / 2 && ball.y < cup.y,
    "the displayed ball finishes inside the cup",
  );
}

function hammer(played: checkSceneTakes.IPlayed): void {
  const flights = releasesOf(played.performance, "hammer");
  assert.equal(flights.length, 1, "the held hammer launches once after the rehearsal");
  const flight = flights[0]!;
  assert.equal(flight.actor, "thr");
  assert.equal(flight.filmSecond, readPerformance.instant(played.performance, "hammer-release", "release"));
  const end = played.performance.interval.end;
  assert(end > flight.filmSecond, "the released hammer has an independent flight");
  checkRelease(readPerformance.prop(played.performance, "hammer"), flight.filmSecond);
}

/** Seconds on either side of a release over which a rate is read. */
const RATE_STEP: number = 1e-4;

/**
 * Check that a released body leaves with the motion it had in the hand: its
 * velocity and its turning just before and just after the release differ by no
 * more than a contact site may stray over one film frame.
 *
 * @param at The body's world frame at a film second.
 * @param release The film second it leaves the hand.
 * @throws AssertionError When it was still, or its motion breaks at the release.
 */
export function checkRelease(at: (time: number) => IAutoMovieRigidTransform, release: number): void {
  const [before, held, after] = [release - RATE_STEP, release, release + RATE_STEP].map(at) as [
    IAutoMovieRigidTransform, IAutoMovieRigidTransform, IAutoMovieRigidTransform,
  ];
  const rate = (from: IAutoMovieRigidTransform, to: IAutoMovieRigidTransform): IAutoMovieVector3 =>
    AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.subtract(to.position, from.position), 1 / RATE_STEP);
  const turn = (from: IAutoMovieRigidTransform, to: IAutoMovieRigidTransform): IAutoMovieRigidTransform["rotation"] =>
    AutoMovieGeometryQuaternion.multiply(to.rotation, AutoMovieGeometryQuaternion.inverse(from.rotation));
  const swung: IAutoMovieVector3 = rate(before, held);
  const spun: IAutoMovieRigidTransform["rotation"] = turn(before, held);
  const travel: number = AutoMovieGeometryVector3.length(swung) / FILM_FPS;
  assert(travel > AutoMovieGeometryFilmToleranceOperations.FILM_SITE, "the hands swing the implement up to its release");
  const jump: number = AutoMovieGeometryVector3.distance(swung, rate(held, after)) / FILM_FPS;
  assert(
    jump <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
    `the released implement leaves the hand's motion by ${jump} m a frame`,
  );
  const twist: number = AutoMovieGeometryQuaternion.angle(spun, turn(held, after)) /
    AutoMovieGeometryQuaternion.DEG2RAD / RATE_STEP / FILM_FPS;
  assert(
    twist <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE_ATTITUDE,
    `the released implement leaves the hand's turning by ${twist} degrees a frame`,
  );
}

type PropAffordances = (seconds: number) => sceneAffordanceFrame.AtTime;

function contact(
  toolMount: PropAffordances,
  ballMount: PropAffordances,
  prop: string,
  launch: number,
  tool: string,
  face: string,
): void {
  const working = toolMount(launch)(face).pose;
  const ball = ballMount(launch)("grip");
  const diameter: number | undefined = ball.site.aperture;
  assert(diameter !== undefined && diameter > 0, `${prop} has no diameter`);
  const tangent: IAutoMovieVector3 = AutoMovieGeometryVector3.addScaled(
    working.translation,
    AutoMovieGeometryTransform.axis(working, "y"),
    diameter / 2,
  );
  const gap: number = AutoMovieGeometryVector3.distance(tangent, ball.pose.translation);
  assert(gap <= CONTACT_POINT, `${tool} misses ${prop} by ${gap} m`);
}

/** Build one prop's rest model and affordance reader once for the check. */
function mount(
  played: checkSceneTakes.IPlayed,
  subject: string,
): PropAffordances {
  const object = played.composition.objects?.find((item) => item.subject === subject);
  assert(object, `${played.scene.id} has no ${subject}`);
  return sceneAffordanceFrame.prepare(played.performance, SceneArchetype.model(object), subject);
}
