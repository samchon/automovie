import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import {
  AutoMovieArchetypeChopsticks,
  AutoMovieArchetypeFork,
  AutoMovieArchetypeMop,
  AutoMovieArchetypeScissors,
  AutoMovieArchetypeSpoon,
  AutoMovieArchetypeTableKnife,
} from "@automovie/archetypes";

import type {
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieBody,
  IAutoMovieModelDeclaration,
  IAutoMovieMotionPerformance,
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanUtensilTasks } from "../../../templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks";
import { AutoMovieMotionHumanHandling } from "../../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import { rigidCaptureProp } from "../internal/rigidCaptureProp";
import { slidingProp } from "../internal/slidingProp";
import { toolCaseContact } from "../internal/toolCaseContact";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

interface ITool {
  body: IAutoMovieBody;
  lift: number;
}

interface IUtensilStage {
  scissors?: IAutoMovieModelDeclaration;
  chopsticks?: IAutoMovieModelDeclaration;
  cutlery?: { knife: AutoMovieArchetypeTableKnife.IParams; fork: AutoMovieArchetypeFork.IParams };
  spoon?: AutoMovieArchetypeSpoon.IParams;
  openJar?: { steady: ITool; tool: ITool };
  openBottle?: { steady: ITool; tool: ITool };
  wrench?: ITool;
  drill?: { body: IAutoMovieBody; trigger: { body: IAutoMovieBody; shape: IAutoMoviePhysicalShape } };
  mop?: AutoMovieArchetypeMop.IParams;
}

/**
 * Held utensils do their work and stay in hand: scissors open by the thumb and
 * close again with the wrist still; chopsticks pinch and reopen; a knife draws
 * through food while the fork stays; a spoon rises from its scoop; a lid and a
 * cap turn on their vessel and lift; a wrench turns about its bolt; a drill bit
 * reaches its depth and withdraws; and a mop's pad, mopped or swept, runs out
 * along the floor and comes back to where it began.
 */
