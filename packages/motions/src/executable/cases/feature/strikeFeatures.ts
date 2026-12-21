import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  AutoMovieHumanoidSocket,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanBase,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { AutoMovieMotionHumanGuard } from "../../../primitives/human/authoring/gesture/AutoMovieMotionHumanGuard";
import { AutoMovieMotionHumanWeapon } from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanWeapon";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanStrike as Strike } from "../../../templates/activity/striking/AutoMovieMotionHumanStrike";
import { AutoMovieMotionHumanReaction as Reaction } from "../../../templates/expression/reaction/AutoMovieMotionHumanReaction";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

type Guard = Omit<Strike.IGuard, "hold">;
type StageBlow<P> = Omit<P, "target" | "outcome" | "lead">;
type Blow = StageBlow<Strike.IBlow>;

interface IStrikeStage {
  opening?: Guard;
  standalone?: Omit<Guard, "lead">;
  straight?: StageBlow<Strike.IHandBlow> & { hand: Strike.IPunch["hand"] };
  beyondReach?: StageBlow<Strike.IHandBlow> & { hand: Strike.IPunch["hand"] };
  blade?: Strike.IBladeFootwork;
  oneStep?: Strike.IStep;
  twoSteps?: Strike.IStep;
  cover?: {
    attacker: Guard;
    defender: Guard;
    jab: StageBlow<Strike.IHandBlow>;
    response: Omit<Strike.IDefend, "against" | "kind">;
  };
  unplaced?: Omit<Strike.IDefend, "against" | "kind">;
  jab?: StageBlow<Parameters<typeof Strike.jab>[0]>;
  cross?: StageBlow<Parameters<typeof Strike.cross>[0]>;
  leadHook?: StageBlow<Parameters<typeof Strike.leadHook>[0]>;
  rearHook?: StageBlow<Parameters<typeof Strike.rearHook>[0]>;
  leadUppercut?: StageBlow<Parameters<typeof Strike.leadUppercut>[0]>;
  rearUppercut?: StageBlow<Parameters<typeof Strike.rearUppercut>[0]>;
  chainPunch?: StageBlow<Parameters<typeof Strike.chainPunch>[0]>;
  rearChainPunch?: StageBlow<Parameters<typeof Strike.rearChainPunch>[0]>;
  backfist?: StageBlow<Parameters<typeof Strike.backfist>[0]>;
  hammerfist?: StageBlow<Parameters<typeof Strike.hammerfist>[0]>;
  palmHeel?: StageBlow<Parameters<typeof Strike.palmHeel>[0]>;
  horizontalElbow?: StageBlow<Parameters<typeof Strike.horizontalElbow>[0]>;
  risingElbow?: StageBlow<Parameters<typeof Strike.risingElbow>[0]>;
  descendingElbow?: StageBlow<Parameters<typeof Strike.descendingElbow>[0]>;
  spinningElbow?: StageBlow<Parameters<typeof Strike.spinningElbow>[0]>;
  spinningBackfist?: StageBlow<Parameters<typeof Strike.spinningBackfist>[0]>;
  headbutt?: StageBlow<Parameters<typeof Strike.headbutt>[0]>;
  sideKick?: StageBlow<Parameters<typeof Strike.sideKick>[0]>;
  backKick?: StageBlow<Parameters<typeof Strike.backKick>[0]>;
  hookKick?: StageBlow<Parameters<typeof Strike.hookKick>[0]>;
  crescentKick?: StageBlow<Parameters<typeof Strike.crescentKick>[0]>;
  meiaLuaDeFrente?: StageBlow<Parameters<typeof Strike.meiaLuaDeFrente>[0]>;
  armada?: StageBlow<Parameters<typeof Strike.armada>[0]>;
  axeKick?: StageBlow<Parameters<typeof Strike.axeKick>[0]>;
  stomp?: StageBlow<Parameters<typeof Strike.stomp>[0]>;
  legSweep?: StageBlow<Parameters<typeof Strike.legSweep>[0]>;
  spinningHookKick?: StageBlow<Parameters<typeof Strike.spinningHookKick>[0]>;
  jumpingSideKick?: StageBlow<Parameters<typeof Strike.jumpingSideKick>[0]>;
  footStrike?: Blow;
  roundKick?: StageBlow<Parameters<typeof Strike.roundKick>[0]>;
  switchKick?: StageBlow<Parameters<typeof Strike.switchKick>[0]>;
  kick?: Blow;
  pushKick?: StageBlow<Parameters<typeof Strike.pushKick>[0]>;
  teep?: StageBlow<Parameters<typeof Strike.teep>[0]>;
  leadKnee?: StageBlow<Parameters<typeof Strike.leadKnee>[0]>;
  rearKnee?: StageBlow<Parameters<typeof Strike.rearKnee>[0]>;
  knee?: Blow;
  closeStrike?: Blow;
}

/**
 * A bare-handed strike launches, lands its fist on the region it was aimed at
 * and returns to the guard; a person beyond the arm and the step of the stance
 * is refused with the axis that names the elbow.
 */
