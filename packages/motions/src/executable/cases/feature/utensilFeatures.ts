import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryMath, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import {
  AutoMovieArchetypeBroom,
  AutoMovieArchetypeChopsticks,
  AutoMovieArchetypeFork,
  AutoMovieArchetypeMop,
  AutoMovieArchetypeScissors,
  AutoMovieArchetypeSpoon,
  AutoMovieArchetypeTableKnife,
  AutoMovieArchetypeWheelService,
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

import { here } from "../../../internal/test/here";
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
  drill?: { body: IAutoMovieBody; trigger: { body: IAutoMovieBody; shape: IAutoMoviePhysicalShape } };
  mop?: AutoMovieArchetypeMop.IParams;
  broom?: AutoMovieArchetypeBroom.IParams;
}

/**
 * Held utensils do their work and stay in hand: scissors open by the thumb and
 * close again with the wrist still; chopsticks pinch and reopen; a knife draws
 * through food while the fork stays; a spoon rises from its scoop; a lid and a
 * cap turn on their vessel and lift; a wrench turns a bolt in one throw and in two;
 * a crank raises its jack; a wheel comes off its hub and goes back; a drill bit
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
      location: here(),
      performers: [{ subject: "a", body: "m-average" }],
      get props(): readonly IAutoMovieMotionPerformance.IProp[] { return [
        {
          ...AutoMovieMotionHumanObject.prop({
            id: "scissors",
            location: here(),
            subject: stage.scissors ?? defaultScissors(),
            frame: { position: { x: 0, y: 0, z: 0 }, rotation: AutoMovieGeometryQuaternion.identity() },
          }),
          held: { subject: "a", side: "right", site: "fingerRing" },
        },
      ]; },
      composition: AutoMovieMotionHumanChain.subject("a").play({
        id: "snip",
        location: here(),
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
      location: here(),
      performers: [PERFORMER],
      get props() { return [placed("tool", stage.chopsticks ?? defaultChopsticks(), RIGHT_BENCH)]; },
      // Taken where they lie, so the pair enters the pinch as it was staged.
      composition: unlifted([["tool", "grip", "right"]]).play({
        id: "work",
        location: here(),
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
      location: here(),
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
            location: here(),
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
      location: here(),
      performers: [PERFORMER],
      // The portion lies where the bowl of the spoon comes to at `scooped`.
      get placement(): NonNullable<IMotionFeatureCase["placement"]> {
        const spoon = AutoMovieArchetypeSpoon.create(stage.spoon ?? DEFAULT_SPOON);
        return {
          model: spoon, site: "face",
          frame: { translation: { ...RIGHT_BENCH, z: RIGHT_BENCH.z + 0.03 }, rotation: tilted(12), scale: { x: 1, y: 1, z: 1 } },
          place: (bowl) => ({ props: [placed("tool", spoon, RIGHT_BENCH), portion(bowl)] }),
        };
      },
      // Taken without a lift, so the spoon enters the scoop where it lay.
      composition: unlifted([["tool", "grip", "right"]]).play({
        id: "work",
        location: here(),
        ...AutoMovieMotionHumanUtensilTasks.scoop({
          spoon: "tool",
          side: "right",
          frame: ahead(RIGHT_BENCH.x, RIGHT_BENCH.y, RIGHT_BENCH.z),
          ready: pose(0, 0, 0, IDENTITY),
          loaded: pose(0, 0, 0.03, tilted(12)),
          lifted: pose(0, 0.08, 0.03, tilted(12)),
          food: { prop: "food", point: "face" },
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
          along: { x: 0, y: 1, z: 0 },
          minimum: 0.075,
          maximum: 0.085,
        },
        // The portion stays until the spoon is under it, and rises on it.
        stayed(PORTION, FILM_START, at("scooped")),
        {
          type: "meet", a: PORTION, b: { type: "site", prop: "tool", site: "face" },
          during: { type: "between", from: at("scooped"), to: at("lifted") },
        },
        gripping("right", "tool", at("lifted")),
      ],
    },
    ...(["openJar", "openBottle"] as const).map(
      (action): IMotionFeatureCase => ({
        name: action === "openJar" ? "utensil-open-jar" : "utensil-open-bottle",
        location: here(),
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
              location: here(),
              ...AutoMovieMotionHumanUtensilTasks.openJar({ ...CLOSURE, jar: "steady", lid: "tool" }),
            })
          : both(action).play({
              id: "work",
              location: here(),
              ...AutoMovieMotionHumanUtensilTasks.openBottle({ ...CLOSURE, bottle: "steady", cap: "tool" }),
            })
        ); },
        promises: [
          { type: "order", instants: [at("seated"), at("loosened"), at("opened")] },
          // The lid sits on the vessel in the other hand, not at a point of the room.
          { type: "meet", a: BASE, b: MOUTH, during: { type: "at", instants: [at("seated"), at("loosened")] } },
          {
            type: "turned", point: LID_GRIP, of: LID_GRIP, from: at("seated"), to: at("loosened"),
            about: { point: MOUTH, at: at("seated") }, degrees: CLOSURE.turnDegrees,
          },
          { type: "past", point: BASE, of: MOUTH, along: { x: 0, y: 1, z: 0 }, during: { type: "at", instants: [at("opened")] }, minimum: 0.035 },
          gripping("right", "tool", at("opened")),
          gripping("left", "steady", at("opened")),
        ],
      }),
    ),
    {
      name: "utensil-turn-fastener",
      location: here(),
      performers: [PERFORMER],
      get props() { return [bolt(), wrench()]; },
      composition: standing().play({
        id: "work",
        location: here(),
        ...AutoMovieMotionHumanUtensilTasks.turnFastener({
          wrench: WRENCH, fastener: BOLT_HEAD, side: "right", angle: 45, clearance: 0.04,
          approachSeconds: 0.7, strokeSeconds: 0.8, returnSeconds: 0.6,
        }),
      }),
      promises: [
        { type: "order", instants: [at("engaged"), at("turned"), at("returned")] },
        onBolt("engaged", "turned"),
        wrenchTurned("engaged", "turned", 45),
        gripping("right", "wrench", at("turned")),
      ],
    },
    {
      name: "utensil-wrench-turn",
      location: here(),
      performers: [PERFORMER],
      get props() { return [bolt(), wrench()]; },
      composition: standing().play({
        id: "work",
        location: here(),
        ...AutoMovieMotionHumanUtensilTasks.wrenchTurn({
          wrench: WRENCH, fastener: { ...BOLT_HEAD, joint: "turn" }, side: "right", throws: 2, angle: 60, clearance: 0.04,
          approachSeconds: 0.7, seatSeconds: 0.25, throwSeconds: 0.7,
        }),
      }),
      promises: [
        { type: "order", instants: [at("seated1"), at("thrown1"), at("seated2"), at("thrown2"), at("turned")] },
        onBolt("seated1", "thrown1"),
        onBolt("seated2", "thrown2"),
        wrenchTurned("seated1", "thrown1", 60),
        // Off the bolt, back round it and on the next flats.
        wrenchTurned("thrown1", "seated2", -60),
        wrenchTurned("seated2", "thrown2", 60),
        {
          type: "past", point: { type: "site", prop: "wrench", site: "drive" }, of: { type: "site", prop: "nut", site: "drive" },
          along: { x: 0, y: 1, z: 0 }, during: { type: "at", instants: [at("turned")] }, minimum: 0.035,
        },
        gripping("right", "wrench", at("turned")),
      ],
    },
    {
      name: "utensil-crank-jack",
      location: here(),
      performers: [PERFORMER],
      get props() {
        return [{
          ...placed("jack", AutoMovieArchetypeWheelService.createJack({ location: here(), id: "jack", mass: 4.8 }), { x: -0.2, y: 0.85, z: 0.4 }),
          fixed: true,
        }];
      },
      composition: standing().play({
        id: "work",
        location: here(),
        ...AutoMovieMotionHumanUtensilTasks.crankJack({
          handle: { type: "site", entity: "jack", site: "handle" }, side: "right", angle: 150,
          approachSeconds: 0.7, strokeSeconds: 0.9, returnSeconds: 0.6,
        }),
      }),
      promises: [
        { type: "order", instants: [at("engaged"), at("turned"), at("returned")] },
        {
          type: "meet", a: { type: "socket", socket: "gripRight" }, b: { type: "site", prop: "jack", site: "handle" },
          during: { type: "between", from: at("engaged"), to: at("turned") },
        },
        // 150 of the crank's 360 degrees lift the saddle by as large a share of the jack's 80 mm.
        {
          type: "travel", point: { type: "site", prop: "jack", site: "saddle" }, from: at("engaged"), to: at("turned"),
          along: { x: 0, y: 1, z: 0 }, minimum: 0.03, maximum: 0.037,
        },
        { type: "contact", part: "rightHand", with: "jack", open: false, during: { type: "at", instants: [at("returned")] } },
      ],
    },
    {
      name: "utensil-reseat-wheel",
      location: here(),
      performers: [PERFORMER],
      get props() { return hung(); },
      composition: standing().play({
        id: "take",
        location: here(),
        ...AutoMovieMotionHumanHandling.takeFromCarrier({ prop: "wheel", handle: "gripRight", hand: "right", lift: 0, reach: 0.5 }),
      }).play({
        id: "work",
        location: here(),
        ...AutoMovieMotionHumanUtensilTasks.reseatWheel({
          hub: { type: "site", entity: "hub", site: "mount" }, wheel: { type: "site", entity: "wheel", site: "mount" },
          lead: "right", support: "gripLeft", clearance: 0.08,
          braceSeconds: 0.6, extractSeconds: 0.7, holdSeconds: 0.35, installSeconds: 0.7, releaseSeconds: 0.45,
        }),
      }),
      promises: [
        { type: "order", instants: [at("supported"), at("removed"), at("mounted"), at("handsClear")] },
        // The axle looks at the performer, so the wheel comes toward them.
        {
          type: "past", point: WHEEL_SEAT, of: HUB_SEAT, along: { x: 0, y: 0, z: -1 },
          during: { type: "at", instants: [at("removed")] }, minimum: 0.075,
        },
        { type: "meet", a: WHEEL_SEAT, b: HUB_SEAT, during: { type: "at", instants: [at("mounted"), at("handsClear")] } },
        gripping("right", "wheel", at("removed")),
        gripping("left", "wheel", at("removed")),
        { type: "contact", part: "rightHand", with: "wheel", open: false, during: { type: "at", instants: [at("handsClear")] } },
        { type: "contact", part: "leftHand", with: "wheel", open: false, during: { type: "at", instants: [at("handsClear")] } },
      ],
    },
    {
      name: "utensil-drill",
      location: here(),
      performers: [PERFORMER],
      get props() { return [drill("tool", stage.drill ?? DEFAULT_DRILL, RIGHT_BENCH)]; },
      // Taken without a lift, so the bit enters on `ready` where it lay: the
      // work frame stands at the bit, and the feed runs 12 mm along it.
      composition: unlifted([["tool", "grip", "right"]]).play({
        id: "work",
        location: here(),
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
        // The trigger stands 45 mm ahead of the grip and goes in by 2 mm while the bit turns.
        ...([[FILM_START, FILM_START, 0], [at("feed"), at("withdrawn"), 0.002], [FILM_END, FILM_END, 0]] as const).map(
          ([from, to, pressed]): IMotionFeaturePromise => ({
            type: "past", point: { type: "site", prop: "tool", site: "triggerPad" }, of: { type: "site", prop: "tool", site: "grip" },
            along: { x: 0, y: 0, z: 1 }, during: from === to ? { type: "at", instants: [from] } : { type: "between", from, to },
            minimum: 0.0445 - pressed, maximum: 0.0455 - pressed,
          }),
        ),
        {
          type: "meet", a: { type: "region", region: "indexPadRight" }, b: { type: "site", prop: "tool", site: "triggerPad" },
          during: { type: "between", from: at("feed"), to: at("withdrawn") },
        },
      ],
    },
    floorStroke("mop", "pushed", () => AutoMovieArchetypeMop.create(stage.mop ?? DEFAULT_MOP)),
    floorStroke("sweep", "swept", () => AutoMovieArchetypeBroom.create(stage.broom ?? DEFAULT_BROOM)),
  ];
}

/**
 * One floor stroke of a two-handed tool standing on its face in the stroke's
 * ready pose: its face runs out along the floor from `stroke` to the far pose
 * 0.3 m on at the same height, comes back to where it began at `recovered`, and both hands grip
 * it there. The mop reaches for its shaft itself; the sweep's tool is first
 * taken by such a mop pass, which ends in the ready pose the sweep enters.
 */