export function utensilFeatures(stage: IUtensilStage = {}): readonly IMotionFeatureCase[] {
  const event = (name: string): IMotionFeatureCase.IEvent => ({
    type: "event",
    subject: "a",
    event: name,
    action: "snip",
  });
  const start: IMotionFeatureCase.IFilm = { type: "film", bound: "start" };
  const ring: IMotionFeaturePoint = {
    type: "site",
    prop: "scissors",
    site: "thumbRing",
  };
  return [
    {
      name: "utensil-snip",
      location: { file: "packages/motions/src/executable/cases/feature/utensilFeatures.ts", line: 74, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      get props(): readonly IAutoMovieMotionPerformance.IProp[] { return [
        {
          ...AutoMovieMotionHumanObject.prop({
            id: "scissors",
            location: { file: "packages/motions/src/executable/cases/feature/utensilFeatures.ts", line: 80, column: 13 },
            subject: stage.scissors ?? defaultScissors(),
            frame: { position: { x: 0, y: 0, z: 0 }, rotation: AutoMovieGeometryQuaternion.identity() },
          }),
          held: { subject: "a", side: "right", site: "fingerRing" },
        },
      ]; },
      composition: AutoMovieMotionHumanChain.subject("a").play({
        id: "snip",
        location: { file: "packages/motions/src/executable/cases/feature/utensilFeatures.ts", line: 89, column: 9 },
        ...AutoMovieMotionHumanUtensilTasks.snip({
          scissors: "scissors",
          side: "right",
          thumbRing: "thumbRing",
          openSeconds: 0.3,
          dwellSeconds: 0.1,
          closeSeconds: 0.3,
        }),
      }),
      promises: [
        {
          type: "order",
          instants: [event("opened"), event("closing"), event("snipped")],
        },
        {
          type: "travel",
          point: ring,
          from: start,
          to: event("opened"),
          measure: "distance",
          minimum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
        },
        {
          type: "travel",
          point: ring,
          from: start,
          to: event("snipped"),
          measure: "distance",
          maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
        },
        {
          type: "travel",
          point: { type: "joint", subject: "a", bone: "rightHand" },
          from: start,
          to: event("opened"),
          measure: "distance",
          maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
        },
        {
          type: "contact",
          part: "rightHand",
          kind: "grip",
          with: "scissors",
          open: true,
          during: {
            type: "between",
            from: start,
            to: { type: "film", bound: "end" },
          },
        },
      ],
    },
    ...worked(stage),
  ];
}

/** The utensils taken up from the benches and worked. */
function worked(stage: IUtensilStage): IMotionFeatureCase[] {
  const both = (action: "openJar" | "openBottle"): AutoMovieMotionHumanChainCore => {
    const pair = stage[action] ?? DEFAULT_PAIR[action];
    return taken([
      ["steady", "grip", "left", pair.steady.lift],
      ["tool", "grip", "right", pair.tool.lift],
    ]);
  };
  return [
    {
      name: "utensil-chopsticks",
      location: { file: "packages/motions/src/executable/cases/feature/utensilFeatures.ts", line: 158, column: 7 },
      performers: [PERFORMER],
      get props() { return [placed("tool", stage.chopsticks ?? defaultChopsticks(), RIGHT_BENCH)]; },
      // Taken where they lie, so the pair enters the pinch as it was staged.
      composition: unlifted([["tool", "grip", "right"]]).play({
        id: "work",
        location: { file: "packages/motions/src/executable/cases/feature/utensilFeatures.ts", line: 164, column: 9 },
        ...AutoMovieMotionHumanUtensilTasks.pinchChopsticks({
          chopsticks: "tool",
          side: "right",
          indexSite: "index",
          pinchSeconds: 0.3,
          dwellSeconds: 0.3,
          openSeconds: 0.4,
        }),
      }),
      promises: [
        { type: "order", instants: [at("pinched"), at("opening")] },
        moved({ type: "site", prop: "tool", site: "index" }, FILM_START, at("pinched")),
        stayed({ type: "site", prop: "tool", site: "index" }, FILM_START, FILM_END),
        gripping("right", "tool", FILM_END),
      ],
    },
    {
      name: "utensil-cutlery",
      location: { file: "packages/motions/src/executable/cases/feature/utensilFeatures.ts", line: 183, column: 7 },
      performers: [PERFORMER],
      composition: unlifted([
        ["steady", "grip", "left"],
        ["tool", "grip", "right"],
      ]),
      get placement(): NonNullable<IMotionFeatureCase["placement"]> {
        const input = stage.cutlery ?? DEFAULT_CUTLERY;
        const knife = AutoMovieArchetypeTableKnife.create(input.knife);
        return {
          model: knife, site: "face",
          frame: { translation: RIGHT_BENCH, rotation: IDENTITY, scale: { x: 1, y: 1, z: 1 } },
          place: () => ({ props: [
            placed("tool", knife, RIGHT_BENCH),
            placed("steady", AutoMovieArchetypeFork.create(input.fork), LEFT_BENCH),
          ] }),
          continueWith: (track, blade) => track.play({
            id: "work",
            location: { file: "packages/motions/src/executable/cases/feature/utensilFeatures.ts", line: 201, column: 13 },
            ...AutoMovieMotionHumanUtensilTasks.cutWithKnifeAndFork({
              knife: "tool",
              knifeSide: "right",
              blade: "face",
              fork: "steady",
              forkSide: "left",
              course: ahead(blade.x, blade.y, blade.z),
              path: {
                type: "polyline",
                points: [
                  { x: 0, y: 0, z: 0 },
                  { x: 0, y: -0.01, z: 0.04 },
                ],
              },
              seconds: 0.8,
            }),
          }),
        };
      },
      promises: [
        { type: "order", instants: [at("cutStart"), at("cutEnd")] },
        moved({ type: "site", prop: "tool", site: "face" }, at("cutStart"), at("cutEnd")),
        stayed({ type: "site", prop: "steady", site: "face" }, at("cutStart"), at("cutEnd")),
        gripping("right", "tool", at("cutEnd")),
        gripping("left", "steady", at("cutEnd")),
      ],
    },
    {
      name: "utensil-scoop",
      location: { file: "packages/motions/src/executable/cases/feature/utensilFeatures.ts", line: 231, column: 7 },
      performers: [PERFORMER],
      get props() { return [placed("tool", AutoMovieArchetypeSpoon.create(stage.spoon ?? DEFAULT_SPOON), RIGHT_BENCH)]; },
      // Taken without a lift, so the spoon enters the scoop where it lay.
      composition: unlifted([["tool", "grip", "right"]]).play({
        id: "work",
        location: { file: "packages/motions/src/executable/cases/feature/utensilFeatures.ts", line: 237, column: 9 },
        ...AutoMovieMotionHumanUtensilTasks.scoop({
          spoon: "tool",
          side: "right",
          frame: ahead(RIGHT_BENCH.x, RIGHT_BENCH.y, RIGHT_BENCH.z),
          ready: pose(0, 0, 0, IDENTITY),
          loaded: pose(0, 0, 0.03, tilted(12)),
          lifted: pose(0, 0.08, 0.03, tilted(12)),
          scoopSeconds: 0.5,
          liftSeconds: 0.4,
        }),
      }),
      promises: [
        { type: "order", instants: [at("scooped"), at("lifted")] },
        {
          type: "travel",
          point: { type: "site", prop: "tool", site: "face" },
          from: at("scooped"),
          to: at("lifted"),
          measure: "height",
          minimum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
        },
        gripping("right", "tool", at("lifted")),
      ],
    },
    ...(["openJar", "openBottle"] as const).map(
      (action): IMotionFeatureCase => ({
        name: action === "openJar" ? "utensil-open-jar" : "utensil-open-bottle",
        location: { file: "packages/motions/src/executable/cases/feature/utensilFeatures.ts", line: 265, column: 9 },
        performers: [PERFORMER],
        get props() {
          const pair = stage[action] ?? DEFAULT_PAIR[action];
          return action === "openJar"
            ? [vessel("steady", pair.steady.body, 0.11, 0.045, 0.01, 0.1, LEFT_BENCH),
               vessel("tool", pair.tool.body, 0.02, 0.05, 0, 0.02, RIGHT_BENCH)]
            : [vessel("steady", pair.steady.body, 0.22, 0.035, 0.075, 0.1, LEFT_BENCH),
               vessel("tool", pair.tool.body, 0.02, 0.015, 0, 0.02, RIGHT_BENCH)];
        },
        get composition() { return (action === "openJar"
          ? both(action).play({
              id: "work",
              location: { file: "packages/motions/src/executable/cases/feature/utensilFeatures.ts", line: 278, column: 15 },
              ...AutoMovieMotionHumanUtensilTasks.openJar({ ...CLOSURE, jar: "steady", lid: "tool" }),
            })
          : both(action).play({
              id: "work",
              location: { file: "packages/motions/src/executable/cases/feature/utensilFeatures.ts", line: 283, column: 15 },
              ...AutoMovieMotionHumanUtensilTasks.openBottle({ ...CLOSURE, bottle: "steady", cap: "tool" }),
            })
        ); },
        promises: [
          { type: "order", instants: [at("loosened"), at("opened")] },
          {
            type: "meet",
            a: { type: "site", prop: "tool", site: "base" },
            b: { type: "world", point: CLOSURE_POINT },
            during: { type: "at", instants: [at("loosened")] },
          },
          {
            type: "travel",
            point: { type: "site", prop: "tool", site: "base" },
            from: at("loosened"),
            to: at("opened"),
            measure: "height",
            minimum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
          },
          gripping("right", "tool", at("opened")),
          gripping("left", "steady", at("opened")),
        ],
      }),
    ),
    {
      name: "utensil-wrench-turn",
      location: { file: "packages/motions/src/executable/cases/feature/utensilFeatures.ts", line: 310, column: 7 },
      performers: [PERFORMER],
      get props() {
        return [vessel("tool", (stage.wrench ?? DEFAULT_WRENCH).body,
          0.2, 0.012, 0.088, 0.1, RIGHT_BENCH)];
      },
      get composition() {
        return taken([["tool", "grip", "right", (stage.wrench ?? DEFAULT_WRENCH).lift]]).play({
          id: "work",
          location: { file: "packages/motions/src/executable/cases/feature/utensilFeatures.ts", line: 319, column: 11 },
          ...AutoMovieMotionHumanUtensilTasks.wrenchTurn({
            wrench: "tool",
            side: "right",
            frame: ahead(BOLT.x, BOLT.y, BOLT.z),
            via: pose(0, 0, 0, yawed(20)),
            turned: pose(0, 0, 0, yawed(40)),
            firstSeconds: 0.4,
            finishSeconds: 0.35,
          }),
        });
      },
      promises: [
        {
          type: "meet",
          a: { type: "site", prop: "tool", site: "base" },
          b: { type: "world", point: BOLT },
          during: { type: "at", instants: [at("turned")] },
        },
        gripping("right", "tool", at("turned")),
      ],
    },
    {
      name: "utensil-drill",
      location: { file: "packages/motions/src/executable/cases/feature/utensilFeatures.ts", line: 343, column: 7 },
      performers: [PERFORMER],
      get props() { return [drill("tool", stage.drill ?? DEFAULT_DRILL, RIGHT_BENCH)]; },
      // Taken without a lift, so the bit enters on `ready` where it lay: the
      // work frame stands at the bit, and the feed runs 12 mm along it.
      composition: unlifted([["tool", "grip", "right"]]).play({
        id: "work",
        location: { file: "packages/motions/src/executable/cases/feature/utensilFeatures.ts", line: 350, column: 9 },
        ...AutoMovieMotionHumanUtensilTasks.drill({
          drill: "tool",
          side: "right",
          trigger: "triggerPad",
          bit: "tip",
          work: ahead(RIGHT_BENCH.x + BIT.x, RIGHT_BENCH.y + BIT.y, RIGHT_BENCH.z + BIT.z),
          ready: { x: 0, y: 0, z: 0 },
          depth: { x: 0, y: 0, z: 0.012 },
          squeezeSeconds: 0.3,
          feedSeconds: 0.6,
          withdrawSeconds: 0.4,
          releaseSeconds: 0.2,
        }),
      }),
      promises: [
        { type: "order", instants: [at("feed"), at("fed"), at("withdrawn")] },
        moved({ type: "site", prop: "tool", site: "tip" }, at("feed"), at("fed")),
        stayed({ type: "site", prop: "tool", site: "tip" }, at("feed"), at("withdrawn")),
        gripping("right", "tool", at("withdrawn")),
      ],
    },
    floorStroke("mop", "pushed", stage.mop, [
      "upperGrip",
      "lowerGrip",
    ]),
    // The stock broom names one `shaft` site for both hands; the sweep is
    // given the mop's two grips instead, which its law reads the same way.
    floorStroke("sweep", "swept", stage.mop, [
      "upperGrip",
      "lowerGrip",
    ]),
  ];
}

/**
 * One floor stroke of a two-handed tool standing on its face in the stroke's
 * ready pose: its face runs out along the floor from `stroke` to the far pose
 * 0.3 m on, comes back to where it began at `recovered`, and both hands grip
 * it there. The mop reaches for its shaft itself; the sweep's tool is first
 * taken by such a mop pass, which ends in the ready pose the sweep enters.
 */
function floorStroke(
  action: "mop" | "sweep",
  turn: "pushed" | "swept",
  mop: IUtensilStage["mop"],
  [leftGrip, rightGrip]: readonly [string, string],
): IMotionFeatureCase {
  const ready = pose(0, 0, 0, tilted(-35));
  const course = {
    tool: "tool",
    frame: ahead(0, 0, 0.55),
    ready,
    far: pose(0, 0, 0.3, tilted(-25)),
    recovered: ready,
    strokeSeconds: 0.7,
    recoverSeconds: 0.5,
    leftGrip,
    rightGrip,
  };
  const reach = AutoMovieMotionHumanChain.subject("a")
    .play({
      id: "stand",
      location: { file: "packages/motions/src/executable/cases/feature/utensilFeatures.ts", line: 413, column: 7 },
      ...AutoMovieMotionHumanEveryday.stand({ hold: 0.3 }),
    })
    .play({
      id: action === "mop" ? "work" : "take",
      location: { file: "packages/motions/src/executable/cases/feature/utensilFeatures.ts", line: 418, column: 7 },
      ...AutoMovieMotionHumanUtensilTasks.mop({ ...course, approachSeconds: 0.6 }),
    });
  const face: IMotionFeaturePoint = { type: "site", prop: "tool", site: "face" };
  return {
    name: `utensil-${action}`,
    location: { file: "packages/motions/src/executable/cases/feature/utensilFeatures.ts", line: 424, column: 5 },
    performers: [PERFORMER],
    get props() {
      const model = AutoMovieArchetypeMop.create(mop ?? DEFAULT_MOP);
      return [placed("tool", model, { x: 0, y: 0, z: 0.55 }, course.ready.rotation)];
    },
    composition: (action === "mop"
      ? reach
      : reach.play({
          id: "work",
          location: { file: "packages/motions/src/executable/cases/feature/utensilFeatures.ts", line: 434, column: 11 },
          ...AutoMovieMotionHumanUtensilTasks.sweep(course),
        })
    ),
    promises: [
      { type: "order", instants: [at("stroke"), at(turn), at("recovered")] },
      {
        type: "travel",
        point: face,
        from: at("stroke"),
        to: at(turn),
        measure: "floor",
        minimum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
      },
      stayed(face, at("stroke"), at("recovered")),
      gripping("left", "tool", at("recovered")),
      gripping("right", "tool", at("recovered")),
    ],
  };
}

/** A prop, its handle and the hand that takes it up. */
type ITake = readonly [prop: string, handle: string, hand: "left" | "right"];

/** Stand, then take each prop up from its bench. */
function taken(takes: readonly (readonly [...ITake, lift: number])[]): AutoMovieMotionHumanChainCore {
  let chain: AutoMovieMotionHumanChainCore = AutoMovieMotionHumanChain.subject("a").play({
    id: "stand",
    location: { file: "packages/motions/src/executable/cases/feature/utensilFeatures.ts", line: 462, column: 5 },
    ...AutoMovieMotionHumanEveryday.stand({ hold: 0.3 }),
  });
  for (const [prop, handle, hand, lift] of takes)
    chain = chain.play({
      id: "pickUp-" + hand,
      location: { file: "packages/motions/src/executable/cases/feature/utensilFeatures.ts", line: 468, column: 7 },
      ...AutoMovieMotionHumanHandling.pickUp({
        prop,
        handle,
        hand,
        lift,
        reach: 0.4,
        ...(lift === 0 ? {} : {
          gripClosed: 0.12, liftOff: 0.18, lifted: 0.3,
          carry: {
            type: "offset", of: { type: "site", entity: prop, site: handle }, axes: "world",
            transform: { position: { x: 0, y: lift, z: 0 }, rotation: IDENTITY },
          },
        }),
      }),
    });
  return chain;
}

/** Stand, then close each hand on its prop where it lies, lifting none. */
function unlifted(takes: readonly ITake[]): AutoMovieMotionHumanChainCore {
  return taken(takes.map((take) => [...take, 0] as const));
}

/** The film's first and last instants. */
const FILM_START: IMotionFeatureCase.Instant = { type: "film", bound: "start" };
const FILM_END: IMotionFeatureCase.Instant = { type: "film", bound: "end" };

/** An event of the utensil action. */
function at(event: string): IMotionFeatureCase.IEvent {
  return { type: "event", subject: "a", event, action: "work" };
}

/** A point moves by more than the site tolerance between two instants. */
function moved(
  point: IMotionFeaturePoint,
  from: IMotionFeatureCase.Instant,
  to: IMotionFeatureCase.Instant,
): IMotionFeaturePromise {
  return {
    type: "travel",
    point,
    from,
    to,
    measure: "distance",
    minimum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
  };
}

/** A point is back within the site tolerance of where it was. */
function stayed(
  point: IMotionFeaturePoint,
  from: IMotionFeatureCase.Instant,
  to: IMotionFeatureCase.Instant,
): IMotionFeaturePromise {
  return {
    type: "travel",
    point,
    from,
    to,
    measure: "distance",
    maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
  };
}

/** A hand grips a prop at an instant. */
function gripping(
  hand: "left" | "right",
  prop: string,
  instant: IMotionFeatureCase.Instant,
): IMotionFeaturePromise {
  return {
    type: "contact",
    part: `${hand}Hand`,
    kind: "grip",
    with: prop,
    open: true,
    during: { type: "at", instants: [instant] },
  };
}

function placed(
  subject: string,
  model: AutoMovieMotionHumanObject.IPlacement["subject"],
  where: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion = IDENTITY,
): IAutoMovieMotionPerformance.IProp {
  return AutoMovieMotionHumanObject.prop({
    id: subject,
    location: { file: "packages/motions/src/executable/cases/feature/utensilFeatures.ts", line: 544, column: 5 },
    subject: model,
    frame: { position: where, rotation },
  });
}

function ahead(x: number, y: number, z: number): IAutoMovieMotionFrameTargetWorld {
  return { type: "world", transform: { position: { x, y, z }, rotation: IDENTITY } };
}

function pose(
  x: number,
  y: number,
  z: number,
  rotation: IAutoMovieQuaternion,
): IAutoMovieRigidTransform {
  return { position: { x, y, z }, rotation };
}

/**
 * An upright cylinder-like prop, `height` tall and `radius` round, gripped
 * round its middle from its right side (-X), its `base` at its root and its
 * `top` at its top.
 */
function vessel(
  subject: string,
  body: IAutoMovieBody,
  height: number,
  radius: number,
  halfLength: number,
  gripLength: number,
  where: IAutoMovieVector3,
): IAutoMovieMotionPerformance.IProp {
  const x: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
  const y: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  return rigidCaptureProp(
    {
      id: subject,
      location: { file: "packages/motions/src/executable/cases/feature/utensilFeatures.ts", line: 582, column: 7 },
      frame: { position: where, rotation: IDENTITY },
      points: {},
    },
    `vessel-${subject}`, body,
    [
      {
        id: "body",
        material: "wood",
        transform: pose(0, height / 2, 0, IDENTITY),
        kind: "capsule",
        radius,
        halfLength,
      },
    ],
    [
      toolCaseContact("base", "surface", { x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 }, x),
      toolCaseContact("top", "surface", { x: 0, y: height, z: 0 }, y, x),
      toolCaseContact(
        "grip",
        "handle",
        { x: -radius, y: height / 2, z: 0 },
        { x: -1, y: 0, z: 0 },
        y,
        { grip: "power", aperture: 2 * radius, length: gripLength },
      ),
    ],
  );
}

/**
 * A pistol drill: a 0.12 m grip up its +Y, its bit along +Z from the grip's
 * top, a trigger slider 2 mm deep under the index finger.
 */
function drill(subject: string, input: NonNullable<IUtensilStage["drill"]>, where: IAutoMovieVector3): IAutoMovieMotionPerformance.IProp {
  const x: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
  const y: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const z: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
  return slidingProp(
    {
      id: subject,
      location: { file: "packages/motions/src/executable/cases/feature/utensilFeatures.ts", line: 623, column: 7 },
      frame: { position: where, rotation: IDENTITY },
      points: { tip: { point: BIT, normal: z } },
    },
    [
      toolCaseContact("grip", "handle", { x: 0, y: 0.06, z: -0.02 }, { x: 0, y: 0, z: -1 }, y, {
        grip: "power",
        aperture: 0.04,
        length: 0.1,
      }),
      toolCaseContact("tip", "socket", BIT, z, x),
      toolCaseContact("triggerSlider", "slider", { x: 0, y: 0.1, z: 0.02 }, z, y, { travel: 0.002 }),
      toolCaseContact("triggerPad", "button", { x: 0, y: 0.1, z: 0.025 }, z, y, {
        rides: "triggerSlider",
      }),
    ],
    [{ ...input.trigger, id: "triggerSlider", axis: z, travel: 0.002, start: 0 }],
    { body: input.body, shapes: [
      {
        id: "grip",
        material: "wood",
        transform: pose(0, 0.06, 0, IDENTITY),
        kind: "capsule",
        radius: 0.02,
        halfLength: 0.04,
      },
      {
        id: "body",
        material: "wood",
        transform: pose(0, 0.13, 0.06, tilted(90)),
        kind: "capsule",
        radius: 0.03,
        halfLength: 0.08,
      },
    ] },
  );
}

function yawed(degrees: number): IAutoMovieQuaternion {
  const half = (degrees * Math.PI) / 360;
  return { x: 0, y: Math.sin(half), z: 0, w: Math.cos(half) };
}

function tilted(degrees: number): IAutoMovieQuaternion {
  const half = (degrees * Math.PI) / 360;
  return { x: Math.sin(half), y: 0, z: 0, w: Math.cos(half) };
}

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/** The one person. */
const PERFORMER: IMotionFeatureCase.IPerformer = { subject: "a", body: "m-average" };

/** The benches beside the right and the left hand. */
const RIGHT_BENCH: IAutoMovieVector3 = { x: -0.25, y: 0.95, z: 0.3 };
const LEFT_BENCH: IAutoMovieVector3 = { x: 0.25, y: 0.95, z: 0.3 };

/** Where a lid or cap sits engaged on its vessel's mouth ahead of the body. */
const CLOSURE_POINT: IAutoMovieVector3 = { x: 0.02, y: 1.07, z: 0.3 };

/** The top over the steadied vessel's mouth, turned a quarter open and lifted 40 mm. */
const LOOSENED = yawed(-90);
const CLOSURE = {
  side: "right",
  steady: "left",
  frame: ahead(CLOSURE_POINT.x, CLOSURE_POINT.y, CLOSURE_POINT.z),
  loosened: pose(0, 0, 0, LOOSENED),
  lifted: pose(0, 0.04, 0, LOOSENED),
  turnSeconds: 0.6,
  liftSeconds: 0.35,
} as const;

/** The bolt a wrench turns about, at bench height ahead and to the right. */
const BOLT: IAutoMovieVector3 = { x: -0.15, y: 0.95, z: 0.4 };

/** The drill's bit point in its own frame, as `drill` stages its `tip`. */
const BIT: IAutoMovieVector3 = { x: 0, y: 0.13, z: 0.2 };

function defaultScissors(): IAutoMovieModelDeclaration {
  return AutoMovieArchetypeScissors.create({
    location: { file: "packages/motions/src/executable/cases/feature/utensilFeatures.ts", line: 705, column: 5 },
    id: "scissors",
  });
}

function defaultChopsticks(): IAutoMovieModelDeclaration {
  return AutoMovieArchetypeChopsticks.create({
    location: { file: "packages/motions/src/executable/cases/feature/utensilFeatures.ts", line: 712, column: 5 },
    id: "tool",
  });
}

const DEFAULT_CUTLERY: NonNullable<IUtensilStage["cutlery"]> = {
  knife: {
    location: { file: "packages/motions/src/executable/cases/feature/utensilFeatures.ts", line: 719, column: 5 },
    model: "eichenlaub",
    gripDiameter: 0.0095,
  },
  fork: {
    location: { file: "packages/motions/src/executable/cases/feature/utensilFeatures.ts", line: 723, column: 5 },
    blade: 0.045,
    bladeWidth: 0.025,
    gripDiameter: 0.0095,
  },
};

const DEFAULT_SPOON: AutoMovieArchetypeSpoon.IParams = {
  location: { file: "packages/motions/src/executable/cases/feature/utensilFeatures.ts", line: 731, column: 3 },
  length: 0.15,
  bowl: 0.04,
  gripDiameter: 0.0095,
  mass: 0.04,
};

const DEFAULT_PAIR: Record<"openJar" | "openBottle", { steady: ITool; tool: ITool }> = {
  openJar: {
    steady: { body: { mass: 0.35, centerOfMass: { x: 0, y: 0.055, z: 0 } }, lift: 0.05 },
    tool: { body: { mass: 0.05, centerOfMass: { x: 0, y: 0.01, z: 0 } }, lift: 0.05 },
  },
  openBottle: {
    steady: { body: { mass: 0.5, centerOfMass: { x: 0, y: 0.11, z: 0 } }, lift: 0.05 },
    tool: { body: { mass: 0.01, centerOfMass: { x: 0, y: 0.01, z: 0 } }, lift: 0.05 },
  },
};

const DEFAULT_WRENCH: ITool = {
  body: { mass: 0.25, centerOfMass: { x: 0, y: 0.1, z: 0 } },
  lift: 0.05,
};

const DEFAULT_DRILL: NonNullable<IUtensilStage["drill"]> = {
  body: { mass: 1.2, centerOfMass: { x: 0, y: 0.1, z: 0.04 } },
  trigger: {
    body: { mass: 0.01, centerOfMass: { x: 0, y: 0, z: 0 } },
    shape: {
      id: "trigger",
      material: "wood",
      transform: pose(0, 0.1, 0.02, IDENTITY),
      kind: "box",
      halfExtents: { x: 0.006, y: 0.01, z: 0.006 },
    },
  },
};

const DEFAULT_MOP: AutoMovieArchetypeMop.IParams = {
  location: { file: "packages/motions/src/executable/cases/feature/utensilFeatures.ts", line: 770, column: 3 },
  width: 0.3,
  length: 1.39,
  shaftDiameter: 0.025,
  mass: 0.7,
  upperGripHeight: 1.02,
  lowerGripHeight: 0.75,
};