export function strikeFeatures(stage: IStrikeStage = {}): readonly IMotionFeatureCase[] {
  return [
    {
      name: "strike-punch-straight",
      location: { file: "packages/motions/src/executable/cases/feature/strikeFeatures.ts", line: 84, column: 7 },
      performers: [
        { subject: "a", body: "m-average" },
        { subject: "b", body: "m-average", at: { x: 0, y: 0, z: 0.9 }, yaw: 180 },
      ],
      get composition() {
        const stance: Guard = stage.opening ?? DEFAULT_OPENING;
        const punch: NonNullable<IStrikeStage["straight"]> = stage.straight ?? DEFAULT_STRAIGHT;
        const lead: AutoMovieHumanSide = punch.hand === "lead" ? "left" : "right";
        return [
          guarded("a", { ...stance, lead }).play({
            id: "punch",
            location: { file: "packages/motions/src/executable/cases/feature/strikeFeatures.ts", line: 96, column: 13 },
            ...Strike.punch({
              ...punch, lead, technique: "straight",
              target: { type: "site", entity: "b", site: "sternum" },
              outcome: { type: "land" },
            }),
          }),
          receive("punch"),
        ];
      },
      promises: [
        {
          type: "order",
          instants: [
            { type: "event", subject: "a", event: "launch", action: "punch" },
            { type: "event", subject: "a", event: "impact", action: "punch" },
            { type: "event", subject: "a", event: "recovered", action: "punch" },
          ],
        },
        {
          type: "meet",
          a: { type: "socket", subject: "a", socket: "fistLeft" },
          b: { type: "region", subject: "b", region: "sternum" },
          during: {
            type: "at",
            instants: [{ type: "event", subject: "a", event: "impact", action: "punch" }],
          },
        },
      ],
    },
    {
      name: "strike-punch-beyond-reach",
      location: { file: "packages/motions/src/executable/cases/feature/strikeFeatures.ts", line: 128, column: 7 },
      performers: [
        { subject: "a", body: "m-average" },
        { subject: "b", body: "m-average", at: { x: 5, y: 0, z: 0 }, yaw: 270 },
      ],
      get composition() {
        const stance: Guard = stage.opening ?? DEFAULT_OPENING;
        const punch: NonNullable<IStrikeStage["beyondReach"]> = stage.beyondReach ?? DEFAULT_STRAIGHT;
        const lead: AutoMovieHumanSide = stance.lead ?? "left";
        return [
          guarded("a", { ...stance, lead }).play({
            id: "punch",
            location: { file: "packages/motions/src/executable/cases/feature/strikeFeatures.ts", line: 140, column: 13 },
            ...Strike.punch({
              ...punch, lead, technique: "straight",
              target: { type: "site", entity: "b", site: "sternum" },
              outcome: { type: "land" },
            }),
          }),
          AutoMovieMotionHumanChain.subject("b"),
        ];
      },
      promises: [{ type: "refuse", axis: "elbow" }],
    },
    // The punches land the knuckles, and the straight, the hook, the uppercut
    // and the hammerfist each land the elbow at its own bend (IBA coaching
    // manual pp. 42 to 45, as `IAutoMovieMotionHumanPunch` records).
    row({
      name: "jab", opening: stage.opening, lead: "left",
      play: (aim) => Strike.jab({ ...(stage.jab ?? DEFAULT_LEAD_STRAIGHT), ...aim }),
      region: "chin", distance: PUNCH, surface: socket("fistLeft"), elbow: ["leftLowerArm", 5, 25],
    }),
    row({
      name: "cross", opening: stage.opening, lead: "left",
      play: (aim) => Strike.cross({ ...(stage.cross ?? DEFAULT_REAR_STRAIGHT), ...aim }),
      region: "chin", distance: PUNCH, surface: socket("fistRight"), elbow: ["rightLowerArm", 5, 25],
    }),
    row({
      name: "leadHook", opening: stage.opening, lead: "left",
      play: (aim) => Strike.leadHook({ ...(stage.leadHook ?? DEFAULT_LEAD_HOOK), ...aim }),
      region: "chin", distance: PUNCH, surface: socket("fistLeft"), elbow: ["leftLowerArm", 70, 100],
    }),
    row({
      name: "rearHook", opening: stage.opening, lead: "left",
      play: (aim) => Strike.rearHook({ ...(stage.rearHook ?? DEFAULT_REAR_HOOK), ...aim }),
      region: "chin", distance: PUNCH, surface: socket("fistRight"), elbow: ["rightLowerArm", 70, 100],
    }),
    row({
      name: "leadUppercut", opening: stage.opening, lead: "left",
      play: (aim) => Strike.leadUppercut({ ...(stage.leadUppercut ?? DEFAULT_LEAD_UPPERCUT), ...aim }),
      region: "chin", distance: PUNCH, surface: socket("fistLeft"), elbow: ["leftLowerArm", 60, 100],
    }),
    row({
      name: "rearUppercut", opening: stage.opening, lead: "left",
      play: (aim) => Strike.rearUppercut({ ...(stage.rearUppercut ?? DEFAULT_REAR_UPPERCUT), ...aim }),
      region: "chin", distance: PUNCH, surface: socket("fistRight"), elbow: ["rightLowerArm", 60, 100],
    }),
    row({
      name: "chainPunch", opening: stage.opening, lead: "left",
      play: (aim) => Strike.chainPunch({ ...(stage.chainPunch ?? DEFAULT_LEAD_STRAIGHT), ...aim }),
      region: "sternum", distance: PUNCH, surface: socket("fistLeft"),
    }),
    row({
      name: "rearChainPunch", opening: stage.opening, lead: "left",
      play: (aim) => Strike.rearChainPunch({ ...(stage.rearChainPunch ?? DEFAULT_REAR_STRAIGHT), ...aim }),
      region: "sternum", distance: PUNCH, surface: socket("fistRight"),
    }),
    row({
      name: "backfist", opening: stage.opening, lead: "left",
      play: (aim) => Strike.backfist({ ...(stage.backfist ?? DEFAULT_BACKFIST), ...aim }),
      region: "chin", distance: PUNCH, surface: skin("handBackLeft"),
    }),
    row({
      name: "hammerfist", opening: stage.opening, lead: "left",
      play: (aim) => Strike.hammerfist({ ...(stage.hammerfist ?? DEFAULT_HAMMERFIST), ...aim }),
      region: "sternum", distance: PUNCH, surface: socket("fistRight"), elbow: ["rightLowerArm", 30, 90], falls: socket("fistRight"),
    }),
    row({
      name: "palmHeel", opening: stage.opening, lead: "left",
      play: (aim) => Strike.palmHeel({ ...(stage.palmHeel ?? DEFAULT_PALM), ...aim }),
      region: "chin", distance: PUNCH, surface: socket("palmRight"), elbow: ["rightLowerArm", 5, 25],
    }),
    // An elbow lands its point with the arm folded past 120 degrees.
    row({
      name: "horizontalElbow", opening: stage.opening, lead: "left",
      play: (aim) => Strike.horizontalElbow({ ...(stage.horizontalElbow ?? DEFAULT_CLOSE_BLOW), ...aim }),
      region: "chin", distance: CLOSE, surface: skin("elbowRight"), elbow: ["rightLowerArm", 120],
    }),
    row({
      name: "risingElbow", opening: stage.opening, lead: "left",
      play: (aim) => Strike.risingElbow({ ...(stage.risingElbow ?? DEFAULT_CLOSE_BLOW), ...aim }),
      region: "chin", distance: CLOSE, surface: skin("elbowRight"), elbow: ["rightLowerArm", 120],
    }),
    row({
      name: "descendingElbow", opening: stage.opening, lead: "left",
      play: (aim) => Strike.descendingElbow({ ...(stage.descendingElbow ?? DEFAULT_DESCENDING_ELBOW), ...aim }),
      region: "chin", distance: CLOSE, surface: skin("elbowRight"), elbow: ["rightLowerArm", 120], falls: skin("elbowRight"),
    }),
    row({
      name: "spinningElbow", opening: stage.opening, lead: "left",
      play: (aim) => Strike.spinningElbow({ ...(stage.spinningElbow ?? DEFAULT_SPIN_CLOSE), ...aim }),
      region: "chin", distance: CLOSE, surface: skin("elbowRight"), elbow: ["rightLowerArm", 120],
    }),
    row({
      name: "spinningBackfist", opening: stage.opening, lead: "left",
      play: (aim) => Strike.spinningBackfist({ ...(stage.spinningBackfist ?? DEFAULT_SPIN_HAND), ...aim }),
      region: "chin", distance: PUNCH, surface: skin("handBackRight"),
    }),
    row({
      name: "headbutt", opening: stage.opening,
      play: (aim) => Strike.headbutt({ ...(stage.headbutt ?? DEFAULT_HEADBUTT), ...aim }),
      region: "noseBridge", distance: CLOSE, surface: skin("forehead"),
    }),
    // The foot strikes land the heel, or the sole for the crescent, the stomp
    // and the sweep, and lift the striking foot off the floor.
    row({
      name: "sideKick", opening: stage.opening, lead: "left",
      play: (aim) => Strike.sideKick({ ...(stage.sideKick ?? DEFAULT_LEAD_KICK), ...aim }),
      region: "abdomen", distance: KICK, surface: socket("heelLeft"), lifts: "leftFoot",
    }),
    row({
      name: "backKick", opening: stage.opening, lead: "left",
      play: (aim) => Strike.backKick({ ...(stage.backKick ?? DEFAULT_REAR_KICK), ...aim }),
      region: "abdomen", distance: KICK, surface: socket("heelRight"), lifts: "rightFoot",
    }),
    row({
      name: "hookKick", opening: stage.opening, lead: "left",
      play: (aim) => Strike.hookKick({ ...(stage.hookKick ?? DEFAULT_LEAD_KICK), ...aim }),
      region: "abdomen", distance: KICK, surface: socket("heelLeft"), lifts: "leftFoot",
    }),
    row({
      name: "crescentKick", opening: stage.opening, lead: "left",
      play: (aim) => Strike.crescentKick({ ...(stage.crescentKick ?? DEFAULT_REAR_KICK), ...aim }),
      region: "abdomen", distance: KICK, surface: socket("soleRight"), lifts: "rightFoot",
    }),
    row({
      name: "meiaLuaDeFrente", opening: stage.opening, lead: "left",
      play: (aim) => Strike.meiaLuaDeFrente({ ...(stage.meiaLuaDeFrente ?? DEFAULT_REAR_KICK), ...aim }),
      region: "abdomen", distance: KICK, surface: socket("soleRight"), lifts: "rightFoot",
    }),
    row({
      name: "armada", opening: stage.opening, lead: "left",
      play: (aim) => Strike.armada({ ...(stage.armada ?? DEFAULT_SPIN_KICK), ...aim }),
      region: "abdomen", distance: KICK, surface: socket("heelRight"), lifts: "rightFoot",
    }),
    row({
      name: "axeKick", opening: stage.opening, lead: "left",
      play: (aim) => Strike.axeKick({ ...(stage.axeKick ?? DEFAULT_AXE_KICK), ...aim }),
      region: "sternum", distance: KICK, surface: socket("heelRight"), lifts: "rightFoot", falls: socket("heelRight"),
    }),
    row({
      name: "stomp", opening: stage.opening, lead: "left",
      play: (aim) => Strike.stomp({ ...(stage.stomp ?? DEFAULT_STOMP), ...aim }),
      region: "footTopLeft", distance: CLOSE, surface: socket("soleRight"), falls: socket("soleRight"),
    }),
    row({
      name: "legSweep", opening: stage.opening, lead: "left",
      play: (aim) => Strike.legSweep({ ...(stage.legSweep ?? DEFAULT_LEG_SWEEP), ...aim }),
      region: "heelRight", distance: CLOSE, surface: socket("soleLeft"),
    }),
    row({
      name: "spinningHookKick", opening: stage.opening, lead: "left",
      play: (aim) => Strike.spinningHookKick({ ...(stage.spinningHookKick ?? DEFAULT_SPIN_KICK), ...aim }),
      region: "abdomen", distance: KICK, surface: socket("heelRight"), lifts: "rightFoot",
    }),
    row({
      name: "jumpingSideKick", opening: stage.opening, lead: "left",
      play: (aim) => Strike.jumpingSideKick({ ...(stage.jumpingSideKick ?? DEFAULT_JUMPING_SIDE_KICK), ...aim }),
      region: "abdomen", distance: KICK, surface: socket("heelLeft"), lifts: "rightFoot",
    }),
    row({
      name: "footStrike", opening: stage.opening, lead: "left",
      play: (aim) => Strike.footStrike({ ...(stage.footStrike ?? DEFAULT_LEAD_KICK), technique: "side", leg: "lead", ...aim }),
      region: "abdomen", distance: KICK, surface: socket("heelLeft"), lifts: "leftFoot",
    }),
    // The round kick drives the shin and the push kick the ball of the foot.
    row({
      name: "roundKick", opening: stage.opening, lead: "left",
      play: (aim) => Strike.roundKick({ ...(stage.roundKick ?? DEFAULT_REAR_KICK), ...aim }),
      region: "abdomen", distance: KICK, lifts: "rightFoot",
    }),
    row({
      name: "switchKick", opening: stage.opening, lead: "left",
      play: (aim) => Strike.switchKick({ ...(stage.switchKick ?? DEFAULT_LEAD_KICK), ...aim }),
      region: "abdomen", distance: KICK, lifts: "leftFoot",
    }),
    row({
      name: "kick", opening: stage.opening, lead: "left",
      play: (aim) => Strike.kick({ ...(stage.kick ?? DEFAULT_REAR_KICK), technique: "round", leg: "rear", ...aim }),
      region: "abdomen", distance: KICK, lifts: "rightFoot",
    }),
    row({
      name: "pushKick", opening: stage.opening, lead: "left",
      play: (aim) => Strike.pushKick({ ...(stage.pushKick ?? DEFAULT_LEAD_KICK), ...aim }),
      region: "abdomen", distance: KICK, surface: socket("ballLeft"), lifts: "leftFoot",
    }),
    row({
      name: "teep", opening: stage.opening, lead: "left",
      play: (aim) => Strike.teep({ ...(stage.teep ?? DEFAULT_REAR_KICK), ...aim }),
      region: "abdomen", distance: KICK, surface: socket("ballRight"), lifts: "rightFoot",
    }),
    // A knee drives the knee into the target.
    row({
      name: "leadKnee", opening: stage.opening, lead: "left",
      play: (aim) => Strike.leadKnee({ ...(stage.leadKnee ?? DEFAULT_LEAD_KNEE), ...aim }),
      region: "abdomen", distance: CLOSE, surface: skin("kneeLeft"), lifts: "leftFoot",
    }),
    row({
      name: "rearKnee", opening: stage.opening, lead: "left",
      play: (aim) => Strike.rearKnee({ ...(stage.rearKnee ?? DEFAULT_REAR_KNEE), ...aim }),
      region: "abdomen", distance: CLOSE, surface: skin("kneeRight"), lifts: "rightFoot",
    }),
    row({
      name: "knee", opening: stage.opening, lead: "left",
      play: (aim) => Strike.knee({ ...(stage.knee ?? DEFAULT_REAR_KNEE), leg: "rear", ...aim }),
      region: "abdomen", distance: CLOSE, surface: skin("kneeRight"), lifts: "rightFoot",
    }),
    // The close strike itself, with the lead arm instead of the rows' rear.
    row({
      name: "closeStrike", opening: stage.opening, lead: "left",
      play: (aim) => Strike.closeStrike({ ...(stage.closeStrike ?? DEFAULT_CLOSE_BLOW), technique: "risingElbow", arm: "lead", ...aim }),
      region: "chin", distance: CLOSE, surface: skin("elbowLeft"), elbow: ["leftLowerArm", 120],
    }),
    // The guard is taken at `set` and held on planted feet.
    {
      name: "strike-guard",
      location: { file: "packages/motions/src/executable/cases/feature/strikeFeatures.ts", line: 354, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      get composition() {
        return AutoMovieMotionHumanChain.subject("a").play({
          id: "guard",
          location: { file: "packages/motions/src/executable/cases/feature/strikeFeatures.ts", line: 359, column: 11 },
          ...guard({ ...(stage.standalone ?? DEFAULT_STANDALONE), lead: "left" }, 1.2),
        });
      },
      promises: [
        { type: "order", instants: [own("guard", "set"), { type: "film", bound: "end" }] },
        ...stays(own("guard", "set"), { type: "film", bound: "end" }),
        { type: "end", base: "standing" },
      ],
    },
    // Each step moves both feet by its length, so two steps go twice as far.
    stepping("strike-step-one", 1, stage.opening, stage.oneStep ?? DEFAULT_ONE_STEP),
    stepping("strike-step-two", 2, stage.opening, stage.twoSteps ?? DEFAULT_TWO_STEPS),
    {
      name: "strike-stage-blade-footwork",
      location: { file: "packages/motions/src/executable/cases/feature/strikeFeatures.ts", line: 374, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      get composition() {
        return AutoMovieMotionHumanChain.subject("a").play({
          id: "footwork",
          location: { file: "packages/motions/src/executable/cases/feature/strikeFeatures.ts", line: 379, column: 11 },
          ...Strike.stageBladeFootwork(stage.blade ?? DEFAULT_BLADE),
        });
      },
      promises: [
        {
          type: "order",
          instants: [
            own("footwork", "firstLift"),
            own("footwork", "firstSettle"),
            own("footwork", "followLift"),
            own("footwork", "followSettle"),
          ],
        },
        ...moves(STEP),
      ],
    },
    // A cover answers the jab placed at the defender, on the defender's clock.
    {
      name: "strike-defend-cover",
      location: { file: "packages/motions/src/executable/cases/feature/strikeFeatures.ts", line: 399, column: 7 },
      performers: [
        { subject: "a", body: "m-average" },
        { subject: "b", body: "m-average", at: { x: 0, y: 0, z: PUNCH }, yaw: 180 },
      ],
      get composition() {
        const cover: NonNullable<IStrikeStage["cover"]> = stage.cover ?? DEFAULT_COVER;
        return AutoMovieMotionHumanChain.together([
          {
            chain: guarded("a", cover.attacker),
            playing: {
              id: "jab",
              location: { file: "packages/motions/src/executable/cases/feature/strikeFeatures.ts", line: 411, column: 15 },
              ...Strike.jab({ ...cover.jab, target: { type: "site", entity: "b", site: "chin" }, outcome: { type: "land" }, ...(cover.attacker.lead === undefined ? {} : { lead: cover.attacker.lead }) }),
            },
          },
          {
            chain: guarded("b", cover.defender),
            playing: {
              id: "defend",
              location: { file: "packages/motions/src/executable/cases/feature/strikeFeatures.ts", line: 419, column: 15 },
              ...Strike.defend({ ...cover.response, kind: "cover", against: { performer: "a", action: "jab" } }),
            },
          },
        ]);
      },
      promises: [
        {
          type: "order",
          instants: [
            { type: "event", subject: "b", event: "read", action: "defend" },
            { type: "event", subject: "b", event: "set", action: "defend" },
            { type: "event", subject: "b", event: "recovered", action: "defend" },
          ],
        },
      ],
    },
    // A defence against no placed strike is refused on `against`.
    {
      name: "strike-defend-unplaced",
      location: { file: "packages/motions/src/executable/cases/feature/strikeFeatures.ts", line: 439, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      get composition() {
        return guarded("a", stage.opening ?? DEFAULT_OPENING).play({
          id: "defend",
          location: { file: "packages/motions/src/executable/cases/feature/strikeFeatures.ts", line: 444, column: 11 },
          ...Strike.defend({ ...(stage.unplaced ?? DEFAULT_UNPLACED), kind: "cover", against: { performer: "b", action: "jab" } }),
        });
      },
      promises: [{ type: "refuse", axis: "against", value: "jab" }],
    },
    // A knee needs something to drive into: shadow work refuses on `at`.
    {
      name: "strike-knee-shadow",
      location: { file: "packages/motions/src/executable/cases/feature/strikeFeatures.ts", line: 453, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      get composition(): IMotionFeatureCase["composition"] {
        const opening: Guard = stage.opening ?? DEFAULT_OPENING;
        const lead: AutoMovieHumanSide = opening.lead ?? "left";
        return guarded("a", { ...opening, lead }).play({
          id: "knee",
          location: { file: "packages/motions/src/executable/cases/feature/strikeFeatures.ts", line: 460, column: 11 },
          ...Strike.knee({
            ...(stage.knee ?? DEFAULT_REAR_KNEE),
            leg: "rear",
            lead,
            target: AutoMovieMotionHumanGuard.opponent(),
            outcome: { type: "extend" },
          }),
        });
      },
      promises: [{ type: "refuse", axis: "at" }],
    },
  ];
}

/**
 * One named strike thrown at the region of a partner who stands `distance`
 * metres ahead, facing back: it launches, lands and recovers in that order,
 * its striking surface meets the region at `impact`, the striking elbow there
 * lies in its technique's band, the striking foot is off the floor and a
 * striking point that comes down onto the target is lower than at the launch.
 */
function row(props: {
  name: string;
  opening: Guard | undefined;
  lead?: "left" | "right";
  play: (aim: { target: IAutoMovieMotionFrameTargetSite; lead: "left" | "right"; outcome: { type: "land" } }) => Pick<AutoMovieMotionHumanChainCore.IProps, "name" | "law" | "binding">;
  region: AutoMovieHumanoidRegion;
  distance: number;
  surface?: IMotionFeaturePoint;
  elbow?: readonly [bone: AutoMovieHumanoidBone, minimum: number, maximum?: number];
  lifts?: AutoMovieHumanoidBone;
  falls?: IMotionFeaturePoint;
}): IMotionFeatureCase {
  const at = (event: string): IMotionFeatureCase.IEvent => ({
    type: "event",
    subject: "a",
    event,
    action: props.name,
  });
  const impact: IMotionFeatureCase.Span = { type: "at", instants: [at("impact")] };
  const target: IAutoMovieMotionFrameTargetSite = { type: "site", entity: "b", site: props.region };
  return {
    name: `strike-row-${props.name}`,
    location: { file: "packages/motions/src/executable/cases/feature/strikeFeatures.ts", line: 492, column: 5 },
    performers: [
      { subject: "a", body: "m-average" },
      { subject: "b", body: "m-average", at: { x: 0, y: 0, z: props.distance }, yaw: 180 },
    ],
    get composition() {
      const opening: Guard = props.opening ?? DEFAULT_OPENING;
      // The named lead and rear surfaces fix the stance except for a head strike.
      const lead: AutoMovieHumanSide = props.lead ?? opening.lead ?? "left";
      return [
        guarded("a", { ...opening, lead }).play({
          id: props.name,
          location: { file: "packages/motions/src/executable/cases/feature/strikeFeatures.ts", line: 504, column: 11 },
          ...props.play({ target, lead, outcome: { type: "land" } }),
        }),
        receive(props.name),
      ];
    },
    promises: [
      { type: "order", instants: [at("launch"), at("impact"), at("recovered")] },
      ...(props.surface === undefined
        ? []
        : [
            {
              type: "meet",
              a: props.surface,
              b: { type: "region", subject: "b", region: props.region },
              during: impact,
            } satisfies IMotionFeaturePromise,
          ]),
      ...(props.elbow === undefined
        ? []
        : [
            {
              type: "bend",
              subject: "a",
              bone: props.elbow[0],
              axis: "flexion",
              during: impact,
              minimum: props.elbow[1],
              ...(props.elbow[2] === undefined ? {} : { maximum: props.elbow[2] }),
            } satisfies IMotionFeaturePromise,
          ]),
      ...(props.lifts === undefined
        ? []
        : [
            {
              type: "height",
              subject: "a",
              bones: [props.lifts],
              during: impact,
              minimum: 0,
            } satisfies IMotionFeaturePromise,
          ]),
      ...(props.falls === undefined
        ? []
        : [
            {
              type: "travel",
              point: props.falls,
              from: at("launch"),
              to: at("impact"),
              measure: "height",
              maximum: -AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
            } satisfies IMotionFeaturePromise,
          ]),
    ],
  };
}

/** The partner remains on the independent target mark until the instant of impact. */
function receive(action: string): AutoMovieMotionHumanChainCore {
  return AutoMovieMotionHumanChain.subject("b").play({
    id: "receive",
    location: { file: "packages/motions/src/executable/cases/feature/strikeFeatures.ts", line: 585, column: 5 },
    ...Reaction.leanBack({
      lean: 7, shift: 0, rise: 0.12, hold: 0.08, recover: 0.12,
      recoil: { speed: 720, feet: { lift: 0.025, steps: [
        { side: "right", point: "sole", leave: "start", time: "end", target: soleForward("soleRight", -0.15) },
      ] } },
    }),
  }).sync({ type: "instant", performer: "a", anchor: action, calls: [], iterations: [], name: "impact" });
}

/** Foot and glove targets express the guard on the partner's line. */
function guarded(subject: string, stance: Guard): AutoMovieMotionHumanChainCore {
  return AutoMovieMotionHumanChain.subject(subject).play({
    id: "guard",
    location: { file: "packages/motions/src/executable/cases/feature/strikeFeatures.ts", line: 566, column: 5 },
    ...guard(stance, GUARD),
  });
}

function guard(stance: Guard, duration: number) {
  return Strike.guard({ ...stance, hold: duration - stance.rearSeconds - stance.leadSeconds });
}

/** Seconds the opening guard is held before the first strike or step. */
const GUARD: number = 0.8;

/** An event of one of the performer's actions. */
function own(action: string, event: string): IMotionFeatureCase.IEvent {
  return { type: "event", subject: "a", event, action };
}

/** Both soles stay where they stand between two instants. */
function stays(
  from: IMotionFeatureCase.Instant,
  to: IMotionFeatureCase.Instant,
): IMotionFeaturePromise[] {
  return (["soleLeft", "soleRight"] as const).map(
    (socket): IMotionFeaturePromise => ({
      type: "travel",
      point: { type: "socket", subject: "a", socket },
      from,
      to,
      measure: "floor",
      maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SLIP,
    }),
  );
}

/** Measure each sole from the entered stance, excluding any preceding guard setup. */
function moves(length: number, from: IMotionFeatureCase.Instant = { type: "film", bound: "start" }): IMotionFeaturePromise[] {
  return (["soleLeft", "soleRight"] as const).map(
    (socket): IMotionFeaturePromise => ({
      type: "travel",
      point: { type: "socket", subject: "a", socket },
      from,
      to: { type: "film", bound: "end" },
      measure: "floor",
      minimum: length - AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
      maximum: length + AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
    }),
  );
}

/** Steps forward `steps` times by the authored length, from the guard. */
function stepping(name: string, steps: number, opening: Guard | undefined, input: Strike.IStep): IMotionFeatureCase {
  return {
    name,
    location: { file: "packages/motions/src/executable/cases/feature/strikeFeatures.ts", line: 619, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    get composition() {
      return guarded("a", opening ?? DEFAULT_OPENING).play({
        id: "step",
        location: { file: "packages/motions/src/executable/cases/feature/strikeFeatures.ts", line: 624, column: 9 },
        ...Strike.step(input),
      });
    },
    promises: [
      ...stays(own("guard", "set"), own("step", input.timing.phases[0]!.name)),
      ...moves(STEP * steps, own("guard", "set")),
    ],
  };
}

/** A contact place of the striker. */
function socket(socket: AutoMovieHumanoidSocket): IMotionFeaturePoint {
  return { type: "socket", subject: "a", socket };
}

/** A place on the striker's skin. */
function skin(region: AutoMovieHumanoidRegion): IMotionFeaturePoint {
  return { type: "region", subject: "a", region };
}

/** Partner distances, root to root, metres: a punch's, inside it and a kick's. */
const PUNCH: number = 0.9;
const CLOSE: number = 0.55;
const KICK: number = 1;

/** A step's length, and a stage footwork's distance, metres. */
const STEP: number = 0.3;

const IDENTITY: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.identity();

/** A frame target offset from the performer's entered root. */
function rootMark(x: number, y: number, z: number): IAutoMovieMotionFrameTarget {
  return {
    type: "offset",
    of: { type: "root" },
    transform: { position: { x, y, z }, rotation: IDENTITY },
  };
}

/** A level floor target advancing one sole forward by `distance` metres in the root frame. */
function soleForward(site: "soleLeft" | "soleRight", distance: number): IAutoMovieMotionFrameTarget {
  return {
    type: "proportional",
    of: { type: "root" },
    axes: "of",
    x: { from: { type: "site", site } },
    y: { from: { type: "site", site } },
    z: { from: { type: "site", site }, metres: distance },
  };
}

/** Synthetic authored orthodox/southpaw guard foot marks and trunk yaw. */
const STANCE_TARGETS: AutoMovieMotionHumanGuard.ITake<string>["targets"] = {
  left: { lead: rootMark(0.14, 0, 0.22), rear: rootMark(-0.14, 0, -0.22), turn: -25 },
  right: { lead: rootMark(-0.14, 0, 0.22), rear: rootMark(0.14, 0, -0.22), turn: 25 },
};

/** Synthetic authored guard fist targets relative to the performer's root. */
const GLOVE_TARGETS: AutoMovieMotionHumanGuard.IHold<string>["targets"] = {
  left: {
    lead: { fist: rootMark(0.14, 1.42, 0.32) },
    rear: { fist: rootMark(-0.14, 1.46, 0.22) },
  },
  right: {
    lead: { fist: rootMark(-0.14, 1.42, 0.32) },
    rear: { fist: rootMark(0.14, 1.46, 0.22) },
  },
};

/** Synthetic authored standalone guard inputs without a fixed lead. */
const DEFAULT_STANDALONE: Omit<Guard, "lead"> = {
  targets: STANCE_TARGETS,
  gloves: GLOVE_TARGETS,
  depth: 0.04,
  tuck: 10,
  lift: 0.04,
  rearSeconds: 0.25,
  leadSeconds: 0.25,
};

/** Synthetic authored opening orthodox guard inputs. */
const DEFAULT_OPENING: Guard = { ...DEFAULT_STANDALONE, lead: "left" };

/** Synthetic authored single-foot support contact for kicking or spinning strikes. */
function standingSupport(side: AutoMovieHumanSide): readonly IAutoMovieMotionHumanBase.ISupportContact<string>[] {
  return [{ effector: { type: "foot", side, point: "sole" }, start: "start", end: "end" }];
}

/** Synthetic authored hand-blow defaults shared by straight and arcing punches. */
function handBlow(
  side: AutoMovieHumanSide,
  stride: number,
  windup: IAutoMovieMotionFrameTarget,
  pole: IAutoMovieMotionFrameTarget,
  flexion = 0,
  twist = -75,
): StageBlow<Strike.IHandBlow> {
  return {
    gloves: GLOVE_TARGETS,
    bend: { type: "pole", target: pole },
    speed: 6,
    through: { x: 0, y: -1, z: 0 },
    brace: { flexion, twist },
    windup: { target: windup },
    preparation: 0.15,
    delivery: 0.25,
    transfer: 0.025,
    followSeconds: 0.08,
    recovery: 0.25,
    follow: 0.04,
    // Move in during the chamber and delivery. A folded hook needs the
    // longer step, a straight only a short advance. The partner and
    // the independently marked contact stay at their original stations.
    body: AutoMovieMotionHumanBase.footwork({
      start: "start", end: "end", lift: 0.04,
      steps: [
        { side: "left", point: "sole", leave: "start", time: "chamber", target: soleForward("soleLeft", stride) },
        { side: "right", point: "sole", leave: "rearLift", time: "impact", forefoot: true,
          target: soleForward("soleRight", stride) },
      ],
    }),
    layers: [{ type: "trunkTurn", props: {
      start: "start", end: "end", rise: { start: "start", end: "impact" }, fall: { start: "through", end: "end" },
      by: { type: "yaw", from: "hips", degrees: side === "left" ? -35 : 35 }, righting: true,
    } }],
  };
}

const DEFAULT_LEAD_STRAIGHT: StageBlow<Strike.IHandBlow> = handBlow(
  "left", 0.13, rootMark(0.16, 1.42, 0.38),
  rootMark(0.24, 1.28, 0.2),
);

const DEFAULT_REAR_STRAIGHT: StageBlow<Strike.IHandBlow> = handBlow(
  "right", 0.13, rootMark(-0.16, 1.42, 0.38),
  rootMark(-0.24, 1.28, 0.15),
);

const DEFAULT_STRAIGHT: NonNullable<IStrikeStage["straight"]> = {
  ...DEFAULT_LEAD_STRAIGHT,
  hand: "lead",
};

const DEFAULT_BACKFIST = handBlow("left", 0.2, rootMark(0.16, 1.42, 0.38), rootMark(0.24, 1.28, 0.2), 40);
const PALM_BLOW = handBlow("right", 0.19, rootMark(-0.16, 1.42, 0.38), rootMark(-0.24, 1.28, 0.15), -70, 75);
const DEFAULT_PALM: StageBlow<Strike.IHandBlow> = {
  ...PALM_BLOW,
  layers: [...(PALM_BLOW.layers ?? []), { type: "handSequence", props: {
    side: "right", start: "start", back: "end",
    keys: [
      { time: "chamber", stop: true, digits: (["thumb", "index", "middle", "ring", "little"] as const)
        .map((digit) => ({ type: "pose", digit, flexion: [0, 0, 0] })) },
      { time: "through", stop: true, digits: [] },
    ],
  } }],
};

const DEFAULT_LEAD_HOOK: StageBlow<Strike.IHandBlow> = handBlow(
  "left", 0.27, rootMark(0.32, 1.42, 0.38),
  rootMark(0.42, 1.42, 0.35),
);

const DEFAULT_REAR_HOOK: StageBlow<Strike.IHandBlow> = handBlow(
  "right", 0.27, rootMark(-0.32, 1.42, 0.38),
  rootMark(-0.42, 1.42, 0.3),
);

const DEFAULT_LEAD_UPPERCUT: StageBlow<Strike.IHandBlow> = handBlow(
  "left", 0.27, rootMark(0.18, 1.12, 0.48),
  rootMark(0.22, 1.02, 0.22),
);

const DEFAULT_REAR_UPPERCUT: StageBlow<Strike.IHandBlow> = handBlow(
  "right", 0.27, rootMark(-0.18, 1.08, 0.5),
  rootMark(-0.22, 1.02, 0.16),
);

const DEFAULT_HAMMERFIST: StageBlow<Strike.IHandBlow> = handBlow(
  "right", 0.13, rootMark(-0.18, 1.68, 0.38),
  rootMark(-0.32, 1.38, 0.22),
);

const DEFAULT_CLOSE_BLOW: Blow = {
  speed: 5,
  through: { x: 0, y: -1, z: 0 },
  windup: { target: rootMark(-0.22, 1.42, 0.16) },
  preparation: 0.15,
  delivery: 0.25,
  followSeconds: 0.08,
  recovery: 0.25,
  follow: 0.04,
  body: AutoMovieMotionHumanBase.entered(),
};

const DEFAULT_DESCENDING_ELBOW: Blow = {
  ...DEFAULT_CLOSE_BLOW,
  windup: { target: rootMark(-0.18, 1.72, 0.2) },
};

const DEFAULT_HEADBUTT: Blow = {
  ...DEFAULT_CLOSE_BLOW,
  speed: 4,
  windup: { target: rootMark(0, 1.58, 0.06) },
};

const DEFAULT_SPIN_CLOSE: StageBlow<Parameters<typeof Strike.spinningElbow>[0]> = {
  contacts: standingSupport("left"),
  turn: "right",
  speed: 5,
  through: { x: 0, y: -1, z: 0 },
  windup: { target: rootMark(-0.2, 1.42, 0.12) },
  preparation: 0.2,
  delivery: 0.28,
  followSeconds: 0.08,
  recovery: 0.25,
  follow: 0.04,
};

const DEFAULT_SPIN_HAND: StageBlow<Parameters<typeof Strike.spinningBackfist>[0]> = {
  ...DEFAULT_SPIN_CLOSE,
  speed: 6,
};

function legBlow(
  support: AutoMovieHumanSide,
  windup: IAutoMovieMotionFrameTarget,
  speed: number = 7,
): Blow {
  return {
    speed,
    through: { x: 0, y: -1, z: 0 },
    windup: { target: windup },
    preparation: 0.15,
    delivery: 0.28,
    followSeconds: 0.08,
    recovery: 0.25,
    follow: 0.04,
    body: AutoMovieMotionHumanBase.support({
      contacts: standingSupport(support),
      balance: "free",
      ends: "standing",
    }),
  };
}

const DEFAULT_LEAD_KICK: Blow = legBlow("right", rootMark(0.18, 0.55, 0.2));
const DEFAULT_REAR_KICK: Blow = legBlow("left", rootMark(-0.18, 0.55, 0.15));
const DEFAULT_AXE_KICK: Blow = legBlow("left", rootMark(-0.12, 1.55, 0.25));
const DEFAULT_STOMP: Blow = legBlow("left", rootMark(-0.1, 0.45, 0.25), 5);
const DEFAULT_LEG_SWEEP: Blow = legBlow("right", rootMark(0.24, 0.12, 0.2), 5);
const DEFAULT_LEAD_KNEE: Blow = legBlow("right", rootMark(0.16, 0.52, 0.18), 5);
const DEFAULT_REAR_KNEE: Blow = legBlow("left", rootMark(-0.16, 0.52, 0.12), 5);

const DEFAULT_SPIN_KICK: StageBlow<Parameters<typeof Strike.spinningHookKick>[0]> = {
  contacts: standingSupport("left"),
  turn: "right",
  speed: 7,
  through: { x: 0, y: -1, z: 0 },
  windup: { target: rootMark(-0.2, 0.55, 0.1) },
  preparation: 0.2,
  delivery: 0.3,
  followSeconds: 0.08,
  recovery: 0.25,
  follow: 0.04,
};

const DEFAULT_JUMPING_SIDE_KICK: StageBlow<Parameters<typeof Strike.jumpingSideKick>[0]> = {
  contacts: standingSupport("right"),
  speed: 7,
  through: { x: 0, y: -1, z: 0 },
  windup: { target: rootMark(0.18, 0.55, 0.18) },
  preparation: 0.15,
  delivery: 0.3,
  followSeconds: 0.08,
  follow: 0.04,
};

/** Build a synthetic authored forward guard-step plan of `steps` cycles. */
function guardSteps(steps: 1 | 2): Strike.IStep {
  if (steps === 1) {
    return {
      timing: {
        phases: [
          { name: "leadLift", length: 0.45, fixed: true },
          { name: "leadSet", length: 0.15, fixed: true },
          { name: "rearLift", length: 0.45, fixed: true },
          { name: "set", length: 0.25, fixed: true },
        ],
      },
      feet: {
        lift: 0.04,
        steps: [
          { side: "left", point: "sole", leave: "leadLift", time: "leadSet", target: soleForward("soleLeft", STEP) },
          { side: "right", point: "sole", forefoot: true, leave: "rearLift", time: "set", target: soleForward("soleRight", STEP) },
        ],
      },
      gloves: GLOVE_TARGETS,
      lead: "left",
    };
  }
  return {
    timing: {
      phases: [
        { name: "lead1Lift", length: 0.45, fixed: true },
        { name: "lead1Set", length: 0.15, fixed: true },
        { name: "rear1Lift", length: 0.45, fixed: true },
        { name: "rear1Set", length: 0.15, fixed: true },
        { name: "lead2Lift", length: 0.45, fixed: true },
        { name: "lead2Set", length: 0.15, fixed: true },
        { name: "rear2Lift", length: 0.45, fixed: true },
        { name: "set", length: 0.25, fixed: true },
      ],
    },
    feet: {
      lift: 0.04,
      steps: [
        { side: "left", point: "sole", leave: "lead1Lift", time: "lead1Set", target: soleForward("soleLeft", STEP) },
        { side: "right", point: "sole", forefoot: true, leave: "rear1Lift", time: "rear1Set", target: soleForward("soleRight", STEP) },
        { side: "left", point: "sole", leave: "lead2Lift", time: "lead2Set", target: soleForward("soleLeft", STEP * 2) },
        { side: "right", point: "sole", forefoot: true, leave: "rear2Lift", time: "set", target: soleForward("soleRight", STEP * 2) },
      ],
    },
    gloves: GLOVE_TARGETS,
    lead: "left",
  };
}

const DEFAULT_ONE_STEP: Strike.IStep = guardSteps(1);
const DEFAULT_TWO_STEPS: Strike.IStep = guardSteps(2);

/** Synthetic authored forward fencing blade footwork matching STEP. */
const DEFAULT_BLADE: Strike.IBladeFootwork = {
  first: "left",
  firstGoal: soleForward("soleLeft", STEP),
  followGoal: soleForward("soleRight", STEP),
  lift: 0.04,
  firstSeconds: 0.6,
  between: 0.2,
  followSeconds: 0.6,
  hold: 0.4,
  propCue: "firstSettle",
  trunk: {
    type: "trunkLean",
    props: {
      start: "firstLift",
      end: "followSettle",
      rise: { start: "firstLift", end: "firstSettle" },
      fall: { start: "followLift", end: "followSettle" },
      toward: { type: "heading", azimuth: 0 },
      angle: 4,
      share: "spine",
    },
  },
};

const DEFAULT_UNPLACED: NonNullable<IStrikeStage["unplaced"]> = {
  movement: 0.15,
  hold: 0.25,
  recovery: 0.3,
  response: [AutoMovieMotionHumanWeapon.offer({ limb: "leftArm", start: "set", end: "release" })],
};

const DEFAULT_COVER: NonNullable<IStrikeStage["cover"]> = {
  attacker: DEFAULT_OPENING,
  defender: DEFAULT_OPENING,
  jab: DEFAULT_LEAD_STRAIGHT,
  response: DEFAULT_UNPLACED,
};