function floorStroke(
  action: "mop" | "sweep",
  turn: "pushed" | "swept",
  tool: () => IAutoMovieModelDeclaration,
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
    leftGrip: "upperGrip",
    rightGrip: "lowerGrip",
  };
  const reach = AutoMovieMotionHumanChain.subject("a")
    .play({
      id: "stand",
      location: here(),
      ...AutoMovieMotionHumanEveryday.stand({ hold: 0.3 }),
    })
    .play({
      id: action === "mop" ? "work" : "take",
      location: here(),
      ...AutoMovieMotionHumanUtensilTasks.mop({ ...course, approachSeconds: 0.6 }),
    });
  const face: IMotionFeaturePoint = { type: "site", prop: "tool", site: "face" };
  return {
    name: `utensil-${action}`,
    location: here(),
    performers: [PERFORMER],
    get props() {
      return [placed("tool", tool(), { x: 0, y: 0, z: 0.55 }, course.ready.rotation)];
    },
    composition: (action === "mop"
      ? reach
      : reach.play({
          id: "work",
          location: here(),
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
        along: { x: 0, y: 0, z: 1 },
        minimum: 0.28,
        maximum: 0.32,
      },
      ...[at(turn), at("recovered")].map((to): IMotionFeaturePromise => ({
        type: "travel", point: face, from: at("stroke"), to, along: { x: 0, y: 1, z: 0 },
        minimum: -AutoMovieGeometryFilmToleranceOperations.FILM_SITE, maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
      })),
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
    location: here(),
    ...AutoMovieMotionHumanEveryday.stand({ hold: 0.3 }),
  });
  for (const [prop, handle, hand, lift] of takes)
    chain = chain.play({
      id: "pickUp-" + hand,
      location: here(),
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
    location: here(),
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
      location: here(),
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
      location: here(),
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

const yawed = AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });

const tilted = AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 });

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/** The one person. */
const PERFORMER: IMotionFeatureCase.IPerformer = { subject: "a", body: "m-average" };

