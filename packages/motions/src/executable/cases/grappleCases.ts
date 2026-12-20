import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  IAutoMovieHumanInput,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanEveryday } from "../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanGrappling } from "../../templates/interaction/grappling/AutoMovieMotionHumanGrappling";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { FamilyCaseKit } from "./FamilyCaseKit";
import { TouchVerdicts } from "./TouchVerdicts";
import { captureBody } from "./captureBody";
import { need } from "./feature/need";
import { everydayVerdicts } from "./internal/everydayVerdicts";
import { requireValue } from "./requireValue";

export namespace grappleCases {
  export interface IClinchEntry {
    clinch: Omit<AutoMovieMotionHumanGrappling.IClinch, "partner">;
    regions: Record<AutoMovieHumanSide, AutoMovieHumanoidRegion>;
  }
  export interface IStageEntry {
    initiator: Parameters<typeof AutoMovieMotionHumanGrappling.grapple>[0];
    receiver: Parameters<typeof AutoMovieMotionHumanGrappling.grapple>[0];
  }
  export interface IStage {
    plum?: IClinchEntry;
    collarSleeve?: IClinchEntry;
    back?: IStageEntry;
    side?: IStageEntry;
    denied?: IStageEntry;
  }
}

const LOCATION = {
  file: "packages/motions/src/executable/cases/grappleCases.ts",
  line: 39,
  column: 3,
} as const;

/*
 * Capture cases of the grappling family: clinch grips on a partner standing
 * 0.55 m away, and independent stage grappling beats.
 */
