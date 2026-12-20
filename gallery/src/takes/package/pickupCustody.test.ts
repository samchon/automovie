import {
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometryMath,
  AutoMovieGeometryPhysics,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import { AutoMovieArchetypeBox } from "@automovie/archetypes";

import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanSegment,
  IAutoMoviePhysicalShape,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { AutoMovieMotionHumanObject, AutoMovieMotionHumanVerdicts } from "@automovie/motions";
import { assert, describe, test } from "vitest";

import { PlaygroundBodies } from "../../playground/package/PlaygroundBodies";
import { PlaygroundPerformance } from "../../playground/package/PlaygroundPerformance";
import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";
import { SceneTake } from "../../scenes/SceneTake";
import { GALLERY_MOTION_EXAMPLES } from "../../scenes/data/GALLERY_MOTION_EXAMPLES";
import { SCENES_ACTING } from "../../scenes/data/SCENES_ACTING";
import { SCENES_FIELD } from "../../scenes/data/SCENES_FIELD";
import { SCENES_GAMES } from "../../scenes/data/SCENES_GAMES";
import { SCENES_GESTURES } from "../../scenes/data/SCENES_GESTURES";
import { SCENES_HANDLING } from "../../scenes/data/SCENES_HANDLING";
import { SCENES_UPPER } from "../../scenes/data/SCENES_UPPER";
import { SCENES_WORKOUT } from "../../scenes/data/SCENES_WORKOUT";
import { SceneBuild } from "../../scenes/data/SceneBuild";
import type { IScene } from "../../scenes/structures/IScene";

/**
 * Real entries into custody: every load is taken up by the performer's own
 * `pickUp`, never seated in the hand by a fixture.
 *
 * A rigid grasp keeps the wrist's frame in the held prop's frame from the
 * closing of the grip until its release, as an attached body keeps the
 * transform captured at attachment (MoveIt `RobotState::attachBody`). The
 * planner's own `gripClosed` cue is not trusted: the displayed bones and the
 * displayed prop are read independently of it, as ozz's IK tests rebuild the
 * corrected chain instead of trusting the job's `reached` flag.
 *
 * Scenarios:
 *
 * 1. The carrying study's box is taken up by both hands of the scene body and
 *    then carried, carried as a box or turned in place.
 * 2. The washing study's sponge and the drop test's remote stay in the hand
 *    that took them up.
 * 3. The at-bat pitcher takes the floor ball up and keeps it in the hand to the
 *    pitch's release in every take.
 * 4. Neither arm passes into the body while taking up a scene prop.
 */
describe("pickup custody from the real entry", () => {
  const { act, object, person, to } = SceneBuild;
  const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };

  /*
   * The carrying study (`website/build/profileLoadFixtures.ts`): m1 at the
   * origin, the smallest stock box 100 mm below the elbow and one forearm
   * forward, both handles taken up without lift.
   */
  function carrying(action: SceneBuild.Action): IPlaygroundComposition {
    const y: number = 1.073;
    const z: number = 0.288;
    const bands = AutoMovieArchetypeBox.BANDS;
    return {
      version: 3,
      seed: action.name,
      performers: [person("a", "m1", 0, 0, 0, [
        act("pickUp", { prop: "load", handle: "left", hand: "left", lift: 0 }),
        act("pickUp", { prop: "load", handle: "right", hand: "right", lift: 0 }),
        action,
      ])],
      objects: [object("load", "createBox", undefined, 0, z, 0, y, {
        width: bands.width.minimum, height: bands.height.minimum, depth: bands.depth.minimum,
      })],
      mutuals: [],
    };
  }

  /** The carry's destination and level arrival, as the study authors them. */
  const CARRY = {
    prop: "load",
    leftSite: "left",
    rightSite: "right",
    to: to(0, 1.5),
    arrival: { position: { x: 0, y: 1.073, z: 0.288 + 1.5 }, rotation: IDENTITY },
  } as const;

  const CARRYING: readonly (readonly [string, SceneBuild.Action])[] = [
    ["carryBox", act("carryBox", CARRY)],
    ["carry", act("carry", { ...CARRY, type: "box" })],
    ["turn", act("turn", {
      prop: "load", leftSite: "left", rightSite: "right",
      facing: { type: "yaw", yaw: 90 }, seconds: 5,
    })],
  ];

  for (const [name, action] of CARRYING)
    test(`m1 takes the study box up in both hands and keeps it through ${name}`, () => {
      const film = build(carrying(action));
      const [left, right, carried] = film.performance.segments("a");
      assert.ok(left && right && carried);
      assert.strictEqual(carried.name, name);
      for (const [side, entry] of [["left", left], ["right", right]] as const)
        checkCustody(film, {
          subject: "a", side, prop: "load", entry,
          closed: instant(entry, "gripClosed"),
          released: film.performance.end,
        });
    });

  test("m1 takes the washing study's sponge up and keeps it through the scrub", () => {
    const shelf: number = 1.073 - 0.05;
    const pose = (x: number, y: number, z: number): IAutoMovieRigidTransform =>
      ({ position: { x, y, z }, rotation: IDENTITY });
    const film = build({
      version: 3,
      seed: "washDish",
      performers: [person("a", "m1", 0, 0, 0, [
        act("stand", { hold: 0.3 }),
        act("pickUp", { prop: "item", handle: "grip", hand: "right" }),
        act("washDish", {
          sponge: "item", side: "right",
          dish: { type: "world", transform: pose(-0.15, shelf - 0.055, 0.35) },
          contact: pose(0, 0, -0.04), far: pose(0, 0, 0.04), clear: pose(0, 0.05, -0.04),
          approachSeconds: 0.7, outSeconds: 0.4, backSeconds: 0.4, liftSeconds: 0.5,
        }),
      ])],
      objects: [object("item", "createCleaning", "sponge", -0.25, 0.3, 0, shelf)],
      mutuals: [],
    });
    const entry = film.performance.segments("a")[1]!;
    assert.strictEqual(entry.name, "pickUp");
    checkCustody(film, {
      subject: "a", side: "right", prop: "item", entry,
      closed: instant(entry, "gripClosed"),
      released: film.performance.end,
    });
  });

  for (const take of [0, 1, 2, 3])
    test(`the drop test's partner keeps the remote from its pickup to the opening hand in take ${take}`, () => {
      const film = build(wholeTake(scene(SCENES_HANDLING, "drop-test"), take));
      const entry = film.performance.segments("partner").find(({ name }) => name === "pickUp");
      // The release rides the stand as an overlay, on the cue the shutter syncs to.
      const release = film.performance.overlays("partner").find(({ name }) => name === "release");
      assert.ok(entry && release);
      checkCustody(film, {
        subject: "partner", side: "right", prop: "sample", entry,
        closed: instant(entry, "gripClosed"),
        released: instant(release, "open"),
      });
    });

  for (const take of [0, 1, 2, 3])
    test(`the at-bat pitcher keeps the floor ball from its pickup to the pitch's release in take ${take}`, () => {
      const film = build(wholeTake(scene(SCENES_GAMES, "at-bat"), take));
      const [entry, stand, pitch] = film.performance.segments("pit");
      assert.ok(entry && stand && pitch);
      assert.deepEqual([entry.name, stand.name, pitch.name], ["pickUp", "stand", "pass"]);
      checkCustody(film, {
        subject: "pit", side: "right", prop: "baseball", entry,
        closed: instant(entry, "gripClosed"),
        released: instant(pitch, "release"),
      });
    });

  /*
   * The scene props taken up by an arm that the planner once found crossing
   * the body: a barbell from its rack, two golf clubs standing on their soles,
   * a tray from a counter, four wine glasses around one table, a hat from a
   * counter and a ball from the floor.
   */
  const CROSSING: readonly (readonly [readonly IScene[], string, readonly string[]])[] = [
    [SCENES_WORKOUT, "barbell-platform", ["gia"]],
    [SCENES_GAMES, "golf", ["g1", "g2"]],
    [SCENES_ACTING, "tray-service", ["ana"]],
    [SCENES_GESTURES, "wine-toast", ["val", "wes", "xio", "yeo"]],
    [SCENES_UPPER, "upper-hat", ["tai"]],
    [GALLERY_MOTION_EXAMPLES, "collect-and-shoot", ["nia"]],
    [SCENES_FIELD, "shoot-around", ["eli"]],
    [SCENES_FIELD, "five-a-side", ["ali"]],
  ];

  for (const [list, id, subjects] of CROSSING)
    for (const take of [0, 1, 2, 3])
      test(`no arm passes into the body while ${subjects.join(", ")} take up props in ${id} take ${take}`, () => {
        const played = scene(list, id);
        const composition = wholeTake(played, take);
        const film = build(composition);
        for (const subject of subjects) {
          const performer = composition.performers.find((candidate) => candidate.subject === subject)!;
          const tangle = AutoMovieMotionHumanVerdicts.prepareTangle(PlaygroundBodies.get(performer.body).body);
          const bones = film.performance.bones(subject);
          const entries = film.performance.segments(subject).filter(({ name }) => name === "pickUp");
          assert.ok(entries.length > 0, `${subject} takes something up`);
          for (const entry of entries) {
            const steps: number = Math.max(1, Math.ceil((entry.end - entry.offset) * 240));
            for (let i: number = steps; i >= 0; --i) {
              const t: number = i === steps ? entry.end : entry.offset + (entry.end - entry.offset) * i / steps;
              for (const pair of tangle(bones(t)))
                if (ARM.test(pair.a) || ARM.test(pair.b))
                  assert.ok(pair.depth <= AutoMovieCoreFilmTolerance.SELF,
                    `${subject} ${pair.a} in ${pair.b} by ${pair.depth} m at ${t} s`);
            }
          }
        }
      });

  /** The arm's parts, either side. */
  const ARM: RegExp = /^(left|right)(UpperArm|LowerArm|Hand|Thumb|Index|Middle|Ring|Little)/u;
});

