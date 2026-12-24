import { AutoMovieCompiler } from "@automovie/compiler";
import {
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometryFilmToleranceOperations,
  AutoMovieGeometryPhysics,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMoviePerformanceReader,
  IAutoMoviePhysicalShape,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { afterAll, assert, describe, test } from "vitest";

import { prepareGalleryModel } from "../../archetypes/prepareGalleryModel";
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
import { readPerformance } from "./readPerformance";

/** The session every take and reading of this file shares. */
const compiler: AutoMovieCompiler = new AutoMovieCompiler();
afterAll((): void => compiler.close());

/**
 * Real entries into custody: every load is taken up by the performer's own
 * `pickUp`, never seated in the hand by a fixture.
 */
describe("pickup custody from the real entry", () => {
  const { act, object, person, to } = SceneBuild;
  const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };

  function carrying(action: SceneBuild.Action): IPlaygroundComposition {
    const y: number = 1.073;
    const z: number = 0.288;
    return {
      version: 3,
      seed: action.name,
      performers: [person("a", "m1", 0, 0, 0, [
        act("pickUp", { prop: "load", handle: "left", hand: "left", lift: 0, reach: 0.4 }),
        act("pickUp", { prop: "load", handle: "right", hand: "right", lift: 0, reach: 0.4 }),
        action,
      ])],
      objects: [object("load", "createBox", undefined, 0, z, 0, y, {
        width: 0.25, height: 0.2, depth: 0.25, mass: 0.5,
      })],
      mutuals: [],
    };
  }

  /** The carry's destination and level arrival, as the study authors them. */
  const CARRY = {
    performer: "a",
    prop: "load",
    leftSite: "left",
    rightSite: "right",
    seconds: 2.5,
    hold: 0.2,
    route: { target: { type: "world", transform: { position: to(0, 1.5), rotation: IDENTITY } } },
    arrival: { position: { x: 0, y: 1.073, z: 0.288 + 1.5 }, rotation: IDENTITY },
  } as const;

  const CARRYING: readonly (readonly [string, SceneBuild.Action])[] = [
    ["carryBox", act("carryBox", CARRY)],
    ["carry", act("carry", { ...CARRY, orientation: "hand" })],
    ["turn", act("turn", {
      performer: "a",
      prop: "load",
      leftSite: "left",
      rightSite: "right",
      facing: 90,
      seconds: 5,
      hold: 0.2,
    })],
  ];

  for (const [name, action] of CARRYING)
    test(`m1 takes the study box up in both hands and keeps it through ${name}`, () => {
      const film = build(carrying(action));
      const [left, right, carried] = readPerformance.actions(film.performance, "a", false);
      assert.ok(left && right && carried);
      assert.strictEqual(carried.program, name);
      for (const [side, entry] of [["left", left], ["right", right]] as const)
        checkCustody(film, {
          subject: "a", side, prop: "load", entry,
          closed: instant(entry, "gripClosed"),
          released: film.performance.interval.end,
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
        act("pickUp", { prop: "item", handle: "grip", hand: "right", lift: 0.05, reach: 0.45, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35, carry: SceneBuild.carryTarget("right") }),
        act("washDish", {
          sponge: "item", side: "right",
          from: { type: "world", transform: pose(-0.15, shelf - 0.055, 0.31) },
          to: { type: "world", transform: pose(-0.15, shelf - 0.055, 0.39) },
          count: 1, clear: 0.05, pace: { approach: 0.7, scrub: 0.8, lift: 0.5 },
        }),
      ])],
      objects: [object("item", "createCleaning", "sponge", -0.25, 0.3, 0, shelf, { mass: 0.05 })],
      mutuals: [],
    });
    const entry = readPerformance.actions(film.performance, "a", false)[1]!;
    assert.strictEqual(entry.program, "pickUp");
    checkCustody(film, {
      subject: "a", side: "right", prop: "item", entry,
      closed: instant(entry, "gripClosed"),
      released: film.performance.interval.end,
    });
  });

  for (const take of [0, 1, 2, 3])
    test(`the drop test's partner keeps the remote from its pickup to the opening hand in take ${take}`, () => {
      const film = build(wholeTake(scene(SCENES_HANDLING, "drop-test"), take));
      const entry = readPerformance.actions(film.performance, "partner", false).find(({ program }) => program === "pickUp");
      // The release rides the stand as an overlay, on the cue the shutter syncs to.
      const release = readPerformance.actions(film.performance, "partner", true).find(({ program }) => program === "release");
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
      const [entry, stand, pitch] = readPerformance.actions(film.performance, "pit", false);
      assert.ok(entry && stand && pitch);
      assert.deepEqual([entry.program, stand.program, pitch.program], ["pickUp", "stand", "pass"]);
      checkCustody(film, {
        subject: "pit", side: "right", prop: "baseball", entry,
        closed: instant(entry, "gripClosed"),
        released: instant(pitch, "release"),
      });
    });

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
          const entries = readPerformance.actions(film.performance, subject, false).filter(({ program }) => program === "pickUp");
          assert.ok(entries.length > 0, `${subject} takes something up`);
          for (const entry of entries) {
            const audited = readPerformance.humanVerdicts(compiler, film.performance, 240, entry.interval);
            assert.ok(audited.success, audited.success ? undefined : JSON.stringify(audited.errors));
            for (const finding of audited.value.findings)
              if (finding.subject === subject && finding.check === "tangle" && ARM.test(finding.where))
                assert.ok(
                  finding.value <= AutoMovieGeometryFilmToleranceOperations.FILM_SELF,
                  `${subject} ${finding.where} by ${finding.value} m at ${finding.time} s`,
                );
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
  entry: IAutoMoviePerformanceReader.IAction;
  closed: number;
  released: number;
}