/** The benches beside the right and the left hand. */
const RIGHT_BENCH: IAutoMovieVector3 = { x: -0.25, y: 0.95, z: 0.3 };
const LEFT_BENCH: IAutoMovieVector3 = { x: 0.25, y: 0.95, z: 0.3 };

/** The middle of the portion under the spoon. */
const PORTION: IMotionFeaturePoint = { type: "site", prop: "food", site: "middle" };

/** A soft piece of 5 g and 8 mm, its middle at a place. */
function portion(where: IAutoMovieVector3): IAutoMovieMotionPerformance.IProp {
  return rigidCaptureProp(
    { id: "food", location: here(), frame: { position: where, rotation: IDENTITY }, points: {} },
    "food", { mass: 0.005, centerOfMass: { x: 0, y: 0, z: 0 } },
    [{ id: "piece", material: "wood", transform: pose(0, 0, 0, IDENTITY), kind: "sphere", radius: 0.004 }],
    [toolCaseContact("middle", "surface", { x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 1, y: 0, z: 0 })],
  );
}

/** The closure's foot, the place its hand takes and the mouth of the vessel. */
const BASE: IMotionFeaturePoint = { type: "site", prop: "tool", site: "base" };
const LID_GRIP: IMotionFeaturePoint = { type: "site", prop: "tool", site: "grip" };
const MOUTH: IMotionFeaturePoint = { type: "site", prop: "steady", site: "top" };

