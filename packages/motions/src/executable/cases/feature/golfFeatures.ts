import {
  AutoMovieGeometryFilmToleranceOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import {
  AutoMovieArchetypeBall,
  AutoMovieArchetypeGolfClub,
  AutoMovieArchetypeGolfTee,
} from "@automovie/archetypes";

import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetBetween,
  IAutoMovieMotionFrameTargetOffset,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanSport } from "../../../templates/activity/sport/AutoMovieMotionHumanSport";
import { AutoMovieMotionHumanHandling } from "../../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

type GolfBallParams = Omit<AutoMovieArchetypeBall.IParams, "location" | "kind">;
type GolfClubParams = Omit<AutoMovieArchetypeGolfClub.IParams, "location" | "kind"> & { seed?: number };

interface IGolfStage {
  ball?: { params: GolfBallParams; radius: number; seed?: number };
  teeDensity?: number;
  driver?: GolfClubParams;
  putter?: GolfClubParams;
  addressLift?: number;
  driveFollowSeconds?: number;
  puttFollowSeconds?: number;
}

/**
 * A club taken up and addressed strikes the ball at the named impact, and the
 * ball leaves with the stroke. Placements and strokes are the gallery's golf
 * scene's, on a level floor.
 */
export function golfFeatures(stage: IGolfStage = {}): readonly IMotionFeatureCase[] {
  return [drive(stage), putt(stage)];
}

/** A driver from a tee. */
function drive(stage: IGolfStage): IMotionFeatureCase {
  const tee: IAutoMovieVector3 = { x: -0.92, y: 0.0214, z: 0.62 };
  const ballSpec = stage.ball ?? DEFAULT_BALL;
  const ball = AutoMovieArchetypeBall.create(
    { ...ballSpec.params, location: { file: "packages/motions/src/executable/cases/feature/golfFeatures.ts", line: 40, column: 48 }, kind: "golf" },
    ballSpec.seed,
  );
  const radius: number = ballSpec.radius;
  const teeDensity = stage.teeDensity ?? 600;
  const followSeconds = stage.driveFollowSeconds ?? 0.45;
  return hit({
    name: "sport-golf-drive",
    body: "m-average",
    at: { x: -1, y: 0, z: 0 },
    club: {
      prop: "driver",
      kind: "driver",
      at: { x: -1.35, y: 0, z: 0.25 },
      spec: stage.driver ?? DEFAULT_DRIVER,
    },
    ball: { prop: "golfBall", at: tee, model: ball },
    extra: [
      AutoMovieMotionHumanObject.prop({
        id: "tee",
        location: { file: "packages/motions/src/executable/cases/feature/golfFeatures.ts", line: 55, column: 9 },
        subject: AutoMovieArchetypeGolfTee.create({
          location: { file: "packages/motions/src/executable/cases/feature/golfFeatures.ts", line: 56, column: 53 },
          height: tee.y,
          density: teeDensity,
        }),
        frame: { position: { x: tee.x, y: 0, z: tee.z }, rotation: AutoMovieGeometryQuaternion.identity() },
        fixed: true,
      }),
    ],
    hold: 0.8,
    addressLift: stage.addressLift ?? 0.06,
    stroke: {
      kind: "golfDrive",
      tool: "driver",
      ball: "golfBall",
      hand: "right",
      support: SUPPORT,
      target: contact(
        "golfBall",
        { ...tee, y: tee.y + radius },
        radius,
        { x: 1, y: 0.22, z: 0 },
      ),
      ready: 0.6,
      swing: 0.24,
      followSeconds,
      recovery: 0.65,
      lean: 30,
      speed: 41,
      follow: 0.3,
      velocity: { x: 58, y: 13, z: 0 },
      windup: {},
      turn: { backswing: -48, finish: 52, finishAfter: 0.4 },
    },
  });
}

