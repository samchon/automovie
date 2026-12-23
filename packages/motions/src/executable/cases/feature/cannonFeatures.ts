import {
  AutoMovieArchetypeCannon, AutoMovieArchetypeProjectile, AutoMovieArchetypeStagePrimingWire, AutoMovieArchetypeStageSpongeRammer,
} from "@automovie/archetypes";
import type { IAutoMovieMotionHumanPlay, IAutoMovieMotionPerformance, IAutoMovieVector3 } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanCannon as Cannon } from "../../../templates/cannon/AutoMovieMotionHumanCannon";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { socialActCase } from "../internal/socialActCase";
import { actingAt, actingDuring, actingEvent, actingOrder } from "./actingCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { AHEAD, goesTo, gripsOn, region, siteAt, still, touches, UP } from "./workCase";

const { at, fixture, loose } = socialActCase;
const LOCATION = here();

const BACK = { x: 0, y: 0, z: -1 } as const;
const DOWN = { x: 0, y: -1, z: 0 } as const;

/** Each duty of a field gun's crew by itself, on the 6-pounder and with its own tools, and the drill of all five. */
export function cannonFeatures(): readonly IMotionFeatureCase[] {
  return [
    swab("f-small"), swab("m-tall"), ram(), load(), prick(), seat(), cover(),
    elevate(1), elevate(-1), traverse(), pullLanyard(), crew(), drill(), command(),
  ];
}

/**
 * The gun in battery, its muzzle toward +Z.
 *
 * By the 1862 Ordnance Manual's figures of the archetype the muzzle stands 0.87 m ahead of
 * the axle and 1.09 m high, the vent 0.56 m behind it and 1.23 m high, the elevating screw
 * 0.65 m, the handspike 2.6 m and the lanyard's toggle 4.2 m behind it.
 */
const GUN: IAutoMovieMotionPerformance.IProp = fixture(
  "gun", AutoMovieArchetypeCannon.create({ location: LOCATION, id: "gun", kind: "fieldGun", recoil: 1.6 }, 1), at(0, 0, 0),
);

/** Where each of the crew stands. */
const POSTS = {
  // Beside the staff, the right shoulder toward the gun.
  n1: { at: { x: 0.45, y: 0, z: 1.6 }, yaw: -90 },
  n2: { at: { x: -0.45, y: 0, z: 0.95 }, yaw: 90 },
  n3: { at: { x: 0.45, y: 0, z: -0.4 }, yaw: -90 },
  gunner: { at: { x: 0.45, y: 0, z: -1 }, yaw: -45 },
  trail: { at: { x: 0.35, y: 0, z: -2.7 }, yaw: -90 },
  n4: { at: { x: 0.2, y: 0, z: -4.75 }, yaw: 0 },
} as const satisfies Record<string, Pick<IMotionFeatureCase.IPerformer, "at" | "yaw">>;

const STROKE = { reach: 0.6, stroke: 1.6, relax: 0.5 } as const;
const PLACE = { carry: 0.8, releaseSeconds: 0.18, release: 0.4, setback: 0.04, retreat: 0.04 } as const;
const DRIVE = { reach: 0.6, gripClosed: 0.14, stroke: 0.5, relax: 0.4 } as const;

/** Metres of staff in the bore, as far as a hand at its middle takes it. */
const DEPTH: number = 0.6;

function sample(id: string, holder: string, subject: IAutoMovieMotionPerformance.IProp["subject"] & object, site: string) {
  return { ...loose(id, subject as Parameters<typeof loose>[1], at(0, 0, 0)), held: { subject: holder, side: "right" as const, site } };
}

function staff(holder: string = "a"): IAutoMovieMotionPerformance.IProp {
  return sample("staff", holder, AutoMovieArchetypeStageSpongeRammer.create({ location: LOCATION, id: "staff" }, 1), "shaft");
}

function wire(holder: string = "a"): IAutoMovieMotionPerformance.IProp {
  return sample("wire", holder, AutoMovieArchetypeStagePrimingWire.create({ location: LOCATION, id: "wire", mass: 0.025 }, 1), "grip");
}