/**
 * The mouth is brought before the chest. The hand turns 60 degrees against the clock seen from
 * above, as a right-hand thread opens, from 30 degrees on this side of its middle to 30 beyond,
 * and lifts the closure 40 mm. The numbers are authored.
 */
const CLOSURE = {
  side: "right",
  steady: "left",
  mouth: "top",
  before: ahead(0.04, 1.12, 0.32),
  seat: pose(0, 0, 0, yawed(-30)),
  turnDegrees: 60,
  lifted: { x: 0, y: 0.04, z: 0 },
  approachSeconds: 0.7,
  turnSeconds: 0.6,
  liftSeconds: 0.35,
} as const;

/** A bolt at bench height whose axis points up, and the wrench that fits it. */
const BOLT_HEAD = { type: "site", entity: "nut", site: "drive" } as const;
const WRENCH = { type: "site", entity: "wrench", site: "drive" } as const;

function bolt(): IAutoMovieMotionPerformance.IProp {
  return {
    ...placed("nut", AutoMovieArchetypeWheelService.createFastener({ location: here(), id: "nut", mass: 0.24 }),
      { x: 0.02, y: 0.92, z: 0.4 }, AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(90)),
    fixed: true,
  };
}

function wrench(): IAutoMovieMotionPerformance.IProp {
  return {
    ...placed("wrench", AutoMovieArchetypeWheelService.createWrench({ location: here(), id: "wrench", mass: 1.1 }), { x: 0, y: 0, z: 0 }),
    held: { subject: "a", side: "right", site: "grip" },
  };
}