/** One custody to check: who holds what, from which entry, until when. */
interface ICustody {
  subject: string;
  side: AutoMovieHumanSide;
  prop: string;
  entry: IAutoMovieMotionHumanSegment;
  closed: number;
  released: number;
}

/** Prepare a composition and refuse with the package's own findings. */
function build(composition: IPlaygroundComposition): PlaygroundPerformance.IBuilt {
  const built = PlaygroundPerformance.prepare(composition);
  assert.ok(built.success, built.success ? undefined : JSON.stringify(built.errors));
  return built.value;
}

/** A played scene by its id. */
function scene(list: readonly IScene[], id: string): IScene {
  const found: IScene | undefined = list.find((candidate) => candidate.id === id);
  assert.ok(found?.composition, id);
  return found;
}

/** A film second of a named event of a segment. */
function instant(segment: IAutoMovieMotionHumanSegment, name: string): number {
  const event = segment.motion.events.find((candidate) => candidate.name === name);
  assert.ok(event, `${segment.name} ${name}`);
  return segment.offset + event.time;
}

/** A performer with no shared cue can still block a reach. Keep the entire take. */
function wholeTake(played: IScene, take: number): IPlaygroundComposition {
  return SceneTake.apply(played.composition!, played.takes[take]!);
}

/**
 * Check one hand's custody of a prop on the displayed film.
 *
 * Before the grip closes, the prop rests where it stood and the hand moves in
 * its frame. Once it closes and until it is released, the hand's frame in the
 * prop's frame stays within the contact site's held distance and attitude,
 * and no digit presses into the prop's material deeper than a part rests.
 */