function cartridge(id: string, holder: string = "a"): IAutoMovieMotionPerformance.IProp {
  return sample(id, holder, AutoMovieArchetypeProjectile.create({ location: LOCATION, id, kind: "cartridge", diameter: 0.0165 }), "grip");
}

/** The middle of the stroke, where the tip is deepest. */
const DEEPEST: IMotionFeatureCase.Instant = {
  type: "share", from: actingEvent("strokeStart"), to: actingEvent("strokeEnd"), share: 0.5,
};

/** The tip goes in from the mouth of its socket, by at least these metres, and comes out again. */
function inAndOut(
  prop: string, tip: string, socket: string, along: IAutoMovieVector3, minimum: number,
): readonly IMotionFeaturePromise[] {
  const point = siteAt(prop, tip);
  return [
    actingOrder("ready", "strokeStart", "strokeEnd", "relax"),
    { type: "meet", a: point, b: siteAt("gun", socket), during: actingAt("strokeStart", "strokeEnd") },
    { type: "travel", point, from: actingEvent("strokeStart"), to: DEEPEST, along, minimum },
    { type: "travel", point, from: DEEPEST, to: actingEvent("strokeEnd"), along, maximum: -minimum },
  ];
}

function swab(body: string): IMotionFeatureCase {
  return duty(`cannon-sponge-${body}`, "n1", [staff()], Cannon.sponge({
    gun: "gun", rammer: "staff", hand: "right", depth: DEPTH, ...STROKE,
  }), [
    ...inAndOut("staff", "sponge", "muzzle", BACK, DEPTH - 0.02), gripsOn("right", "staff", "shaft", "start", "end"),
  ], body);
}

function ram(): IMotionFeatureCase {
  return duty("cannon-ram", "n1", [
    staff(), loose("charge", AutoMovieArchetypeProjectile.create({
      location: LOCATION, id: "charge", kind: "cartridge", diameter: 0.0165,
    }), at(0, 1.09, 0.8, 90, { x: 1, y: 0, z: 0 })),
  ], Cannon.ram({ gun: "gun", rammer: "staff", hand: "right", depth: DEPTH, ...STROKE }), [
    ...inAndOut("staff", "rammer", "muzzle", BACK, DEPTH - 0.02), gripsOn("right", "staff", "shaft", "start", "end"),
    // The head drives the charge before it and leaves it there.
    goesTo("charge", "end", "strokeStart", "strokeEnd", BACK, DEPTH - 0.2),
    still("charge", "end", "strokeEnd", "end"),
  ]);
}

function load(): IMotionFeatureCase {
  return duty("cannon-load", "n2", [cartridge("charge")], Cannon.load({
    gun: "gun", charge: "charge", hand: "right", ...PLACE,
  }), [
    actingOrder("placed", "release"), touches("right", "charge", true, actingDuring("start", "placed")),
    { type: "apart", a: siteAt("charge", "end"), b: siteAt("gun", "muzzle"), during: actingAt("placed"), maximum: 0.1 },
    // The hand goes and the charge stays in the muzzle.
    still("charge", "end", "placed", "end"), touches("right", "charge", false, actingAt("end")),
    { type: "apart", a: region("palmRight"), b: siteAt("gun", "muzzle"), during: actingAt("end"), minimum: 0.15 },
  ]);
}

function prick(): IMotionFeatureCase {
  return duty("cannon-prime-prick", "n3", [wire()], Cannon.prime({
    kind: "prick", gun: "gun", wire: "wire", hand: "right", reach: 0.6, stroke: 0.8, relax: 0.4,
  }), [
    // The wall over the bore is 8 cm thick.
    ...inAndOut("wire", "face", "vent", DOWN, 0.07), gripsOn("right", "wire", "grip", "start", "end"),
  ]);
}

function seat(): IMotionFeatureCase {
  return duty("cannon-prime-seat", "n3", [cartridge("tube")], Cannon.prime({
    kind: "seat", gun: "gun", primer: "tube", hand: "right", ...PLACE,
  }), [
    actingOrder("placed", "release"),
    { type: "apart", a: siteAt("tube", "end"), b: siteAt("gun", "vent"), during: actingAt("placed"), maximum: 0.1 },
    still("tube", "end", "placed", "end"), touches("right", "tube", false, actingAt("end")),
  ]);
}

