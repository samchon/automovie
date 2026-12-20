import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  AutoMovieHumanoidRegion,
  IAutoMovieHumanInput,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanTouchEffector,
  IAutoMovieMotionTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanMelee } from "../../templates/activity/striking/AutoMovieMotionHumanMelee";
import { AutoMovieMotionHumanStageFight } from "../../templates/activity/striking/AutoMovieMotionHumanStageFight";
import { AutoMovieMotionHumanEveryday } from "../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanReaction } from "../../templates/expression/reaction/AutoMovieMotionHumanReaction";
import { AutoMovieMotionHumanGrappling } from "../../templates/interaction/grappling/AutoMovieMotionHumanGrappling";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { FamilyCaseKit } from "./FamilyCaseKit";
import { TouchVerdicts } from "./TouchVerdicts";
import { captureBody } from "./captureBody";
import { need } from "./feature/need";
import { everydayVerdicts } from "./internal/everydayVerdicts";
import { requireValue } from "./requireValue";
import { stagePropCueCase } from "./stagePropCueCase";

type Contact = Omit<AutoMovieMotionHumanStageFight.IContact, "hand" | "target">;
type Head = Omit<AutoMovieMotionHumanReaction.IHead, "target">;
type Trunk = Omit<AutoMovieMotionHumanReaction.ITrunk, "target">;
type MeleeSwing = Parameters<typeof AutoMovieMotionHumanMelee.clubSwing>[0];

export namespace stageFightCases {
  export interface IStage {
    slap?: { timing: Contact; reaction: Head };
    backhand?: { timing: Contact; reaction: Head };
    poke?: { timing: Contact; away: IAutoMovieMotionFrameTarget; reaction: Trunk };
    shove?: { timing: Contact; reaction: Trunk };
    grab?: {
      grab: Omit<Parameters<typeof AutoMovieMotionHumanGrappling.grab>[0], "target">;
      reaction: Trunk;
    };
    choke?: {
      a: Parameters<typeof AutoMovieMotionHumanGrappling.grab>[0];
      b: Parameters<typeof AutoMovieMotionHumanGrappling.grab>[0];
    };
    hairPull?: {
      pull: Omit<Parameters<typeof AutoMovieMotionHumanGrappling.hairPull>[0], "target">;
      reaction: Trunk;
    };
    headlock?: Omit<
      Parameters<typeof AutoMovieMotionHumanGrappling.headlock>[0],
      "partner" | "side" | "neck" | "backOfHead"
    >;
    clubSwing?: MeleeSwing;
    clubStrike?: Parameters<typeof AutoMovieMotionHumanMelee.clubStrike>[0];
    evade?: {
      startle: Omit<Parameters<typeof AutoMovieMotionHumanReaction.startle>[0], "target">;
      flinch: Parameters<typeof AutoMovieMotionHumanReaction.flinch>[0];
      leanBack: Trunk;
      dodge: Omit<Parameters<typeof AutoMovieMotionHumanReaction.dodge>[0], "length">;
    };
    propCue?: stagePropCueCase.IStage;
  }
}

const LOCATION = {
  file: "packages/motions/src/executable/cases/stageFightCases.ts",
  line: 63,
  column: 3,
} as const;

type Play = Pick<AutoMovieMotionHumanChainCore.IProps, "name" | "law" | "binding">;

interface IExchange {
  name: string;
  build: () => {
    a: Play;
    b: Play | null;
    behind?: boolean;
    touch?: { effector: IAutoMovieMotionHumanTouchEffector.IEffector; region: AutoMovieHumanoidRegion };
  };
}

function on(subject: string, region: AutoMovieHumanoidRegion): IAutoMovieMotionTarget {
  return { kind: "person", subject, region };
}

function siteOf(entity: string, site: string): IAutoMovieMotionFrameTargetSite {
  return { type: "site", entity, site };
}

/*
 * Capture cases of the stage-fight, grappling-hold, reaction and melee rows on
 * the polygon man.
 */