export function* grappleCases(
  bodies: readonly (string | IAutoMovieHumanInput)[] = ["m-average"],
  stage: grappleCases.IStage = {},
): Iterable<IMotionCaptureCase> {
  for (const input of bodies) {
    const id = typeof input === "string" ? input : input.id;
    const suffix: string = bodies.length === 1 ? "" : `-${id}`;
    const compiler = new AutoMovieCompiler();
    try {
      const subject = captureBody(input, LOCATION);

      for (const grip of ["plum", "collarSleeve"] as const) {
        const name = `grapple-${grip}${suffix}`;
        const refusals: IMotionCaptureCase[] = [];
        const built = FamilyCaseKit.attempt(refusals, name, (): IMotionCaptureCase => {
          const entry = need(stage[grip], `${grip} clinch case needs authored holds, timing and target regions.`);
          const { motion, reader, bodies: cast, warnings } = FamilyCaseKit.perform(
            compiler,
            {
              name,
              seed: "grapple",
              location: LOCATION,
              performers: [
                { subject: "a", body: subject },
                { subject: "b", body: subject, at: { x: 0, y: 0, z: 0.55 }, yaw: 180 },
              ],
              composition: [
                AutoMovieMotionHumanChain.subject("a").play({
                  id: "clinch",
                  location: LOCATION,
                  ...AutoMovieMotionHumanGrappling.clinch({ ...entry.clinch, partner: "b" }),
                }),
                AutoMovieMotionHumanChain.subject("b").play({
                  id: "stand",
                  location: LOCATION,
                  ...AutoMovieMotionHumanEveryday.stand({ hold: 4 }),
                }),
              ],
            },
            {
              shapes: ["a", "b"],
              keypoints: ["a", "b"],
              polygon: ["a", "b"],
              frames: [
                { type: "site", performer: "a", path: [grip === "plum" ? "palmLeft" : "gripLeft"] },
                { type: "site", performer: "a", path: [grip === "plum" ? "palmRight" : "gripRight"] },
                { type: "site", performer: "b", path: [entry.regions.left] },
                { type: "site", performer: "b", path: [entry.regions.right] },
              ],
            },
          );
          const handPoint = (side: AutoMovieHumanSide, t: number): IAutoMovieVector3 => {
            const site = grip === "plum"
              ? side === "left" ? "palmLeft" : "palmRight"
              : side === "left" ? "gripLeft" : "gripRight";
            const sample = requireValue(reader.read({ filmSecond: t }));
            const found = sample.performers.find((actor) => actor.id === "a")?.frames.find(
              (f) => f.type === "site" && f.path.length === 1 && f.path[0] === site,
            );
            if (found === undefined) throw new Error(`Missing hand site ${site} at ${t} s.`);
            return found.world.translation;
          };
          const partnerPlace = {
            left: TouchVerdicts.preparePlace(reader, { subject: "b", region: entry.regions.left }),
            right: TouchVerdicts.preparePlace(reader, { subject: "b", region: entry.regions.right }),
          };
          let worst = { value: 0, where: "none" };
          for (const c of reader.contacts) {
            if (c.performer !== "a" || c.kind !== "grip") continue;
            const side: AutoMovieHumanSide = c.part === "leftHand" ? "left" : "right";
            for (let t: number = c.start; t <= c.end + 1e-9; t += 1 / 24) {
              const time = Math.min(t, c.end);
              const gap = AutoMovieGeometryVector3.distance(
                handPoint(side, time),
                partnerPlace[side](time).point,
              );
              if (gap > worst.value) worst = { value: gap, where: `${side} at ${time.toFixed(2)} s` };
            }
          }
          return FamilyCaseKit.figures(compiler, reader, cast, {
            name,
            times: FamilyCaseKit.times(reader.interval, 0.25, [
              [FamilyCaseKit.event(reader, "ready", "a", "clinch"), "grip"],
            ]),
            verdicts: [
              ...everydayVerdicts.standard({ motion, reader }, "a"),
              ...everydayVerdicts.standard({ motion, reader }, "b"),
              {
                name: "grip held on the partner's region within 10 mm",
                passed: worst.value <= 0.01,
                detail: `${(worst.value * 1000).toFixed(1)} mm, worst ${worst.where}`,
              },
            ],
            diagnostics: warnings,
          });
        });
        if (built !== null) yield built;
        else yield* refusals;
      }

      for (const label of ["back", "side", "denied"] as const) {
        const name: string = `grapple-stage-${label}${suffix}`;
        const refusals: IMotionCaptureCase[] = [];
        const built = FamilyCaseKit.attempt(refusals, name, (): IMotionCaptureCase => {
          const entry = need(stage[label], `Stage grapple ${label} case needs authored initiator and receiver cues.`);
          const { motion, reader, bodies: cast, warnings } = FamilyCaseKit.perform(compiler, {
            name,
            seed: name,
            location: LOCATION,
            performers: [
              { subject: "a", body: subject, at: { x: -0.5, y: 0, z: 0 } },
              { subject: "b", body: subject, at: { x: 0.5, y: 0, z: 0 } },
            ],
            composition: [
              AutoMovieMotionHumanChain.subject("a").play({
                id: "grapple",
                location: LOCATION,
                ...AutoMovieMotionHumanGrappling.grapple(entry.initiator),
              }),
              AutoMovieMotionHumanChain.subject("b").play({
                id: "grapple",
                location: LOCATION,
                ...AutoMovieMotionHumanGrappling.grapple(entry.receiver),
              }),
            ],
          });
          const accent: number = FamilyCaseKit.event(reader, "accent", "a", "grapple");
          const answer: number = FamilyCaseKit.event(reader, "accent", "b", "grapple");
          const settled: number = FamilyCaseKit.event(reader, "settled", "b", "grapple");
          return FamilyCaseKit.figures(compiler, reader, cast, {
            name,
            times: FamilyCaseKit.times(reader.interval, 0.25, [
              [accent, "accent"],
              [settled, "settled"],
            ]),
            verdicts: [
              ...everydayVerdicts.standard({ motion, reader }, "a"),
              ...everydayVerdicts.standard({ motion, reader }, "b"),
              {
                name: "both roles share the accent",
                passed: accent === answer,
                detail: `initiator ${accent} s, receiver ${answer} s`,
              },
            ],
            diagnostics: warnings,
          });
        });
        if (built !== null) yield built;
        else yield* refusals;
      }
    } finally {
      compiler.close();
    }
  }
}