function cover(): IMotionFeatureCase {
  return duty("cannon-prime-cover", "n3", [], Cannon.prime({ kind: "cover", gun: "gun", hand: "right", hold: 3, reach: 0.6, relax: 0.4 }), [
    actingOrder("ready", "strokeEnd"),
    { type: "meet", a: region("indexTipRight"), b: siteAt("gun", "vent"), during: actingDuring("ready", "strokeEnd") },
    { type: "last", from: actingEvent("ready"), to: actingEvent("strokeEnd"), minimum: 3 - CLOCK, maximum: 3 + CLOCK },
  ]);
}

/**
 * A quarter turn of a screw of a tenth of an inch moves its head by 0.64 mm. On the levers
 * of 0.64 m behind the trunnions and 0.89 m ahead of them the muzzle goes 0.88 mm the other
 * way.
 */
function elevate(way: 1 | -1): IMotionFeatureCase {
  return duty(`cannon-point-${way === 1 ? "raise" : "lower"}`, "gunner", [], Cannon.point({
    kind: "elevate", gun: "gun", hand: "right", turn: 90 * way, ...DRIVE,
  }), [
    actingOrder("ready", "strokeEnd", "relax"), gripsOn("right", "gun", "screw", "ready", "strokeEnd"),
    {
      type: "travel", point: siteAt("gun", "muzzle"), from: actingEvent("ready"), to: actingEvent("strokeEnd"),
      along: way === 1 ? UP : DOWN, minimum: 0.0008, maximum: 0.001,
    },
  ]);
}

function traverse(): IMotionFeatureCase {
  return duty("cannon-point-traverse", "trail", [], Cannon.point({
    kind: "traverse", gun: "gun", hand: "right", hold: 1.5, reach: 0.7, relax: 0.5,
  }), [
    actingOrder("ready", "strokeEnd", "relax"), gripsOn("right", "gun", "handspike", "ready", "strokeEnd"),
    { type: "last", from: actingEvent("ready"), to: actingEvent("strokeEnd"), minimum: 1.5 - CLOCK, maximum: 1.5 + CLOCK },
  ]);
}

function pullLanyard(): IMotionFeatureCase {
  return duty("cannon-pull-lanyard", "n4", [], Cannon.pullLanyard({ gun: "gun", hand: "right", ...DRIVE }), [
    actingOrder("ready", "strokeEnd", "relax"), gripsOn("right", "gun", "lanyard", "ready", "strokeEnd"),
    // The wire of the primer comes out by its whole length of 3.4 inches and no more.
    goesTo("gun", "lanyard", "ready", "strokeEnd", BACK, 3.4 * 0.0254 - 0.001),
    { type: "travel", point: siteAt("gun", "lanyard"), from: actingEvent("strokeEnd"), to: actingEvent("end"), along: AHEAD, maximum: 0.001 },
  ]);
}

/** One of the crew, who has stood for a moment, at one duty. */
function duty(
  name: string,
  post: keyof typeof POSTS,
  props: readonly IAutoMovieMotionPerformance.IProp[],
  play: IAutoMovieMotionHumanPlay,
  promises: readonly IMotionFeaturePromise[],
  body: string = "m-average",
): IMotionFeatureCase {
  return {
    name, location: LOCATION, promises, performers: [{ subject: "a", body, ...POSTS[post] }], props: [GUN, ...props],
    composition: stood("a").play({ id: "act", location: LOCATION, ...play }),
  };
}

function stood(subject: string): AutoMovieMotionHumanChainCore {
  return AutoMovieMotionHumanChain.subject(subject).play({ id: "stand", location: LOCATION, ...AutoMovieMotionHumanEveryday.stand({ hold: 0.3 }) });
}

const CREW = ["n1", "n2", "n3", "gunner", "n4"] as const satisfies readonly Cannon.CrewRole[];

/** Everybody at their posts with their tools in hand. */
function manned(): Pick<IMotionFeatureCase, "location" | "performers" | "props"> & Pick<Cannon.ICrew, "location"> {
  return {
    location: LOCATION, performers: CREW.map((subject) => ({ subject, body: "m-average", ...POSTS[subject] })),
    props: [GUN, staff("n1"), cartridge("charge", "n2"), wire("n3")],
  };
}

