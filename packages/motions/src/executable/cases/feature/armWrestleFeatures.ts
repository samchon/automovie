import { AutoMovieArchetypeSeat, AutoMovieArchetypeTable } from "@automovie/archetypes";
import {
  AutoMovieGeometryFilmToleranceOperations as Tolerance,
  AutoMovieGeometryQuaternion,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanArmWrestle,
  IAutoMovieMotionHumanSocial,
  IAutoMovieMotionPerformance,
} from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanSocial } from "../../../templates/interaction/social/AutoMovieMotionHumanSocial";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

interface IArmWrestleStage {
  sit?: Omit<Parameters<typeof AutoMovieMotionHumanEveryday.sit>[0], "seat">;
  reversals?: readonly [AutoMovieMotionHumanSocial.IReversal, ...AutoMovieMotionHumanSocial.IReversal[]];
}

/**
 * Two people sit on dining chairs across a dining table and arm wrestle: the
 * palms meet as the bout is set and stay clasped, the clasp rocks to the one who is
 * ahead, and the author's winner is the one whose palm presses the other's hand over.
 */
export function armWrestleFeatures(stage: IArmWrestleStage = {}): readonly IMotionFeatureCase[] {
  const sit = stage.sit ?? DEFAULT_SIT;
  const reversals = stage.reversals ?? DEFAULT_REVERSALS;
  return ([["one", "right"], ["other", "right"], ["one", "left"]] as const).map(
    ([winner, side]): IMotionFeatureCase => {
      const bout: AutoMovieMotionHumanSocial.IBout = {
        ...contest(winner), side, reversals,
        first: { performer: "a", action: "armWrestleRole" },
        second: { performer: "b", action: "armWrestleRole" },
      };
      return {
      name: `social-arm-wrestle-${winner}-wins${side === "left" ? "-left-handed" : ""}`,
      location: here(),
      performers: [
        { subject: "a", body: "m-average", at: { x: 0, y: 0, z: -CHAIR }, yaw: 0 },
        { subject: "b", body: "m-average", at: { x: 0, y: 0, z: CHAIR }, yaw: 180 },
      ],
      props: [chair("chairA", -CHAIR, 0), chair("chairB", CHAIR, 180), table()],
      composition: AutoMovieMotionHumanChain.together(
        (["first", "second"] as const).map((role, index) => ({
          chain: AutoMovieMotionHumanChain.subject(index === 0 ? "a" : "b").play({
            id: "sit",
            location: here(),
            ...AutoMovieMotionHumanEveryday.sit({
              ...sit,
              seat: { carrier: index === 0 ? "chairA" : "chairB", point: "seat" },
            }),
          }),
          playing: {
            id: "armWrestleRole",
            location: here(),
            // The left-handed bout takes both roles from one call, as a caller of the pair does.
            ...(side === "left" ? AutoMovieMotionHumanSocial.armWrestle(bout)[index]!
              : AutoMovieMotionHumanSocial.armWrestleRole(bout, role)),
          },
        })),
      ),
      promises: [
        {
          type: "order",
          instants: [event("set"), event("go"), event("turn"), event("pin"), event("relax")],
        },
        // The phases last as long as the author set them.
        span("go", "turn", TIMING.struggle),
        span("turn", "pin", TIMING.press),
        span("pin", "relax", TIMING.hold),
        {
          type: "meet",
          a: { type: "region", subject: "a", region: PALM[side] },
          b: { type: "region", subject: "b", region: PALM[side] },
          during: { type: "at", instants: ["set", "go", "turn", "pin", "relax"].map(event) },
          flat: true,
        },
        ...reversals.map(({ toward }, i) => over(side, toward, SWAY, `sway${i + 1}`)),
        over(side, winner, PIN, "pin"),
        over(side, winner, PIN, "relax"),
      ],
      };
    },
  );
}

/**
 * The clasp lies to the side that the palm of the one ahead faces: the first person's own
 * left for a right hand. It has gone there by the sine of the tilt over a forearm, which is
 * longer than {@link FOREARM} on every adult of the survey.
 */
function over(
  side: AutoMovieHumanSide, ahead: "one" | "other", degrees: number, at: string,
): IMotionFeaturePromise {
  const left = (ahead === "one") === (side === "right");
  return {
    type: "travel", point: { type: "region", subject: "a", region: PALM[side] },
    from: event("set"), to: event(at), along: { x: left ? 1 : -1, y: 0, z: 0 },
    minimum: FOREARM * Math.sin((degrees * Math.PI) / 180) - Tolerance.FILM_SITE,
  };
}

const PALM = { left: "palmLeft", right: "palmRight" } as const;

/** Metres from the elbow to the palm that every adult of the survey exceeds. */
const FOREARM: number = 0.25;

/** Degrees the clasp rocks while nobody leads for good, and at the pin. */
const SWAY: number = 4;
const PIN: number = 15;

/** An event of the first performer's bout. */
function event(name: string): IMotionFeatureCase.IEvent {
  return { type: "event", subject: "a", event: name, action: "armWrestleRole" };
}

/** `to` comes `seconds` after `from`, to the clock's rounding. */
function span(from: string, to: string, seconds: number): IMotionFeatureCase["promises"][number] {
  return {
    type: "last",
    from: event(from),
    to: event(to),
    minimum: seconds - ROUNDING,
    maximum: seconds + ROUNDING,
  };
}

/** The contest the author sets: the table, its face, the sway, the pin and the phases. */
function contest(winner: "one" | "other"): IAutoMovieMotionHumanSocial.IArmWrestle {
  return {
    table: TABLE_POINT,
    surface: { prop: "table", point: "top" },
    sway: SWAY,
    pin: PIN,
    timing: TIMING,
    winner,
  };
}

/** A dining chair facing the table. */
function chair(subject: string, z: number, yaw: number): IAutoMovieMotionPerformance.IProp {
  return AutoMovieMotionHumanObject.prop({
    id: subject,
    location: here(),
    subject: AutoMovieArchetypeSeat.create(
      { location: here(), kind: "dining", mass: 5 },
      1,
    ),
    frame: { position: { x: 0, y: 0, z }, rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(yaw) },
    fixed: true,
  });
}

/** A dining table between the chairs. */
function table(): IAutoMovieMotionPerformance.IProp {
  return AutoMovieMotionHumanObject.prop({
    id: "table",
    fixed: true,
    location: here(),
    subject: AutoMovieArchetypeTable.create(
      { location: here(), kind: "dining", mass: 25 },
      1,
    ),
    frame: { position: { x: 0, y: 0, z: 0 }, rotation: AutoMovieGeometryQuaternion.identity() },
  });
}

/** How far each chair stands from the table's middle, in metres. */
const CHAIR: number = 0.5;

/** The point over the table where the clasp is centred. */
const TABLE_POINT = { x: 0, y: 0.736, z: 0 };

/** The authored phases, in seconds. */
const TIMING: IAutoMovieMotionHumanArmWrestle.ITiming = {
  approach: 1.25,
  ready: 0.3,
  struggle: 3,
  press: 0.6,
  hold: 0.5,
  recover: 1,
};

/** The seconds a clock reading may differ by, as the lead cases allow. */
const ROUNDING: number = Math.sqrt(Number.EPSILON);

const DEFAULT_SIT: NonNullable<IArmWrestleStage["sit"]> = {
  descent: 0.4,
  forward: 0.3,
  settle: 0.4,
  hold: 0.3,
};

const DEFAULT_REVERSALS: NonNullable<IArmWrestleStage["reversals"]> = [
  { second: 1, toward: "one" },
  { second: 2, toward: "other" },
];