/** A putt along the floor. */
function putt(stage: IGolfStage): IMotionFeatureCase {
  const place: IAutoMovieVector3 = { x: 2.4, y: 0, z: 1.5 };
  const ballSpec = stage.ball ?? DEFAULT_BALL;
  const ball = AutoMovieArchetypeBall.create(
    { ...ballSpec.params, location: { file: "packages/motions/src/executable/cases/feature/golfFeatures.ts", line: 90, column: 48 }, kind: "golf" },
    ballSpec.seed,
  );
  const radius: number = ballSpec.radius;
  const followSeconds = stage.puttFollowSeconds ?? 0.35;
  return hit({
    name: "sport-golf-putt",
    body: "f-average",
    at: { x: 2.35, y: 0, z: 1.1 },
    club: {
      prop: "putter",
      kind: "putter",
      at: { x: 2.05, y: 0, z: 1.2 },
      spec: stage.putter ?? DEFAULT_PUTTER,
    },
    ball: { prop: "puttBall", at: place, model: ball },
    extra: [],
    hold: 0.6,
    addressLift: stage.addressLift ?? 0.06,
    stroke: {
      kind: "golfPutt",
      tool: "putter",
      ball: "puttBall",
      hand: "right",
      support: SUPPORT,
      target: contact(
        "puttBall",
        { ...place, y: radius },
        radius,
        { x: 1, y: 0, z: 0 },
      ),
      ready: 0.3,
      swing: 0.32,
      followSeconds,
      recovery: 0.45,
      lean: 32,
      speed: 1.4,
      follow: 0.14,
      velocity: { x: 1.4, y: 0, z: 0 },
    },
  });
}

/** Take the club up, address the ball and strike it. */
function hit(props: {
  name: string;
  body: string;
  at: IAutoMovieVector3;
  club: {
    prop: string;
    kind: AutoMovieArchetypeGolfClub.Kind;
    at: IAutoMovieVector3;
    spec: GolfClubParams;
  };
  ball: {
    prop: string;
    at: IAutoMovieVector3;
    model: AutoMovieMotionHumanObject.IPlacement["subject"];
  };
  extra: NonNullable<IMotionFeatureCase["props"]>;
  hold: number;
  addressLift: number;
  stroke: Parameters<typeof AutoMovieMotionHumanSport.implementHit>[0];
}): IMotionFeatureCase {
  const { seed, ...clubParams } = props.club.spec;
  const impact: IMotionFeatureCase.IEvent = {
    type: "event",
    subject: "a",
    event: "impact",
    action: "implementHit",
  };
  return {
    name: props.name,
    location: { file: "packages/motions/src/executable/cases/feature/golfFeatures.ts", line: 156, column: 5 },
    performers: [{ subject: "a", body: props.body, at: props.at }],
    props: [
      AutoMovieMotionHumanObject.prop({
        id: props.club.prop,
        location: { file: "packages/motions/src/executable/cases/feature/golfFeatures.ts", line: 161, column: 9 },
        subject: AutoMovieArchetypeGolfClub.create(
          { ...clubParams, location: { file: "packages/motions/src/executable/cases/feature/golfFeatures.ts", line: 162, column: 54 }, kind: props.club.kind },
          seed,
        ),
        frame: { position: props.club.at, rotation: AutoMovieGeometryQuaternion.identity() },
      }),
      AutoMovieMotionHumanObject.prop({
        id: props.ball.prop,
        location: { file: "packages/motions/src/executable/cases/feature/golfFeatures.ts", line: 167, column: 9 },
        subject: props.ball.model,
        frame: { position: props.ball.at, rotation: AutoMovieGeometryQuaternion.identity() },
      }),
      ...props.extra,
    ],
    composition: AutoMovieMotionHumanChain.subject("a")
      .play({
        id: "pickUp",
        location: { file: "packages/motions/src/executable/cases/feature/golfFeatures.ts", line: 176, column: 9 },
        ...AutoMovieMotionHumanHandling.pickUp({
          prop: props.club.prop,
          hand: "right",
          handle: "primaryGrip",
          lift: 0.05,
          reach: 0.45,
          gripClosed: 0.12,
          liftOff: 0.2,
          lifted: 0.35,
          use: { tip: "head", line: "forearm" },
        }),
      })
      .play({
        id: "racket",
        location: { file: "packages/motions/src/executable/cases/feature/golfFeatures.ts", line: 187, column: 9 },
        ...AutoMovieMotionHumanSport.racket(address(props.club.prop, props.hold, props.addressLift)),
      })
      .play({
        id: "implementHit",
        location: { file: "packages/motions/src/executable/cases/feature/golfFeatures.ts", line: 192, column: 9 },
        ...AutoMovieMotionHumanSport.implementHit(props.stroke),
      }),
    promises: [
      {
        type: "travel",
        point: { type: "site", prop: props.ball.prop, site: "grip" },
        from: { type: "film", bound: "start" },
        to: impact,
        measure: "distance",
        maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
      },
      {
        type: "travel",
        point: { type: "site", prop: props.ball.prop, site: "grip" },
        from: impact,
        to: { type: "film", bound: "end" },
        measure: "floor",
        minimum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
      },
    ],
  };
}

