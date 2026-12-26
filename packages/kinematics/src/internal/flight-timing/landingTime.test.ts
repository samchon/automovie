import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieRig, IAutoMovieRigAxis, IAutoMovieStaging, IAutoMovieStagingInstant, IAutoMovieVector3 } from "@automovie/interface";
import { describe, test } from "vitest";

import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { offsetFrom } from "../test/trial/offsetFrom";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { placeGround } from "../test/trial/placeGround";
import { playRounds } from "../test/trial/playRounds";
import { spanOf } from "../test/trial/spanOf";
import { turnBy } from "../test/trial/turnBy";

/** Metres of the root over the ground while the body stands, and at its lowest. */
const [STANDS, LOW] = [0.52, 0.4];

/** The mass comes down at 1 m/s and stops within about 7 cm, so every joint stays far below its limits. */
const SHORT: IBeats = { begin: 0.6, low: 0.4, leave: 0.25, land: 0.2, end: 0.15 };

/** A foot is a point, so the leg turns freely about it. */
const OPEN = { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } } as const;

/** All mass is in the trunk, so its middle is the root of the body whatever the legs do. */
const BODIES: readonly ISprung[] = [
  { name: "four legs with knees", rig: legged(4) },
  { name: "two legs with knees", rig: legged(2) },
  { name: "a load on a drive", rig: driven() },
];

describe("The time from a landing to the end", (): void => {
  test.each(BODIES)("$name keeps its wished beats when 0.15 s are left to take up the landing", ({ rig }): void => {
    const { timed: { staging, schedule: { seconds } }, detail } = playRounds(stage(rig, SHORT));
    let expected: number = 0;
    for (const [name, lasts] of Object.entries(SHORT)) {
      expected += lasts;
      const second: number = seconds[staging.statements.find(({ address }) => address.path.at(-1) === name)!.from]!;
      near(second, expected, TRIAL_SETTING.tolerance.time, `${name} ${detail}`);
    }
  });
});

function stage(rig: IAutoMovieRig, beats: IBeats): IAutoMovieStaging {
  const { id } = rig;
  const comes = (name: string, after: string, prefers: number): IAutoMovieStagingInstant =>
    ({ type: "instant", id: name, bounds: [{ after: atMoment(after), least: 0, prefers }] });
  const contacts = (name: string, from: string, to: string, begin?: NonNullable<Parameters<typeof meetAt>[4]>["begin"]) => hipsOf(rig.sites!.length).map(({ x, z }, leg) =>
    meetAt(`${name}${leg}`, spanOf(atMoment(from), atMoment(to)), offsetFrom(onBody("ground", "floor"), { x, y: 0, z }), onBody(id, `foot${leg}`), { hold: OPEN, ...(begin === undefined ? {} : { begin }) }));
  return {
    ...TRIAL_SETTING, id: "landing", end: atMoment("end"),
    bodies: [placeGround(), placeBody(id, rig, { place: { ...TRIAL_ORIGIN, position: { x: 0, y: STANDS, z: 0 } } })],
    statements: [
      momentAt("start", 0), momentAt("end", beats.begin + beats.low + beats.leave + beats.land + beats.end),
      comes("begin", "start", beats.begin), comes("low", "begin", beats.low), comes("leave", "low", beats.leave), comes("land", "leave", beats.land),
      ...contacts("stands", "start", "begin"),
      ...contacts("leaves", "begin", "leave"),
      ...contacts("lands", "land", "end", { over: 0, approach: { from: atMoment("leave") } }),
      { ...goalOnPlace("sinks", atMoment("low"), onBody(id), { x: 0, y: LOW, z: 0 }), approach: { from: atMoment("begin") } },
    ],
  };
}

