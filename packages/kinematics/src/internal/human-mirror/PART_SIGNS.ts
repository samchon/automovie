import type { IHumanAction } from "../human-action/IHumanAction";
import type { MirrorOp } from "./MirrorOp";
import type { MirrorRow } from "./MirrorRow";
import { exchangeSide } from "./exchangeSide";
import { isRecord } from "./isRecord";
import { negateQuantity } from "./negateQuantity";
import { reflectEffectorAxis } from "./reflectEffectorAxis";
import { reflectMeasure } from "./reflectMeasure";

/** A turn that an object states only when it holds the named field. */
function negateBeside(field: string): MirrorOp {
  return (value, owner) => field in owner ? negateQuantity(value) : value;
}

/** Coordinates of a body posture and its limb goals, in the frame the posture is keyed in. */
const POSTURE: MirrorRow = {
  on: "side",
  root: { local: "vector" },
  velocity: { local: "vector" },
  after: { local: "vector" },
  point: { local: "vector" },
  bend: { local: "vector" },
  normal: { local: "vector" },
  rotation: { local: "rotation" },
  about: { local: "vector" },
  contact: "vector",
  yaw: "localNegate",
  turn: (value, _, { local }) =>
    isRecord(value) && "w" in value
      ? local
        ? reflectMeasure("rotation", value)
        : value
      : negateQuantity(value),
};

/** The change of posture over a seat states its own side, the left when absent. */
const SEAT: MirrorRow = {
  offset: (value) =>
    isRecord(value)
      ? {
          ...value,
          side: exchangeSide((value.side as string | undefined) ?? "left"),
        }
      : value,
};

/**
 * The fields of each part that the mirror image changes beyond its named sides,
 * by the sign convention of their contracts. Clinical angles of a limb and
 * lateral distances measured from its own side stay.
 */
export const PART_SIGNS: Readonly<Record<IHumanAction.Part["type"], MirrorRow>> = {
  add: {},
  aim: { axis: reflectEffectorAxis },
  answerForce: { on: "side" },
  bearPerson: {
    on: "side",
    turn: "negate",
    arms: "swap",
    clings: "swap",
    holds: "swap",
    fingers: "vector",
  },
  bearingBear: {},
  bearingCompress: {},
  board: {},
  brace: {},
  claim: {},
  climb: {},
  coast: { spin: "axial" },
  contact: {},
  crawl: {},
  crawlDown: {},
  cue: {},
  custodyBend: {},
  custodyCarry: {},
  custodyCradle: {},
  custodyGive: {},
  custodyJuggle: { lead: { absent: "right" } },
  custodyLaunch: { velocity: { local: "vector" } },
  custodyLoose: {},
  custodyMove: { pose: { local: "transform" } },
  custodyPlace: {},
  custodyPush: { pose: { local: "transform" } },
  custodyReceive: {},
  custodyRegrip: {},
  custodyShare: { pose: { local: "transform" } },
  custodyStrike: { velocity: { local: "vector" } },
  custodyTool: {},
  custodyTransfer: {},
  defaults: {},
  drawAcross: {},
  drive: {},
  entered: {},
  enteredStanding: {},
  exertForce: { on: "side" },
  expression: {},
  fingerOverlay: {},
  flight: {
    twists: "negate",
    push: "vector",
    spin: "axial",
    somersaults: (value, { axis }) =>
      axis === "sagittal" ? negateQuantity(value) : value,
  },
  flightBounce: {},
  flightFall: {},
  flightImpact: { spin: "axial" },
  flightLand: {},
  flightLeap: { push: "vector" },
  flightTakeoff: { push: "vector", spin: "axial" },
  flightTether: {},
  fly: {},
  follow: {},
  footBounce: {},
  footPlant: { yaw: "keep" },
  footSlide: { along: "vector" },
  footwork: {},
  freeHand: {},
  glide: { on: "side" },
  gripDrive: {},
  gripDriveTool: {},
  gripOn: {},
  handBack: { site: "side", turn: "negate" },
  handClose: {},
  handDriveHeld: {},
  handFasten: {},
  handSeparatingZip: {},
  handSequence: {},
  handShape: {},
  hang: { turn: negateBeside("holds") },
  holdsProp: {},
  immersed: {},
  intercept: {},
  jointLimits: {},
  keepClear: {},
  kneel: {},
  lie: {},
  lieDown: { legs: { absent: "left", of: ["posture", "sitSide"] } },
  lieOn: {},
  limb: POSTURE,
  lookAt: {},
  lookTilt: { roll: "keep", yaw: "keep", toward: { absent: "left" } },
  lower: { hand: { absent: "right" } },
  meetingLink: {},
  meetingPose: {},
  moveHeld: {},
  nestle: {},
  of: {},
  offerLimb: {},
  oneFooted: {},
  poseKeys: POSTURE,
  prepared: {},
  pressSites: {},
  reachArm: {},
  reachBoth: {},
  reachFace: {},
  reachLeg: {},
  reachOpenPalmReturn: {},
  reachOverHead: {},
  reachPoint: {},
  reachStrike: { through: "vector" },
  reachThread: {},
  ride: {},
  roll: {},
  scoot: { side: { absent: "right" } },
  seatCycle: SEAT,
  seatKeys: SEAT,
  settle: POSTURE,
  sided: {},
  slot: {},
  speak: {},
  stanceSupport: { turn: negateBeside("contacts") },
  stand: { side: { absent: "right" } },
  standUp: { to: "side" },
  standingEntry: {},
  stayBetween: {},
  stepClimb: {},
  stepLocomote: { azimuth: "negate" },
  stepLunge: {},
  stepOver: { lead: { absent: "right" } },
  stepShuffle: { turn: "negate" },
  strike: { through: "vector" },
  support: {
    on: "side",
    heading: "negate",
    point: "vector",
    normal: "vector",
    turn: negateBeside("contacts"),
  },
  swim: { turn: "negate" },
  swing: {},
  together: {},
  traceAlong: {},
  traceSwipe: { from: "negate", to: "negate" },
  travel: {},
  trunkCrouch: {},
  trunkHead: { turn: "negate" },
  trunkLean: { shift: "negate", azimuth: "negate" },
  trunkTurn: { degrees: "negate" },
  tumble: {
    on: "side",
    turns: (value, { axis }) =>
      axis === "transverse" ? value : negateQuantity(value),
  },
  typing: {},
  voice: { stop: { absent: "left", of: ["type", "fretted"] } },
  walkSchedule: {},
  withdraw: {},
};