const DUTIES: Omit<Cannon.ICrew, "chains"> = {
  location: LOCATION,
  bore: { gun: "gun", rammer: "staff", hand: "right", depth: DEPTH, ...STROKE },
  charge: { gun: "gun", charge: "charge", hand: "right", ...PLACE },
  vent: { kind: "prick", gun: "gun", wire: "wire", hand: "right", reach: 0.6, stroke: 0.8, relax: 0.4 },
  aim: { kind: "elevate", gun: "gun", hand: "right", turn: 90, ...DRIVE },
  lanyard: { gun: "gun", hand: "right", ...DRIVE },
};

function chains(): Cannon.IDrillChains {
  return { n1: stood("n1"), n2: stood("n2"), n3: stood("n3"), gunner: stood("gunner"), n4: stood("n4") };
}

function of(subject: Cannon.CrewRole, action: string, event: string): IMotionFeatureCase.IEvent {
  return { type: "event", subject, action, event };
}

/** All five begin together. */
function crew(): IMotionFeatureCase {
  const acts = { n1: "sponge", n2: "load", n3: "prime", gunner: "point", n4: "pullLanyard" } as const;
  return {
    name: "cannon-crew", ...manned(), composition: Cannon.crew({ ...DUTIES, chains: chains(), duty: "sponge" }),
    promises: CREW.slice(1).map((who): IMotionFeaturePromise => ({
      type: "last", from: of("n1", acts.n1, "start"), to: of(who, acts[who], "start"), minimum: -CLOCK, maximum: CLOCK,
    })),
  };
}

/** Nobody begins before the one ahead is done, and the thumb is on the vent while the sponge is in the bore. */
function drill(): IMotionFeatureCase {
  return {
    name: "cannon-drill", ...manned(),
    composition: Cannon.composeDrill({ ...DUTIES, chains: chains(), ramTip: "rammer", coverHold: 1.6 }),
    promises: [
      {
        type: "order",
        instants: [
          of("n1", "sponge", "ready"), of("n1", "sponge", "end"), of("n2", "load", "start"), of("n2", "load", "end"),
          of("n1", "ram", "start"), of("n1", "ram", "end"), of("n3", "prime", "start"), of("n3", "prime", "end"),
          of("gunner", "point", "start"), of("gunner", "point", "end"), of("n4", "pullLanyard", "start"), of("n4", "pullLanyard", "end"),
        ],
      },
      {
        type: "meet", a: { type: "region", subject: "n3", region: "indexTipRight" }, b: siteAt("gun", "vent"),
        during: { type: "between", from: of("n1", "sponge", "ready"), to: of("n3", "cover", "strokeEnd") },
      },
    ],
  };
}

/** The piece is laid long before the thirtieth second, when the chief of the piece gives the word. */
function command(): IMotionFeatureCase {
  const seconds = 30;
  const crewed = manned();
  const stand = AutoMovieMotionHumanEveryday.stand;
  return {
    name: "cannon-drill-command", ...crewed,
    performers: [...crewed.performers, { subject: "chief", body: "m-tall", at: { x: 1.5, y: 0, z: -3 }, yaw: 0 }],
    composition: [
      ...Cannon.composeDrill({
        ...DUTIES, chains: chains(),
        command: { type: "instant", performer: "chief", anchor: "word", calls: [], iterations: [], name: "start" },
      }),
      AutoMovieMotionHumanChain.subject("chief")
        .play({ id: "wait", location: LOCATION, ...stand({ hold: seconds }) })
        .play({ id: "word", location: LOCATION, ...stand({ hold: 1 }) }),
    ],
    promises: [
      { type: "order", instants: [of("gunner", "point", "end"), of("n4", "pullLanyard", "ready")] },
      {
        type: "last", from: { type: "event", subject: "chief", action: "word", event: "start" }, to: of("n4", "pullLanyard", "ready"),
        minimum: -CLOCK, maximum: CLOCK,
      },
    ],
  };
}

/** Seconds that adding up the phases rounds away. */
const CLOCK: number = Math.sqrt(Number.EPSILON);