/** Where the legs hang on the trunk. */
function hipsOf(legs: number): readonly IAutoMovieVector3[] {
  if (legs === 1) return [TRIAL_ORIGIN.position];
  return Array.from({ length: legs }, (_, leg) => ({ x: leg % 2 === 0 ? 0.1 : -0.1, y: 0, z: legs === 2 ? 0 : leg < 2 ? 0.25 : -0.25 }));
}

/** A trunk of 20 kg on legs without mass, each of two bars of 0.3 m. */
function legged(legs: number): IAutoMovieRig {
  const rest: number = (AutoMovieGeometryMath.acos(STANDS / 0.6) * 180) / Math.PI;
  const turn = (id: string, direction: IAutoMovieVector3, least: number, most: number, at: number): IAutoMovieRigAxis =>
    ({ id, motion: "turn", direction, range: { least, most }, rest: at, speed: 1080, acceleration: 10800 });
  const hips: readonly IAutoMovieVector3[] = hipsOf(legs);
  const along: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
  return {
    ...trunk("legged"),
    links: [...trunk("legged").links, ...hips.flatMap((_, leg) => [bare(`thigh${leg}`), bare(`shank${leg}`)])],
    joints: hips.flatMap((position, leg) => [
      { id: `hip${leg}`, parent: "trunk", child: `thigh${leg}`, frame: { ...TRIAL_ORIGIN, position }, motion: { type: "axes" as const, axes: [turn("spread", { x: 0, y: 0, z: 1 }, -40, 40, 0), turn("swing", along, -80, 80, -rest)] } },
      { id: `knee${leg}`, parent: `thigh${leg}`, child: `shank${leg}`, frame: { ...TRIAL_ORIGIN, position: { x: 0, y: -0.3, z: 0 } }, motion: { type: "axes" as const, axes: [turn("bend", along, 2, 140, 2 * rest)] } },
    ]),
    sites: hips.map((_, leg) => footOn(leg, `shank${leg}`, { x: 0, y: -0.3, z: 0 })),
  };
}

/** The same trunk on one slider that is as long as the legs. */
function driven(): IAutoMovieRig {
  return {
    ...trunk("driven"),
    links: [...trunk("driven").links, bare("runner")],
    joints: [{
      id: "slider", parent: "trunk", child: "runner", frame: TRIAL_ORIGIN,
      motion: { type: "axes", axes: [{ id: "reach", motion: "slide", direction: { x: 0, y: -1, z: 0 }, range: { least: 0.1, most: 0.6 }, rest: STANDS, speed: 5, acceleration: 50 }] },
    }],
    sites: [footOn(0, "runner", TRIAL_ORIGIN.position)],
  };
}

function trunk(id: string): IAutoMovieRig {
  return {
    type: "rig", id, materials: [{ id: "rubber", friction: 1, restitution: 0, compliance: 0, damping: 0 }],
    links: [{ id: "trunk", mass: { mass: 20, centre: TRIAL_ORIGIN.position, moments: { x: 0.6, y: 0.8, z: 0.3 }, products: TRIAL_ORIGIN.position }, solids: [] }],
  };
}

function bare(id: string): IAutoMovieRig["links"][number] {
  return { id, mass: { mass: 0, centre: TRIAL_ORIGIN.position, moments: TRIAL_ORIGIN.position, products: TRIAL_ORIGIN.position }, solids: [] };
}

function footOn(leg: number, link: string, position: IAutoMovieVector3): NonNullable<IAutoMovieRig["sites"]>[number] {
  return { id: `foot${leg}`, material: "rubber", surface: { type: "point" }, on: { type: "link", id: link, frame: { position, rotation: turnBy("z", 180) } } };
}

/** How many seconds pass from each beat to the next one. */
interface IBeats {
  /** How long it stands first. */
  readonly begin: number;
  readonly low: number;
  readonly leave: number;
  readonly land: number;

  /** What is left behind the landing. */
  readonly end: number;
}

/** A body whose joints bear and take up a jump. */
interface ISprung {
  readonly name: string;
  readonly rig: IAutoMovieRig;
}
