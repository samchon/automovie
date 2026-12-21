import { AutoMovieArchetypeSeat, AutoMovieArchetypeTable } from "@automovie/archetypes";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieMotionHumanArmWrestle, IAutoMovieMotionHumanSocial, IAutoMovieMotionPerformance } from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanSocial } from "../../../templates/interaction/social/AutoMovieMotionHumanSocial";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

interface IArmWrestleStage {
  sit?: Omit<Parameters<typeof AutoMovieMotionHumanEveryday.sit>[0], "seat">;
  reversals?: readonly [AutoMovieMotionHumanSocial.IReversal, ...AutoMovieMotionHumanSocial.IReversal[]];
}

/**
 * Two people sit on dining chairs across a dining table and arm wrestle: the
 * palms meet as the bout is set, the bout runs its authored phases, and the
 * author's winner is the one who presses the other's hand down.
 */
export function armWrestleFeatures(stage: IArmWrestleStage = {}): readonly IMotionFeatureCase[] {
  const sit = stage.sit ?? DEFAULT_SIT;
  const reversals = stage.reversals ?? DEFAULT_REVERSALS;
  return (["one", "other"] as const).map(
    (winner): IMotionFeatureCase => ({
      name: `social-arm-wrestle-${winner}-wins`,
      location: { file: "packages/motions/src/executable/cases/feature/armWrestleFeatures.ts", line: 20, column: 7 },
      performers: [
        { subject: "a", body: "m-average", at: { x: 0, y: 0, z: -CHAIR }, yaw: 0 },
        { subject: "b", body: "m-average", at: { x: 0, y: 0, z: CHAIR }, yaw: 180 },
      ],
      props: [chair("chairA", -CHAIR, 0), chair("chairB", CHAIR, 180), table()],
      composition: AutoMovieMotionHumanChain.together(
        (["first", "second"] as const).map((role, index) => ({
          chain: AutoMovieMotionHumanChain.subject(index === 0 ? "a" : "b").play({
            id: "sit",
            location: { file: "packages/motions/src/executable/cases/feature/armWrestleFeatures.ts", line: 30, column: 13 },
            ...AutoMovieMotionHumanEveryday.sit({
              ...sit,
              seat: { carrier: index === 0 ? "chairA" : "chairB", point: "seat" },
            }),
          }),
          playing: {
            id: "armWrestleRole",
            location: { file: "packages/motions/src/executable/cases/feature/armWrestleFeatures.ts", line: 37, column: 13 },
            ...AutoMovieMotionHumanSocial.armWrestleRole({
              ...contest(winner),
              reversals,
              first: { performer: "a", action: "armWrestleRole" },
              second: { performer: "b", action: "armWrestleRole" },
            }, role),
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
          a: { type: "region", subject: "a", region: "palmRight" },
          b: { type: "region", subject: "b", region: "palmRight" },
          during: { type: "at", instants: [event("set")] },
          flat: true,
        },
      ],
    }),
  );
}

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
    sway: 4,
    pin: 15,
    timing: TIMING,
    winner,
  };
}

/** A dining chair facing the table. */
function chair(subject: string, z: number, yaw: number): IAutoMovieMotionPerformance.IProp {
  return AutoMovieMotionHumanObject.prop({
    id: subject,
    location: { file: "packages/motions/src/executable/cases/feature/armWrestleFeatures.ts", line: 99, column: 5 },
    subject: AutoMovieArchetypeSeat.create(
      { location: { file: "packages/motions/src/executable/cases/feature/armWrestleFeatures.ts", line: 100, column: 46 }, kind: "dining", mass: 5 },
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
    location: { file: "packages/motions/src/executable/cases/feature/armWrestleFeatures.ts", line: 110, column: 5 },
    subject: AutoMovieArchetypeTable.create(
      { location: { file: "packages/motions/src/executable/cases/feature/armWrestleFeatures.ts", line: 111, column: 47 }, kind: "dining", mass: 25 },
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
