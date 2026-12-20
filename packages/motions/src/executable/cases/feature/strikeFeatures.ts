import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  AutoMovieHumanoidSocket,
  IAutoMovieMotionFrameTargetSite,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanStrike as Strike } from "../../../templates/activity/striking/AutoMovieMotionHumanStrike";
import { MissingMotionFeatureInput } from "./MissingMotionFeatureInput";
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

function need<T>(value: T | undefined, description: string): T {
  if (value === undefined) throw new MissingMotionFeatureInput(description);
  return value;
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
      location: { file: "packages/motions/src/executable/cases/feature/strikeFeatures.ts", line: 89, column: 7 },
      performers: [
        { subject: "a", body: "m-average" },
        { subject: "b", body: "m-average", at: { x: 0, y: 0, z: 0.9 }, yaw: 180 },
      ],
      get composition() {
        const stance = need(stage.opening, "Punch needs guard targets and timing.");
        const punch = need(stage.straight, "Punch straight needs hand, motion and timing.");
        const lead = punch.hand === "lead" ? "left" : "right";
        return [
          guarded("a", { ...stance, lead }).play({
            id: "punch",
            location: { file: "packages/motions/src/executable/cases/feature/strikeFeatures.ts", line: 101, column: 13 },
            ...Strike.punch({
              ...punch, lead, technique: "straight",
              target: { type: "site", entity: "b", site: "sternum" },
              outcome: { type: "land" },
            }),
          }),
          AutoMovieMotionHumanChain.subject("b"),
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
      location: { file: "packages/motions/src/executable/cases/feature/strikeFeatures.ts", line: 133, column: 7 },
      performers: [
        { subject: "a", body: "m-average" },
        { subject: "b", body: "m-average", at: { x: 5, y: 0, z: 0 }, yaw: 270 },
      ],
      get composition() {
        const stance = need(stage.opening, "Punch needs guard targets and timing.");
        const punch = need(stage.beyondReach, "Punch beyond reach needs hand, motion and timing.");
        const lead = need(stance.lead, "Beyond-reach punch needs the opening lead.");
        return [
          guarded("a", { ...stance, lead }).play({
            id: "punch",
            location: { file: "packages/motions/src/executable/cases/feature/strikeFeatures.ts", line: 145, column: 13 },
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
      play: (aim) => Strike.jab({ ...need(stage.jab, "jab requires motion and timing."), ...aim }),
      region: "chin", distance: PUNCH, surface: socket("fistLeft"), elbow: ["leftLowerArm", 5, 25],
    }),
    row({
      name: "cross", opening: stage.opening, lead: "left",
      play: (aim) => Strike.cross({ ...need(stage.cross, "cross requires motion and timing."), ...aim }),
      region: "chin", distance: PUNCH, surface: socket("fistRight"), elbow: ["rightLowerArm", 5, 25],
    }),
    row({
      name: "leadHook", opening: stage.opening, lead: "left",
      play: (aim) => Strike.leadHook({ ...need(stage.leadHook, "leadHook requires motion and timing."), ...aim }),
      region: "chin", distance: PUNCH, surface: socket("fistLeft"), elbow: ["leftLowerArm", 70, 100],
    }),
    row({
      name: "rearHook", opening: stage.opening, lead: "left",
      play: (aim) => Strike.rearHook({ ...need(stage.rearHook, "rearHook requires motion and timing."), ...aim }),
      region: "chin", distance: PUNCH, surface: socket("fistRight"), elbow: ["rightLowerArm", 70, 100],
    }),
    row({
      name: "leadUppercut", opening: stage.opening, lead: "left",
      play: (aim) => Strike.leadUppercut({ ...need(stage.leadUppercut, "leadUppercut requires motion and timing."), ...aim }),
      region: "chin", distance: PUNCH, surface: socket("fistLeft"), elbow: ["leftLowerArm", 60, 100],
    }),
    row({
      name: "rearUppercut", opening: stage.opening, lead: "left",
      play: (aim) => Strike.rearUppercut({ ...need(stage.rearUppercut, "rearUppercut requires motion and timing."), ...aim }),
      region: "chin", distance: PUNCH, surface: socket("fistRight"), elbow: ["rightLowerArm", 60, 100],
    }),
    row({
      name: "chainPunch", opening: stage.opening, lead: "left",
      play: (aim) => Strike.chainPunch({ ...need(stage.chainPunch, "chainPunch requires motion and timing."), ...aim }),
      region: "sternum", distance: PUNCH, surface: socket("fistLeft"),
    }),
    row({
      name: "rearChainPunch", opening: stage.opening, lead: "left",
      play: (aim) => Strike.rearChainPunch({ ...need(stage.rearChainPunch, "rearChainPunch requires motion and timing."), ...aim }),
      region: "sternum", distance: PUNCH, surface: socket("fistRight"),
    }),
    row({
      name: "backfist", opening: stage.opening, lead: "left",
      play: (aim) => Strike.backfist({ ...need(stage.backfist, "backfist requires motion and timing."), ...aim }),
      region: "chin", distance: PUNCH, surface: skin("handBackLeft"),
    }),
    row({
      name: "hammerfist", opening: stage.opening, lead: "left",
      play: (aim) => Strike.hammerfist({ ...need(stage.hammerfist, "hammerfist requires motion and timing."), ...aim }),
      region: "sternum", distance: PUNCH, surface: socket("fistRight"), elbow: ["rightLowerArm", 30, 90], falls: socket("fistRight"),
    }),
    row({
      name: "palmHeel", opening: stage.opening, lead: "left",
      play: (aim) => Strike.palmHeel({ ...need(stage.palmHeel, "palmHeel requires motion and timing."), ...aim }),
      region: "chin", distance: PUNCH, surface: socket("palmRight"), elbow: ["rightLowerArm", 5, 25],
    }),
    // An elbow lands its point with the arm folded past 120 degrees.
    row({
      name: "horizontalElbow", opening: stage.opening, lead: "left",
      play: (aim) => Strike.horizontalElbow({ ...need(stage.horizontalElbow, "horizontalElbow requires motion and timing."), ...aim }),
      region: "chin", distance: CLOSE, surface: skin("elbowRight"), elbow: ["rightLowerArm", 120],
    }),
    row({
      name: "risingElbow", opening: stage.opening, lead: "left",
      play: (aim) => Strike.risingElbow({ ...need(stage.risingElbow, "risingElbow requires motion and timing."), ...aim }),
      region: "chin", distance: CLOSE, surface: skin("elbowRight"), elbow: ["rightLowerArm", 120],
    }),
    row({
      name: "descendingElbow", opening: stage.opening, lead: "left",
      play: (aim) => Strike.descendingElbow({ ...need(stage.descendingElbow, "descendingElbow requires motion and timing."), ...aim }),
      region: "chin", distance: CLOSE, surface: skin("elbowRight"), elbow: ["rightLowerArm", 120], falls: skin("elbowRight"),
    }),
    row({
      name: "spinningElbow", opening: stage.opening, lead: "left",
      play: (aim) => Strike.spinningElbow({ ...need(stage.spinningElbow, "spinningElbow requires motion and timing."), ...aim }),
      region: "chin", distance: CLOSE, surface: skin("elbowRight"), elbow: ["rightLowerArm", 120],
    }),
    row({
      name: "spinningBackfist", opening: stage.opening, lead: "left",
      play: (aim) => Strike.spinningBackfist({ ...need(stage.spinningBackfist, "spinningBackfist requires motion and timing."), ...aim }),
      region: "chin", distance: PUNCH, surface: skin("handBackRight"),
    }),
    row({
      name: "headbutt", opening: stage.opening,
      play: (aim) => Strike.headbutt({ ...need(stage.headbutt, "headbutt requires motion and timing."), ...aim }),
      region: "noseBridge", distance: CLOSE, surface: skin("forehead"),
    }),
    // The foot strikes land the heel, or the sole for the crescent, the stomp
    // and the sweep, and lift the striking foot off the floor.
    row({
      name: "sideKick", opening: stage.opening, lead: "left",
      play: (aim) => Strike.sideKick({ ...need(stage.sideKick, "sideKick requires motion and timing."), ...aim }),
      region: "abdomen", distance: KICK, surface: socket("heelLeft"), lifts: "leftFoot",
    }),
    row({
      name: "backKick", opening: stage.opening, lead: "left",
      play: (aim) => Strike.backKick({ ...need(stage.backKick, "backKick requires motion and timing."), ...aim }),
      region: "abdomen", distance: KICK, surface: socket("heelRight"), lifts: "rightFoot",
    }),
    row({
      name: "hookKick", opening: stage.opening, lead: "left",
      play: (aim) => Strike.hookKick({ ...need(stage.hookKick, "hookKick requires motion and timing."), ...aim }),
      region: "abdomen", distance: KICK, surface: socket("heelLeft"), lifts: "leftFoot",
    }),
    row({
      name: "crescentKick", opening: stage.opening, lead: "left",
      play: (aim) => Strike.crescentKick({ ...need(stage.crescentKick, "crescentKick requires motion and timing."), ...aim }),
      region: "abdomen", distance: KICK, surface: socket("soleRight"), lifts: "rightFoot",
    }),
    row({
      name: "meiaLuaDeFrente", opening: stage.opening, lead: "left",
      play: (aim) => Strike.meiaLuaDeFrente({ ...need(stage.meiaLuaDeFrente, "meiaLuaDeFrente requires motion and timing."), ...aim }),
      region: "abdomen", distance: KICK, surface: socket("soleRight"), lifts: "rightFoot",
    }),
    row({
      name: "armada", opening: stage.opening, lead: "left",
      play: (aim) => Strike.armada({ ...need(stage.armada, "armada requires motion and timing."), ...aim }),
      region: "abdomen", distance: KICK, surface: socket("heelRight"), lifts: "rightFoot",
    }),
    row({
      name: "axeKick", opening: stage.opening, lead: "left",
      play: (aim) => Strike.axeKick({ ...need(stage.axeKick, "axeKick requires motion and timing."), ...aim }),
      region: "sternum", distance: KICK, surface: socket("heelRight"), lifts: "rightFoot", falls: socket("heelRight"),
    }),
    row({
      name: "stomp", opening: stage.opening, lead: "left",
      play: (aim) => Strike.stomp({ ...need(stage.stomp, "stomp requires motion and timing."), ...aim }),
      region: "footTopLeft", distance: CLOSE, surface: socket("soleRight"), falls: socket("soleRight"),
    }),
    row({
      name: "legSweep", opening: stage.opening, lead: "left",
      play: (aim) => Strike.legSweep({ ...need(stage.legSweep, "legSweep requires motion and timing."), ...aim }),
      region: "heelRight", distance: CLOSE, surface: socket("soleLeft"),
    }),
    row({
      name: "spinningHookKick", opening: stage.opening, lead: "left",
      play: (aim) => Strike.spinningHookKick({ ...need(stage.spinningHookKick, "spinningHookKick requires motion and timing."), ...aim }),
      region: "abdomen", distance: KICK, surface: socket("heelRight"), lifts: "rightFoot",
    }),
    row({
      name: "jumpingSideKick", opening: stage.opening, lead: "left",
      play: (aim) => Strike.jumpingSideKick({ ...need(stage.jumpingSideKick, "jumpingSideKick requires motion and timing."), ...aim }),
      region: "abdomen", distance: KICK, surface: socket("heelLeft"), lifts: "rightFoot",
    }),
    row({
      name: "footStrike", opening: stage.opening, lead: "left",
      play: (aim) => Strike.footStrike({ ...need(stage.footStrike, "footStrike requires motion and timing."), technique: "side", leg: "lead", ...aim }),
      region: "abdomen",distance: KICK, surface: socket("heelLeft"), lifts: "leftFoot",
    }),
    // The round kick drives the shin and the push kick the ball of the foot.
    row({
      name: "roundKick", opening: stage.opening, lead: "left",
      play: (aim) => Strike.roundKick({ ...need(stage.roundKick, "roundKick requires motion and timing."), ...aim }),
      region: "abdomen", distance: KICK, lifts: "rightFoot",
    }),
    row({
      name: "switchKick", opening: stage.opening, lead: "left",
      play: (aim) => Strike.switchKick({ ...need(stage.switchKick, "switchKick requires motion and timing."), ...aim }),
      region: "abdomen", distance: KICK, lifts: "leftFoot",
    }),
    row({
      name: "kick", opening: stage.opening, lead: "left",
      play: (aim) => Strike.kick({ ...need(stage.kick, "kick requires motion and timing."), technique: "round", leg: "rear", ...aim }),
      region: "abdomen",distance: KICK, lifts: "rightFoot",
    }),
    row({
      name: "pushKick", opening: stage.opening, lead: "left",
      play: (aim) => Strike.pushKick({ ...need(stage.pushKick, "pushKick requires motion and timing."), ...aim }),
      region: "abdomen", distance: KICK, surface: socket("ballLeft"), lifts: "leftFoot",
    }),
    row({
      name: "teep", opening: stage.opening, lead: "left",
      play: (aim) => Strike.teep({ ...need(stage.teep, "teep requires motion and timing."), ...aim }),
      region: "abdomen", distance: KICK, surface: socket("ballRight"), lifts: "rightFoot",
    }),
    // A knee drives the knee into the target.
    row({
      name: "leadKnee", opening: stage.opening, lead: "left",
      play: (aim) => Strike.leadKnee({ ...need(stage.leadKnee, "leadKnee requires motion and timing."), ...aim }),
      region: "abdomen", distance: CLOSE, surface: skin("kneeLeft"), lifts: "leftFoot",
    }),
    row({
      name: "rearKnee", opening: stage.opening, lead: "left",
      play: (aim) => Strike.rearKnee({ ...need(stage.rearKnee, "rearKnee requires motion and timing."), ...aim }),
      region: "abdomen", distance: CLOSE, surface: skin("kneeRight"), lifts: "rightFoot",
    }),
    row({
      name: "knee", opening: stage.opening, lead: "left",
      play: (aim) => Strike.knee({ ...need(stage.knee, "knee requires motion and timing."), leg: "rear", ...aim }),
      region: "abdomen",distance: CLOSE, surface: skin("kneeRight"), lifts: "rightFoot",
    }),
    // The close strike itself, with the lead arm instead of the rows' rear.
    row({
      name: "closeStrike", opening: stage.opening, lead: "left",
      play: (aim) => Strike.closeStrike({ ...need(stage.closeStrike, "closeStrike requires motion and timing."), technique: "risingElbow", arm: "lead", ...aim }),
      region: "chin", distance:  CLOSE, surface: skin("elbowLeft"), elbow: ["leftLowerArm", 120],
    }),
    // The guard is taken at `set` and held on planted feet.
    {
      name: "strike-guard",
      location: { file: "packages/motions/src/executable/cases/feature/strikeFeatures.ts", line: 359, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      get composition() {
        return AutoMovieMotionHumanChain.subject("a").play({
          id: "guard",
          location: { file: "packages/motions/src/executable/cases/feature/strikeFeatures.ts", line: 364, column: 11 },
          ...guard({ ...need(stage.standalone, "Orthodox guard needs foot and glove targets and timing."), lead: "left" }, 1.2),
        });
      },
      promises: [
        { type: "order", instants: [own("guard", "set"), { type: "film", bound: "end" }] },
        ...stays(own("guard", "set"), { type: "film", bound: "end" }),
        { type: "end", base: "standing" },
      ],
    },
    // Each step moves both feet by its length, so two steps go twice as far.
    stepping("strike-step-one", 1, stage.opening, stage.oneStep),
    stepping("strike-step-two", 2, stage.opening, stage.twoSteps),
    {
      name: "strike-stage-blade-footwork",
      location: { file: "packages/motions/src/executable/cases/feature/strikeFeatures.ts", line: 379, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      get composition() {
        return AutoMovieMotionHumanChain.subject("a").play({
          id: "footwork",
          location: { file: "packages/motions/src/executable/cases/feature/strikeFeatures.ts", line: 384, column: 11 },
          ...Strike.stageBladeFootwork(need(stage.blade, "Forward fencing step needs foot targets, lift, trunk and timing.")),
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
      location: { file: "packages/motions/src/executable/cases/feature/strikeFeatures.ts", line: 404, column: 7 },
      performers: [
        { subject: "a", body: "m-average" },
        { subject: "b", body: "m-average", at: { x: 0, y: 0, z: PUNCH }, yaw: 180 },
      ],
      get composition() {
        const cover = need(stage.cover, "Cover needs both guards, jab motion and timed response.");
        return AutoMovieMotionHumanChain.together([
          {
            chain: guarded("a", cover.attacker),
            playing: {
              id: "jab",
              location: { file: "packages/motions/src/executable/cases/feature/strikeFeatures.ts", line: 416, column: 15 },
              ...Strike.jab({ ...cover.jab, target: { type: "site", entity: "b", site: "chin" }, outcome: { type: "land" }, ...(cover.attacker.lead === undefined ? {} : { lead: cover.attacker.lead }) }),
            },
          },
          {
            chain: guarded("b", cover.defender),
            playing: {
              id: "defend",
              location: { file: "packages/motions/src/executable/cases/feature/strikeFeatures.ts", line: 424, column: 15 },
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
      location: { file: "packages/motions/src/executable/cases/feature/strikeFeatures.ts", line: 444, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      get composition() {
        return guarded("a", need(stage.opening, "Cover needs guard targets and timing.")).play({
          id: "defend",
          location: { file: "packages/motions/src/executable/cases/feature/strikeFeatures.ts", line: 449, column: 11 },
          ...Strike.defend({ ...need(stage.unplaced, "Unplaced defence needs response timing and motion."), kind: "cover", against: { performer: "b", action: "jab" } }),
        });
      },
      promises: [{ type: "refuse", axis: "against", value: "jab" }],
    },
    // A knee needs something to drive into: shadow work refuses on `at`.
    {
      name: "strike-knee-shadow",
      location: { file: "packages/motions/src/executable/cases/feature/strikeFeatures.ts", line: 458, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      get composition(): IMotionFeatureCase["composition"] {
        throw new Error("The strike target contract cannot express a targetless knee for the at refusal.");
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
    location: { file: "packages/motions/src/executable/cases/feature/strikeFeatures.ts", line: 497, column: 5 },
    performers: [
      { subject: "a", body: "m-average" },
      { subject: "b", body: "m-average", at: { x: 0, y: 0, z: props.distance }, yaw: 180 },
    ],
    get composition() {
      const opening = need(props.opening, "Strike needs foot and glove targets and guard timing.");
      // The named lead and rear surfaces fix the stance except for a head strike.
      const lead = need(props.lead ?? opening.lead, "Headbutt needs an authored guard lead.");
      return [
        guarded("a", { ...opening, lead }).play({
          id: props.name,
          location: { file: "packages/motions/src/executable/cases/feature/strikeFeatures.ts", line: 509, column: 11 },
          ...props.play({ target, lead, outcome: { type: "land" } }),
        }),
        AutoMovieMotionHumanChain.subject("b"),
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

/** Foot and glove targets express the guard on the partner's line. */
function guarded(subject: string, stance: Guard): AutoMovieMotionHumanChainCore {
  return AutoMovieMotionHumanChain.subject(subject).play({
    id: "guard",
    location: { file: "packages/motions/src/executable/cases/feature/strikeFeatures.ts", line: 571, column: 5 },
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

/** Both soles move `length` metres across the floor over the film. */
function moves(length: number): IMotionFeaturePromise[] {
  return (["soleLeft", "soleRight"] as const).map(
    (socket): IMotionFeaturePromise => ({
      type: "travel",
      point: { type: "socket", subject: "a", socket },
      from: { type: "film", bound: "start" },
      to: { type: "film", bound: "end" },
      measure: "floor",
      minimum: length - AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
      maximum: length + AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
    }),
  );
}

/** Steps forward `steps` times by the authored length, from the guard. */
function stepping(name: string, steps: number, opening: Guard | undefined, input: Strike.IStep | undefined): IMotionFeatureCase {
  return {
    name,
    location: { file: "packages/motions/src/executable/cases/feature/strikeFeatures.ts", line: 624, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    get composition() {
      return guarded("a", need(opening, "Forward step needs guard targets and timing.")).play({
        id: "step",
        location: { file: "packages/motions/src/executable/cases/feature/strikeFeatures.ts", line: 629, column: 9 },
        ...Strike.step(need(input, "Forward steps need footfalls, glove targets and timing.")),
      });
    },
    promises: moves(STEP * steps),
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