export function* stageFightCases(
  bodies: readonly (string | IAutoMovieHumanInput)[] = ["m-average"],
  stage: stageFightCases.IStage = {},
): Iterable<IMotionCaptureCase> {
  const exchanges: readonly IExchange[] = [
    {
      name: "stagefight-slap",
      build: () => {
        const s = need(stage.slap, "stagefight-slap needs authored contact and slapped reaction staging.");
        return {
          a: AutoMovieMotionHumanStageFight.slap({ ...s.timing, hand: "right", target: siteOf("b", "jawLeft") }),
          b: AutoMovieMotionHumanReaction.slapped({ ...s.reaction, target: on("a", "palmRight") }),
          touch: { effector: { surface: "palm", shape: "flat" }, region: "jawLeft" },
        };
      },
    },
    {
      name: "stagefight-backhand",
      build: () => {
        const s = need(stage.backhand, "stagefight-backhand needs authored contact and slapped reaction staging.");
        return {
          a: AutoMovieMotionHumanStageFight.backhand({ ...s.timing, hand: "right", target: siteOf("b", "jawRight") }),
          b: AutoMovieMotionHumanReaction.slapped({ ...s.reaction, target: on("a", "palmRight") }),
          touch: { effector: { surface: "handBack", shape: "flat" }, region: "jawRight" },
        };
      },
    },
    {
      name: "stagefight-poke",
      build: () => {
        const s = need(stage.poke, "stagefight-poke needs authored contact, away target and reaction staging.");
        return {
          a: AutoMovieMotionHumanStageFight.poke({
            ...s.timing,
            hand: "right",
            target: siteOf("b", "sternum"),
            away: s.away,
            count: 2,
          }),
          b: AutoMovieMotionHumanReaction.leanBack({ ...s.reaction, target: on("a", "palmRight") }),
          touch: { effector: { surface: "indexTip", shape: "point" }, region: "sternum" },
        };
      },
    },
    {
      name: "stagefight-shove",
      build: () => {
        const s = need(stage.shove, "stagefight-shove needs authored contact and reaction staging.");
        return {
          a: AutoMovieMotionHumanStageFight.shove({ ...s.timing, hand: "right", target: siteOf("b", "sternum") }),
          b: AutoMovieMotionHumanReaction.leanBack({ ...s.reaction, target: on("a", "palmRight") }),
          touch: { effector: { surface: "palm", shape: "flat" }, region: "sternum" },
        };
      },
    },
    {
      name: "grapplehold-grab",
      build: () => {
        const s = need(stage.grab, "grapplehold-grab needs authored grab and reaction staging.");
        return {
          a: AutoMovieMotionHumanGrappling.grab({ ...s.grab, target: siteOf("b", "upperArmRight") }),
          b: AutoMovieMotionHumanReaction.grabbed({ ...s.reaction, target: on("a", "palmRight") }),
          touch: { effector: { surface: "palm", shape: "relaxed" }, region: "upperArmRight" },
        };
      },
    },
    {
      name: "grapplehold-choke",
      build: () => {
        const s = need(stage.choke, "grapplehold-choke needs authored attacker and defender grab staging.");
        return {
          a: AutoMovieMotionHumanGrappling.grab(s.a),
          b: AutoMovieMotionHumanGrappling.grab(s.b),
          touch: { effector: { surface: "palm", shape: "relaxed" }, region: "neckLeft" },
        };
      },
    },
    {
      name: "grapplehold-hairPull",
      build: () => {
        const s = need(stage.hairPull, "grapplehold-hairPull needs authored pull and reaction staging.");
        return {
          a: AutoMovieMotionHumanGrappling.hairPull({ ...s.pull, target: siteOf("b", "crown") }),
          b: AutoMovieMotionHumanReaction.grabbed({ ...s.reaction, target: on("a", "palmRight") }),
          touch: { effector: { surface: "indexTip", shape: "relaxed" }, region: "crown" },
        };
      },
    },
    {
      name: "grapplehold-headlock",
      build: () => ({
        a: AutoMovieMotionHumanGrappling.headlock({
          ...need(stage.headlock, "grapplehold-headlock needs authored approach, hold and withdraw durations."),
          partner: "b",
          side: "right",
          neck: "neckLeft",
          backOfHead: "headBack",
        }),
        b: null,
        behind: true,
      }),
    },
    {
      name: "melee-clubSwing",
      build: () => ({
        a: AutoMovieMotionHumanMelee.clubSwing(
          need(stage.clubSwing, "melee-clubSwing needs authored weapon swing staging."),
        ),
        b: null,
      }),
    },
    {
      name: "melee-clubStrike",
      build: () => ({
        a: AutoMovieMotionHumanMelee.clubStrike(
          need(stage.clubStrike, "melee-clubStrike needs authored weapon strike staging."),
        ),
        b: null,
      }),
    },
  ];

  for (const input of bodies) {
    const id = typeof input === "string" ? input : input.id;
    const suffix: string = bodies.length === 1 ? "" : `-${id}`;
    const compiler = new AutoMovieCompiler();
    try {
      const subject = captureBody(input, LOCATION);
      const measure = requireValue(compiler.model.product(subject, { type: "measure" }));

      for (const exchange of exchanges) {
        const name: string = `${exchange.name}${suffix}`;
        const refusals: IMotionCaptureCase[] = [];
        const built = FamilyCaseKit.attempt(refusals, name, (): IMotionCaptureCase => {
          const builtExchange = exchange.build();
          const aChain = AutoMovieMotionHumanChain.subject("a").play({
            id: "blow",
            location: LOCATION,
            ...builtExchange.a,
          });
          const bChain = builtExchange.b === null
            ? AutoMovieMotionHumanChain.subject("b").play({
                id: "stand",
                location: LOCATION,
                ...AutoMovieMotionHumanEveryday.stand({ hold: 6 }),
              })
            : AutoMovieMotionHumanChain.subject("b").play({
                id: "reaction",
                location: LOCATION,
                ...builtExchange.b,
              }).sync({
                type: "instant",
                performer: "a",
                anchor: "blow",
                calls: [],
                iterations: [],
                name: "ready",
              });
          const frames = builtExchange.touch === undefined
            ? []
            : [
                TouchVerdicts.effectorFrame("a", "left", builtExchange.touch.effector),
                TouchVerdicts.effectorFrame("a", "right", builtExchange.touch.effector),
                TouchVerdicts.regionFrame({ subject: "b", region: builtExchange.touch.region }),
              ];
          const { motion, reader, bodies: cast, warnings } = FamilyCaseKit.perform(
            compiler,
            {
              name,
              seed: "stage-fight",
              location: LOCATION,
              performers: [
                { subject: "a", body: subject },
                builtExchange.behind === true
                  ? {
                      subject: "b",
                      body: subject,
                      at: { x: 0, y: 0, z: Math.max(measure.chestDepth, measure.footLength) },
                      yaw: 0,
                    }
                  : { subject: "b", body: subject, at: { x: 0, y: 0, z: 0.52 }, yaw: 180 },
              ],
              composition: [aChain, bChain],
            },
            { shapes: ["a", "b"], keypoints: ["a", "b"], polygon: ["a", "b"], frames },
          );
          const action = reader.actions.find((row) => row.performer === "a" && row.action === "blow");
          const ready: number = builtExchange.touch === undefined
            ? action?.events.at(0)?.filmSecond ?? reader.interval.end
            : FamilyCaseKit.event(reader, "ready", "a", "blow");
          const verdicts: IMotionCaptureCase.IVerdict[] = [
            ...everydayVerdicts.standard({ motion, reader }, "a"),
            ...everydayVerdicts.standard({ motion, reader }, "b"),
          ];
          if (builtExchange.touch !== undefined) {
            const { effector, region } = builtExchange.touch;
            const sides = (["left", "right"] as const).map((side) => {
              const miss = TouchVerdicts.prepareMiss(
                reader,
                "a",
                side,
                effector,
                { subject: "b", region },
                0,
              );
              return { side, miss, at: miss(ready) };
            });
            const acting = sides[0]!.at <= sides[1]!.at ? sides[0]! : sides[1]!;
            verdicts.push(
              TouchVerdicts.within(`${acting.side} effector on the region at ready`, acting.miss, [ready], 0.01),
              TouchVerdicts.clearance(motion, reader, `a's ${acting.side} forearm clears b`, reader.interval),
            );
          }
          return FamilyCaseKit.figures(compiler, reader, cast, {
            name,
            times: FamilyCaseKit.times(reader.interval, 0.1, [[ready, "ready"]]),
            verdicts,
            diagnostics: warnings,
          });
        });
        if (built !== null) yield built;
        else yield* refusals;
      }

      const evadeName: string = `evade${suffix}`;
      const threat: IAutoMovieVector3 = { x: 0, y: measure.stature * 0.93, z: 1 };
      const head: IAutoMovieMotionTarget = { kind: "point", frame: "world", at: threat };
      const evadeRefusals: IMotionCaptureCase[] = [];
      const evadeCase = FamilyCaseKit.attempt(evadeRefusals, evadeName, (): IMotionCaptureCase => {
        const s = need(stage.evade, "Evade case needs authored startle, flinch, leanBack and dodge staging.");
        const { motion, reader, bodies: cast, warnings } = FamilyCaseKit.perform(compiler, {
          name: evadeName,
          seed: "stage-fight",
          location: LOCATION,
          performers: [{ subject: "a", body: subject }],
          composition: AutoMovieMotionHumanChain.subject("a")
            .play({ id: "startle", location: LOCATION, ...AutoMovieMotionHumanReaction.startle({ ...s.startle, target: head }) })
            .play({ id: "flinch", location: LOCATION, ...AutoMovieMotionHumanReaction.flinch(s.flinch) })
            .play({ id: "leanBack", location: LOCATION, ...AutoMovieMotionHumanReaction.leanBack({ ...s.leanBack, target: head }) })
            .play({ id: "dodge", location: LOCATION, ...AutoMovieMotionHumanReaction.dodge({ ...s.dodge, length: 0.3 }) }),
        });
        return FamilyCaseKit.figures(compiler, reader, cast, {
          name: evadeName,
          times: FamilyCaseKit.times(reader.interval, 0.1, []),
          targets: [{ at: threat, radius: 0.04, color: 0xd04040 }],
          verdicts: everydayVerdicts.standard({ motion, reader }, "a"),
          diagnostics: warnings,
        });
      });
      if (evadeCase !== null) yield evadeCase;
      else yield* evadeRefusals;

      const propCueOut: IMotionCaptureCase[] = [];
      stagePropCueCase(compiler, propCueOut, subject, suffix, stage.propCue);
      yield* propCueOut;
    } finally {
      compiler.close();
    }
  }
}