function checkCustody(film: PlaygroundPerformance.IBuilt, custody: ICustody): void {
  const { performance, figures, models } = film;
  const { subject, side, prop, entry, closed, released } = custody;
  assert.ok(entry.offset < closed && closed < released, `${subject} closes on ${prop} before releasing it`);
  const figure = figures.find((candidate) => candidate.subject === subject)!;
  const body = PlaygroundBodies.get(figure.body).body;
  const model = models.get(prop);
  assert.ok(model, prop);
  const shapes: readonly IAutoMoviePhysicalShape[] =
    AutoMovieMotionHumanObject.prop(prop, model, { at: { x: 0, y: 0, z: 0 }, yaw: 0 }).shapes ?? [];
  assert.ok(shapes.length > 0, `${prop} has material`);
  const bones = performance.bones(subject);
  const frame = performance.prop(prop);
  const wrist: number = AutoMovieGeometryBoneIndex[`${side}Hand`];
  const held = (t: number): IAutoMovieRigidTransform => {
    const hand = bones(t)[wrist]!;
    return AutoMovieGeometryRigidTransform.prepareRelative(frame(t))({
      position: hand.worldPosition, rotation: hand.worldRotation,
    });
  };
  const digits = prepareDigits(body, side, shapes);
  const grasp: IAutoMovieRigidTransform = held(closed);
  const rest: IAutoMovieRigidTransform = frame(entry.offset);
  const owner = entry.context.prop(prop).holderAt;
  assert.ok(owner);
  // A second hand can steady the first without taking over ownership.
  const steady = entry.context.entry.holds[side === "left" ? "right" : "left"] === prop;
  const before = owner(AutoMovieGeometryMath.adjacentFloat64(closed, false));
  if (steady) {
    assert.strictEqual(before?.subject, subject);
    assert.notStrictEqual(before?.side, side);
  } else assert.strictEqual(before, undefined);
  const acquired = owner(AutoMovieGeometryMath.adjacentFloat64(closed, true));
  assert.strictEqual(acquired?.subject, subject);
  assert.strictEqual(acquired?.side, steady ? before?.side : side);
  assert.strictEqual(owner(AutoMovieGeometryMath.adjacentFloat64(released, false))?.subject, subject);
  if (released < performance.end)
    assert.strictEqual(owner(AutoMovieGeometryMath.adjacentFloat64(released, true)), undefined);
  // The prop waits where it stood while the hand comes to it, and the hand
  // travels in the prop's frame: the reader is not blind to a moving grasp.
  let approach: number = 0;
  const reach: number = Math.ceil((closed - entry.offset) * 240);
  for (let i: number = reach; i >= 0; --i) {
    const t: number = i === reach ? closed : entry.offset + (closed - entry.offset) * i / reach;
    assert.ok(AutoMovieGeometryVector3.distance(frame(t).position, rest.position) <= AutoMovieCoreFilmTolerance.REFINEMENT,
      `${prop} moved before the ${side} grip closed at ${t} s`);
    approach = Math.max(approach, AutoMovieGeometryVector3.distance(held(t).position, grasp.position));
  }
  assert.ok(approach > AutoMovieCoreFilmTolerance.SITE, `${side} hand approaches ${prop}`);
  const attitude: number = AutoMovieCoreFilmTolerance.SITE_ATTITUDE * Math.PI / 180;
  const steps: number = Math.ceil((released - closed) * 240);
  for (let i: number = steps; i >= 0; --i) {
    const t: number = i === steps ? released : closed + (released - closed) * i / steps;
    if (t > closed && t < released) assert.strictEqual(owner(t)?.subject, subject);
    const local: IAutoMovieRigidTransform = held(t);
    const slip: number = AutoMovieGeometryVector3.distance(local.position, grasp.position);
    const roll: number = AutoMovieGeometryQuaternion.angle(local.rotation, grasp.rotation);
    assert.ok(slip <= AutoMovieCoreFilmTolerance.SITE, `${side} hand slips ${slip} m on ${prop} at ${t} s`);
    assert.ok(roll <= attitude, `${side} hand turns ${roll} rad on ${prop} at ${t} s`);
    const { depth, thumb, finger } = digits(bones(t), frame(t));
    assert.ok(depth >= -AutoMovieCoreFilmTolerance.RIGID, `${side} digit ${depth} m inside ${prop} at ${t} s`);
    if (t < released) {
      assert.ok(thumb <= AutoMovieCoreFilmTolerance.SITE, `${side} thumb misses ${prop} by ${thumb} m at ${t} s`);
      assert.ok(finger <= AutoMovieCoreFilmTolerance.SITE, `${side} fingers miss ${prop} by ${finger} m at ${t} s`);
    }
  }
  assert.deepEqual(held(closed), grasp);
  assert.deepEqual(frame(entry.offset), rest);
}