/** The wrench is on the bolt from one instant to the other. */
function onBolt(from: string, to: string): IMotionFeaturePromise {
  return {
    type: "meet", a: { type: "site", prop: "wrench", site: "drive" }, b: { type: "site", prop: "nut", site: "drive" },
    during: { type: "between", from: at(from), to: at(to) },
  };
}

/** The wrench's grip goes round the upright axis of the bolt. */
function wrenchTurned(from: string, to: string, degrees: number): IMotionFeaturePromise {
  const grip: IMotionFeaturePoint = { type: "site", prop: "wrench", site: "grip" };
  return {
    type: "turned", point: grip, of: grip, from: at(from), to: at(to),
    about: { point: { type: "site", prop: "nut", site: "drive" }, at: at(from) }, degrees,
  };
}

const HUB_SEAT: IMotionFeaturePoint = { type: "site", prop: "hub", site: "mount" };
const WHEEL_SEAT: IMotionFeaturePoint = { type: "site", prop: "wheel", site: "mount" };

/** A wheel on its hub with the axle at bench height, its outer side to the performer. */
function hung(): IAutoMovieMotionPerformance.IProp[] {
  const { createHub, createWheel, REFERENCE } = AutoMovieArchetypeWheelService;
  const where: IAutoMovieVector3 = { x: 0, y: 0.95 - REFERENCE.radius, z: 0.62 };
  return [
    { ...placed("hub", createHub({ location: here(), id: "hub", mass: 5 }), where, yawed(90)), fixed: true },
    {
      ...placed("wheel", createWheel({ location: here(), id: "wheel", mass: 12 }), where, yawed(90)),
      // Both roots coincide, so the wheel's root lies in the seat as far below the axle as the hub's:
      // the seat's +X points up and its +Y out along the axle.
      mounted: {
        prop: "hub", point: "mount",
        offset: {
          position: { x: -REFERENCE.radius, y: 0, z: 0 },
          rotation: AutoMovieGeometryQuaternion.inverse(AutoMovieGeometryMath.quaternionFromBasis(
            { x: 0, y: 1, z: 0 }, { x: 1, y: 0, z: 0 }, { x: 0, y: 0, z: -1 },
          )),
        },
      },
    },
  ];
}

function standing(): AutoMovieMotionHumanChainCore {
  return taken([]);
}

/** The drill's bit point in its own frame, as `drill` stages its `tip`. */
const BIT: IAutoMovieVector3 = { x: 0, y: 0.13, z: 0.2 };

function defaultScissors(): IAutoMovieModelDeclaration {
  return AutoMovieArchetypeScissors.create({
    location: here(),
    id: "scissors",
  });
}

function defaultChopsticks(): IAutoMovieModelDeclaration {
  return AutoMovieArchetypeChopsticks.create({
    location: here(),
    id: "tool",
  });
}

const DEFAULT_CUTLERY: NonNullable<IUtensilStage["cutlery"]> = {
  knife: {
    location: here(),
    model: "eichenlaub",
    gripDiameter: 0.0095,
  },
  fork: {
    location: here(),
    blade: 0.045,
    bladeWidth: 0.025,
    gripDiameter: 0.0095,
  },
};

const DEFAULT_SPOON: AutoMovieArchetypeSpoon.IParams = {
  location: here(),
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

const DEFAULT_BROOM: AutoMovieArchetypeBroom.IParams = {
  location: here(),
  width: 0.3,
  length: 1.56,
  shaftDiameter: 0.025,
  mass: 0.7,
  upperGripHeight: 1.16,
  lowerGripHeight: 0.86,
};

const DEFAULT_MOP: AutoMovieArchetypeMop.IParams = {
  location: here(),
  width: 0.3,
  length: 1.39,
  shaftDiameter: 0.025,
  mass: 0.7,
  upperGripHeight: 1.02,
  lowerGripHeight: 0.75,
};