/** The clubhead stays near the ground with the shaft leaning back to both hands. */
function address(
  implement: string,
  hold: number,
  lift: number,
): AutoMovieMotionHumanSport.IRacket {
  const putter: boolean = implement === "putter";
  const face = AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90);
  const shaft = AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(
    putter ? -6 : -22,
  );
  return {
    kind: "golfAddress",
    implement,
    first: "left",
    hand: "right",
    lift,
    hold,
    address: {
      feet: { left: beside(0.21, 0.04), right: beside(-0.21, -0.04) },
      step: [0.2, 0.43],
      recovery: 0.3,
      lean: putter ? 46 : 30,
      tool: {
        frame: FLOOR,
        pose: {
          position: putter
            ? { x: 0.02, y: 0.06, z: 0.22 }
            : { x: 0.08, y: 0.02, z: 0.53 },
          rotation: AutoMovieGeometryQuaternion.multiply(shaft, face),
        },
        support: "supportGrip",
        freedom: { type: "cylinder", axis: { x: 1, y: 0, z: 0 } },
      },
    },
  };
}

function beside(
  x: number,
  z: number,
): IAutoMovieMotionFrameTargetOffset<IAutoMovieMotionFrameTarget> {
  return {
    type: "offset",
    of: FLOOR,
    transform: { position: { x, y: 0, z }, rotation: IDENTITY },
  };
}

/** Place the working face one radius behind the ball's displayed centre. */
function contact(
  ball: string,
  centre: IAutoMovieVector3,
  radius: number,
  normal: IAutoMovieVector3,
): IAutoMovieMotionFrameTarget {
  const { rotation } = AutoMovieGeometryTransform.facing(centre, normal, {
    x: 0,
    y: 0,
    z: -1,
  });
  const guide: IAutoMovieMotionFrameTarget = {
    type: "world",
    transform: {
      position: AutoMovieGeometryVector3.add(centre, normal),
      rotation,
    },
  };
  return {
    type: "offset",
    of: {
      type: "aimed",
      at: { type: "site", entity: ball, site: "grip" },
      toward: guide,
      roll: guide,
    },
    transform: { position: { x: 0, y: -radius, z: 0 }, rotation: IDENTITY },
  };
}

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/** The floor midpoint between the performer's soles, turned by the floor heading. */
const FLOOR: IAutoMovieMotionFrameTargetBetween = {
  type: "between",
  a: { type: "site", site: "soleLeft" },
  b: { type: "site", site: "soleRight" },
  axes: "root",
};

/** The other hand on its own grip, free to turn about the shaft. */
const SUPPORT: AutoMovieMotionHumanSport.IImplementImpact["support"] = {
  site: "supportGrip",
  freedom: { type: "cylinder", axis: { x: 1, y: 0, z: 0 } },
};

const DEFAULT_BALL: NonNullable<IGolfStage["ball"]> = {
  params: { grip: "power" },
  radius: 0.02135,
  seed: 1,
};

const DEFAULT_DRIVER: GolfClubParams = {
  headDensity: 2,
  shaftDiameter: 0.013,
  headHeight: 0.06,
  gripLength: 0.2667,
  gripDiameter: 0.024,
  mass: 0.29,
  headWidth: 0.11,
  headDepth: 0.1,
  seed: 1,
};

const DEFAULT_PUTTER: GolfClubParams = {
  headDensity: 2,
  shaftDiameter: 0.013,
  headHeight: 0.03,
  gripLength: 0.2667,
  gripDiameter: 0.024,
  mass: 0.5,
  headWidth: 0.1,
  headDepth: 0.025,
  seed: 1,
};