/** Prepare a composition with shapes and mass on demand and refuse with the package's own findings. */
function build(composition: IPlaygroundComposition): PlaygroundPerformance.IBuilt {
  const people: string[] = composition.performers.map(({ subject }) => subject);
  const built = PlaygroundPerformance.prepare(
    composition,
    undefined,
    undefined,
    false,
    { keypoints: people, shapes: people, mass: people },
  );
  assert.ok(built.success, built.success ? undefined : JSON.stringify(built.errors));
  return built.value;
}

/** A played scene by its id. */
function scene(list: readonly IScene[], id: string): IScene {
  const found: IScene | undefined = list.find((candidate) => candidate.id === id);
  assert.ok(found?.composition, id);
  return found;
}

/** A film second of a named event of an action. */
function instant(action: IAutoMoviePerformanceReader.IAction, name: string): number {
  return readPerformance.eventTime(action, name);
}

/** A performer with no shared cue can still block a reach. Keep the entire take. */
function wholeTake(played: IScene, take: number): IPlaygroundComposition {
  return SceneTake.apply(played.composition!, played.takes[take]!);
}

/**
 * Check one hand's custody of a prop on the displayed film.
 */
function checkCustody(film: PlaygroundPerformance.IBuilt, custody: ICustody): void {
  const { performance, figures, models } = film;
  const { subject, side, prop, entry, closed, released } = custody;
  assert.ok(entry.interval.start < closed && closed < released, `${subject} closes on ${prop} before releasing it`);
  const figure = figures.find((candidate) => candidate.subject === subject)!;
  const model = models.get(prop);
  assert.ok(model, prop);
  const shapes: readonly IAutoMoviePhysicalShape[] = prepareGalleryModel.solids(model);
  assert.ok(shapes.length > 0, `${prop} has material`);
  const bones = readPerformance.bones(performance, subject);
  const frame = readPerformance.prop(performance, prop);
  const wrist: number = AutoMovieGeometryBoneIndex[`${side}Hand`];
  const held = (t: number): IAutoMovieRigidTransform => {
    const hand = bones(t)[wrist]!;
    return AutoMovieGeometryRigidTransform.prepareRelative(frame(t))({
      position: hand.worldPosition, rotation: hand.worldRotation,
    });
  };
  const digits = prepareDigits(figure.body, subject, side, shapes);
  const grasp: IAutoMovieRigidTransform = held(closed);
  const rest: IAutoMovieRigidTransform = frame(entry.interval.start);
  const span = performance.custody.find(
    (candidate) =>
      candidate.prop === prop &&
      candidate.carrier === subject &&
      candidate.interval.start <= closed + 1e-6 &&
      candidate.interval.end >= released - 1e-6,
  );
  assert.ok(span, `${subject} holds ${prop} across [${closed}, ${released}]`);
  // The prop waits where it stood while the hand comes to it, and the hand
  // travels in the prop's frame: the reader is not blind to a moving grasp.
  let approach: number = 0;
  const reach: number = Math.ceil((closed - entry.interval.start) * 240);
  for (let i: number = reach; i >= 0; --i) {
    const t: number = i === reach ? closed : entry.interval.start + (closed - entry.interval.start) * i / reach;
    assert.ok(
      AutoMovieGeometryVector3.distance(frame(t).position, rest.position) <=
        AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
      `${prop} moved before the ${side} grip closed at ${t} s`,
    );
    approach = Math.max(approach, AutoMovieGeometryVector3.distance(held(t).position, grasp.position));
  }
  assert.ok(approach > AutoMovieGeometryFilmToleranceOperations.FILM_SITE, `${side} hand approaches ${prop}`);
  const attitude: number = AutoMovieGeometryFilmToleranceOperations.FILM_SITE_ATTITUDE * Math.PI / 180;
  const steps: number = Math.ceil((released - closed) * 240);
  for (let i: number = steps; i >= 0; --i) {
    const t: number = i === steps ? released : closed + (released - closed) * i / steps;
    const local: IAutoMovieRigidTransform = held(t);
    const slip: number = AutoMovieGeometryVector3.distance(local.position, grasp.position);
    const roll: number = AutoMovieGeometryQuaternion.angle(local.rotation, grasp.rotation);
    assert.ok(slip <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE, `${side} hand slips ${slip} m on ${prop} at ${t} s`);
    assert.ok(roll <= attitude, `${side} hand turns ${roll} rad on ${prop} at ${t} s`);
    const { depth, thumb, finger } = digits(bones(t), frame(t));
    assert.ok(depth >= -AutoMovieGeometryFilmToleranceOperations.FILM_RIGID, `${side} digit ${depth} m inside ${prop} at ${t} s`);
    if (t < released) {
      assert.ok(thumb <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE, `${side} thumb misses ${prop} by ${thumb} m at ${t} s`);
      assert.ok(finger <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE, `${side} fingers miss ${prop} by ${finger} m at ${t} s`);
    }
  }
  assert.deepEqual(held(closed), grasp);
  assert.deepEqual(frame(entry.interval.start), rest);
}

/** Measure thumb and finger contact independently so a hovering hand cannot pass. */
function prepareDigits(
  body: IPlaygroundComposition.Body,
  subject: string,
  side: AutoMovieHumanSide,
  shapes: readonly IAutoMoviePhysicalShape[],
): (bones: IAutoMovieResolvedBones, frame: IAutoMovieRigidTransform) => {
  depth: number;
  thumb: number;
  finger: number;
} {
  const digit: RegExp = new RegExp(`^${side}(Thumb|Index|Middle|Ring|Little)`, "u");
  const solids = readPerformance.solids(compiler, body, subject);
  const pairs = Object.entries(solids)
    .filter(([bone]) => digit.test(bone))
    .flatMap(([bone, parts]) => parts.flatMap((part) => shapes.map((solid) => ({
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