/** Measure thumb and finger contact independently so a hovering hand cannot pass. */
function prepareDigits(
  body: ReturnType<typeof PlaygroundBodies.get>["body"],
  side: AutoMovieHumanSide,
  shapes: readonly IAutoMoviePhysicalShape[],
): (bones: IAutoMovieResolvedBones, frame: IAutoMovieRigidTransform) => {
  depth: number;
  thumb: number;
  finger: number;
} {
  const digit: RegExp = new RegExp(`^${side}(Thumb|Index|Middle|Ring|Little)`, "u");
  const pairs = body.profile.segments
    .filter(({ bone }) => digit.test(bone))
    .flatMap(({ bone, shapes: parts }) => parts.flatMap((part) => shapes.map((solid) => ({
      index: AutoMovieGeometryBoneIndex[bone as AutoMovieHumanoidBone],
      isThumb: bone.startsWith(`${side}Thumb`),
      distance: AutoMovieGeometryPhysics.preparePhysicalShapePairDistance(part, solid),
    }))));
  assert.ok(pairs.length > 0, `${side} digits`);
  return (bones, frame) => {
    let thumb: number = Infinity;
    let finger: number = Infinity;
    for (const { index, distance, isThumb } of pairs) {
      const part = bones[index]!;
      const gap = distance({ position: part.worldPosition, rotation: part.worldRotation }, frame);
      if (isThumb) thumb = Math.min(thumb, gap);
      else finger = Math.min(finger, gap);
    }
    return { depth: Math.min(thumb, finger), thumb, finger };
  };
}
