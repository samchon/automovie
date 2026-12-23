import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanInput,
  IAutoMoviePerformanceReader,
  IAutoMovieModelProducts,
  IAutoMovieVector3,
} from "@automovie/interface";

import { here } from "../../internal/test/here";
import { AutoMovieMotionHumanChain } from "../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanLadderTreeClimb } from "../../templates/locomotion/climbing/AutoMovieMotionHumanLadderTreeClimb";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { FamilyCaseKit } from "./FamilyCaseKit";
import { captureBody } from "./captureBody";
import { climbCaseLadder } from "./internal/climbCaseLadder";
import { everydayVerdicts } from "./internal/everydayVerdicts";
import { requireValue } from "./requireValue";

/** Metres between the fixture's rungs (OSHA 1910.23). */
const SPACING: number = 0.3;
/** Metres from the climber's feet to the fixture's rungs. */
const AHEAD: number = 0.35;
/** A fixture rung's radius, metres. */
const RADIUS: number = 0.015;
/** Rungs climbed. */
const RUNGS: number = 3;

const LOCATION = here();

const FOOT_SOCKETS = ["heel", "ball", "toe"] as const;

/**
 * Capture cases of the climbing family: `climb-ladder`, three rungs of a fixed
 * ladder from quiet standing before it, at 17 rungs a minute (Barron et al. 2017).
 */
