import { AutoMovieGeometryTransform, AutoMovieGeometryVector3 } from "@automovie/geometry";
import { AutoMovieArchetypePuttingGreen } from "@automovie/archetypes";

import type { IAutoMovieMotionHumanPropFlight, IAutoMovieVector3 } from "@automovie/interface";
import { strict as assert } from "node:assert";

import { requireSceneResult } from "./requireSceneResult";
import { SceneArchetype } from "../scenes/package/SceneArchetype";
import type { checkSceneTakes } from "./checkSceneTakes";
import { sceneAffordanceFrame } from "./sceneAffordanceFrame";
import { checkBallYard } from "./checkBallYard";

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

function atBat(played: checkSceneTakes.IPlayed): void {
  const flights = played.performance.flights("baseball");
  assert.equal(flights.length, 2, "one ball is pitched and batted");
  const pitch = flights[0]!;
  const hit = flights[1]!;
  assert.equal(pitch.source.subject, "pit");
  assert.equal(hit.source.subject, "batter");
  assert(pitch.launch < hit.launch && pitch.end >= hit.launch, "the bat meets the incoming pitch");
  const bat = mount(played, "bat");
  const baseball = mount(played, "baseball");
  const fielderGlove = mount(played, "fielder-glove");
  contact(bat, baseball, hit, "bat", "strike");
  assert(pitch.published.velocity.z < 0 && hit.published.velocity.z > 0, "the bat sends the ball back into the field");
  assert(hit.capturedAt !== undefined && hit.capturedAt > hit.launch, "the fielder takes the ball out of play");
  assert.equal(hit.contact?.struck.kind, "ground");
  assert.equal(hit.contact?.outcome, "bounce");
  assert(hit.end < hit.capturedAt, "the ball bounces before it reaches the glove");
  const glove = fielderGlove(hit.capturedAt)("pocket").pose;
  const caught = baseball(hit.capturedAt)("grip");
  const diameter = caught.site.aperture;
  assert(diameter !== undefined && diameter > 0, "the caught ball declares its diameter");
  const gap = AutoMovieGeometryVector3.distance(glove.translation, caught.pose.translation);
  assert(gap <= diameter / 2 + CONTACT_POINT, `the live ball misses the glove's pocket by ${gap} m`);
}

function golf(played: checkSceneTakes.IPlayed): void {
  const drives = played.performance.flights("golfBall");
  const putts = played.performance.flights("puttBall");
  assert.equal(drives.length, 1, "the driver launches the ball once");
  assert.equal(putts.length, 1, "the putter launches the ball once");
  const drive = drives[0]!;
  const putt = putts[0]!;
  assert.equal(drive.source.subject, "g1");
  assert.equal(putt.source.subject, "g2");
  const driver = mount(played, "driver");
  const golfBall = mount(played, "golfBall");
  const putter = mount(played, "putter");
  const puttBall = mount(played, "puttBall");
  const teeMount = mount(played, "tee");
  const greenMount = mount(played, "green");
  contact(driver, golfBall, drive, "driver", "face");
  contact(putter, puttBall, putt, "putter", "face");
  const tee = teeMount(drive.launch)("seat").pose.translation;
  const ballBase = played.performance.prop("golfBall")(drive.launch).position;
  assert(AutoMovieGeometryVector3.distance(tee, ballBase) <= CONTACT_POINT, "the driver starts with the ball resting on its tee");
  assert(drive.published.velocity.y > 0, "the drive lifts off the tee");
  assert.equal(putt.published.velocity.y, 0, "the putt leaves level with the green");

  const cup = greenMount(played.performance.end)("cup").pose.translation;
  const ball = puttBall(played.performance.end)("grip").pose.translation;
  assert(
    Math.hypot(ball.x - cup.x, ball.z - cup.z) < AutoMovieArchetypePuttingGreen.CUP_DIAMETER / 2 && ball.y < cup.y,
    "the displayed ball finishes inside the cup",
  );
}

function hammer(played: checkSceneTakes.IPlayed): void {
  const flights = played.performance.flights("hammer");
  assert.equal(flights.length, 1, "the held hammer launches once after the rehearsal");
  const flight = flights[0]!;
  assert.equal(flight.source.subject, "thr");
  assert.equal(flight.launch, requireSceneResult(played.performance.time({ of: "hammer-release", event: "release" })));
  assert(flight.end > flight.launch, "the released hammer has an independent flight");
  assert(AutoMovieGeometryVector3.length(flight.published.velocity) > 0, "the held implement gives the release a tangent");
  const attitude = flight.published.attitude;
  assert(attitude?.kind === "spin" && attitude.rate > 0, "the released implement carries its spin into flight");
}

type PropAffordances = (seconds: number) => sceneAffordanceFrame.AtTime;

function contact(
  toolMount: PropAffordances,
  ballMount: PropAffordances,
  flight: IAutoMovieMotionHumanPropFlight.IFlight,
  tool: string,
  face: string,
): void {
  const working = toolMount(flight.launch)(face).pose;
  const ball = ballMount(flight.launch)("grip");
  const diameter: number | undefined = ball.site.aperture;
  assert(diameter !== undefined && diameter > 0, `${flight.prop} has no diameter`);
  const tangent: IAutoMovieVector3 = AutoMovieGeometryVector3.addScaled(
    working.translation,
    AutoMovieGeometryTransform.axis(working, "y"),
    diameter / 2,
  );
  const gap: number = AutoMovieGeometryVector3.distance(tangent, ball.pose.translation);
  assert(gap <= CONTACT_POINT, `${tool} misses ${flight.prop} by ${gap} m`);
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