export function* climbCases(
  bodies: readonly (string | IAutoMovieHumanInput)[] = ["m-average"],
  ladder?: climbCaseLadder.IInput,
): Iterable<IMotionCaptureCase> {
  for (const input of bodies) {
    const id = typeof input === "string" ? input : input.id;
    const name = `climb-ladder${bodies.length === 1 ? "" : `-${id}`}`;
    const compiler = new AutoMovieCompiler();
    try {
      const subject = captureBody(input, LOCATION);
      const solids = requireValue(compiler.model.product(subject, { type: "solids" }));
      const frames: IAutoMoviePerformanceReader.IFrameRequest[] = [
        { type: "site", performer: "a", path: ["gripLeft"] },
        { type: "site", performer: "a", path: ["gripRight"] },
        ...(["left", "right"] as const).flatMap((side) => {
          const cap = side === "left" ? "Left" : "Right";
          return [
            ...FOOT_SOCKETS.map((s): IAutoMoviePerformanceReader.IFrameRequest => ({
              type: "site",
              performer: "a",
              path: [`${s}${cap}`],
            })),
            { type: "joint", performer: "a", path: [`${side}IndexDistal`] } as const,
            { type: "joint", performer: "a", path: [`${side}MiddleDistal`] } as const,
          ];
        }),
      ];
      const { motion, reader, bodies: cast, warnings } = FamilyCaseKit.perform(
        compiler,
        {
          name,
          seed: "climb",
          location: LOCATION,
          performers: [{ subject: "a", body: subject }],
          props: [climbCaseLadder(ladder)],
          composition: AutoMovieMotionHumanChain.subject("a").play({
            id: "climbLadder",
            location: LOCATION,
            ...AutoMovieMotionHumanLadderTreeClimb.climbLadder({
              ladder: "ladder",
              rungs: RUNGS,
              holds: { prefix: "rung", rails: ["leftRail", "rightRail"] },
              lead: "right",
              facing: 35,
              grips: "rungs",
              seconds: (RUNGS * 60) / 17,
            }),
          }),
        },
        { shapes: ["a"], keypoints: ["a"], polygon: ["a"], frames },
      );

      const point = (filmSecond: number, type: "joint" | "site", key: string): IAutoMovieVector3 => {
        const sample = requireValue(reader.read({ filmSecond }));
        const found = sample.performers.find((actor) => actor.id === "a")?.frames.find(
          (f) => f.type === type && f.path.length === 1 && f.path[0] === key,
        );
        if (found === undefined) throw new Error(`Missing ${type} frame ${key} at ${filmSecond} s.`);
        return found.world.translation;
      };
      const grip = (side: AutoMovieHumanSide, t: number): IAutoMovieVector3 =>
        point(t, "site", side === "left" ? "gripLeft" : "gripRight");
      const depth = (bone: string): number => depthOf(solids, bone);

      let held: IWorst = { value: 0, where: "none" };
      let wrapped: IWorst = { value: -Infinity, where: "none" };
      const first: Record<AutoMovieHumanSide, number> = { left: Infinity, right: Infinity };
      for (const c of reader.contacts) {
        if (c.performer !== "a" || c.kind !== "grip") continue;
        const side: AutoMovieHumanSide = c.part === "leftHand" ? "left" : "right";
        first[side] = Math.min(first[side], c.start);
        for (let t: number = c.start; t <= c.end + 1e-9; t += 1 / 24) {
          const time = Math.min(t, c.end);
          const off: number = toRung(grip(side, time));
          if (off > held.value)
            held = { value: off, where: `${side} at ${time.toFixed(2)} s` };
          for (const digit of ["Index", "Middle"] as const) {
            const finger: number =
              toRung(point(time, "joint", `${side}${digit}Distal`)) -
              RADIUS -
              depth(`${side}${digit}Intermediate`);
            if (finger > wrapped.value)
              wrapped = {
                value: finger,
                where: `${side} ${digit.toLowerCase()} at ${time.toFixed(2)} s`,
              };
          }
        }
      }
      const handsOn: number = Math.max(first.left, first.right);
      // While the feet step up from the ground it still bears; afterwards only the ladder does.
      let mounting: number = handsOn < Infinity ? Infinity : 0;
      let climbing: number = Infinity;
      for (let t: number = handsOn; t <= reader.interval.end + 1e-9; t += 1 / 24) {
        const time = Math.min(t, reader.interval.end);
        let hands: number = 0;
        let rungs: number = 0;
        let ground: number = 0;
        for (const side of ["left", "right"] as const) {
          const cap = side === "left" ? "Left" : "Right";
          if (toRung(grip(side, time)) <= 0.015) hands++;
          const sockets = FOOT_SOCKETS.map((s) => point(time, "site", `${s}${cap}`));
          if (sockets.some((p) => onTop(p) <= 0.015)) rungs++;
          else if (sockets.some((p) => Math.abs(p.y) <= 0.015)) ground++;
        }
        if (climbing === Infinity && rungs < 2) mounting = Math.min(mounting, hands + rungs + ground);
        else climbing = Math.min(climbing, hands + rungs);
      }
      if (climbing === Infinity) climbing = 0;
      yield FamilyCaseKit.figures(compiler, reader, cast, {
        name,
        times: FamilyCaseKit.times(reader.interval, 0.4, []),
        boxes: Array.from({ length: 9 }, (_: unknown, i: number) => ({
          centre: { x: 0, y: (i + 1) * SPACING, z: AHEAD },
          half: { x: 0.22, y: RADIUS, z: RADIUS },
          color: 0x9aa4b0,
        })),
        verdicts: [
          ...everydayVerdicts.standard({ motion, reader }, "a"),
          everydayVerdicts.within(`gripping hand on its rung (${held.where})`, held.value, 0.01, "mm"),
          everydayVerdicts.within(`gripping fingers wrapped on the rung (${wrapped.where})`, wrapped.value, 0, "mm"),
          { name: "three limbs on the ladder or the ground until both feet are on rungs", passed: mounting >= 3, detail: `${mounting} limbs` },
          { name: "three limbs on the ladder from then on", passed: climbing >= 3, detail: `${climbing} limbs` },
        ],
        diagnostics: warnings,
      });
    } catch (error) {
      yield FamilyCaseKit.refused(name, error);
    } finally {
      compiler.close();
    }
  }
}

function depthOf(solids: IAutoMovieModelProducts["solids"], bone: string): number {
  return (
    2 *
    Math.max(
      0,
      ...(solids[bone] ?? [])
        .map((shape): number =>
          shape.kind === "capsule" || shape.kind === "sphere" ? shape.radius : 0,
        ),
    )
  );
}

function toRung(p: IAutoMovieVector3): number {
  const rung: number = Math.max(1, Math.round(p.y / SPACING));
  return Math.hypot(p.y - rung * SPACING, p.z - AHEAD);
}

/** Metres from the top of the nearest rung; a point beside the ladder is on none. */
function onTop(p: IAutoMovieVector3): number {
  if (Math.abs(p.z - AHEAD) > 0.05) return Infinity;
  const rung: number = Math.max(1, Math.round(p.y / SPACING));
  return Math.abs(p.y - (rung * SPACING + RADIUS));
}

interface IWorst {
  value: number;
  where: string;
}
