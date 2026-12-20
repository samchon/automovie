import { AutoMovieCoreKinematics } from "@automovie/core";
import { AutoMovieGeometryBoneIndex } from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFootSockets } from "../../internal/foot-support/prepareHumanFootSockets";
import { AutoMovieMotionHumanChain } from "../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanLadderTreeClimb } from "../../templates/locomotion/climbing/AutoMovieMotionHumanLadderTreeClimb";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { FamilyCaseKit } from "./FamilyCaseKit";
import { climbCaseLadder } from "./internal/climbCaseLadder";
import { everydayVerdicts } from "./internal/everydayVerdicts";

/** Metres between the fixture's rungs (OSHA 1910.23). */
const SPACING: number = 0.3;

/** Metres from the climber's feet to the fixture's rungs. */
const AHEAD: number = 0.35;

/** A fixture rung's radius, metres. */
const RADIUS: number = 0.015;

/** Rungs climbed. */
const RUNGS: number = 3;

/**
 * Capture cases of the climbing family: `climb-ladder`, three rungs of a fixed
 * ladder from quiet standing before it, at the slowest cadence measured on
 * short fixed ladders, 17 rungs a minute (Barron et al. 2017).
 *
 * Each gripping hand stays within 10 mm of its rung's axis with its fingers
 * wrapped on it. Once both hands hold, at least three limbs bear at every frame
 * (three points of control, Jensen and Holland 2020).
 *
 * @param bodies The sweep bodies, `m-average` when absent.
 * @yields One case for each body.
 */
export function* climbCases(
  bodies: readonly string[] = ["m-average"],
): Iterable<IMotionCaptureCase> {
  for (const id of bodies) {
    const who: FamilyCaseKit.IBody = FamilyCaseKit.body(id);
    const performance: IAutoMovieMotionHumanPerformance.IView =
      FamilyCaseKit.perform(
        "climb",
        [{ subject: "a", body: who.body }],
        AutoMovieMotionHumanChain.subject("a").play({
          name: "climbLadder",
          template: AutoMovieMotionHumanLadderTreeClimb.climbLadder,
          params: { ladder: "ladder", rungs: RUNGS, seconds: (RUNGS * 60) / 17 },
        }).node,
        [climbCaseLadder()],
      );
    const segment = performance.segments("a")[0]!;
    const bonesOf: ReturnType<typeof performance.bones> =
      performance.bones("a");
    const sockets = {
      left: prepareHumanFootSockets(who.body, "left"),
      right: prepareHumanFootSockets(who.body, "right"),
    };
    const grips = { left: gripPlace("left"), right: gripPlace("right") };
    let held: IWorst = { value: 0, where: "none" };
    let wrapped: IWorst = { value: -Infinity, where: "none" };
    const first: Record<AutoMovieHumanSide, number> = {
      left: Infinity,
      right: Infinity,
    };
    for (const c of segment.motion.contacts) {
      if (c.kind !== "grip") continue;
      const side: AutoMovieHumanSide = c.part === "leftHand" ? "left" : "right";
      first[side] = Math.min(first[side], timeOf(c.start));
      for (let t: number = timeOf(c.start); t <= timeOf(c.end) + 1e-9; t += 1 / 24) {
        const off: number = toRung(grip(side, t));
        if (off > held.value)
          held = { value: off, where: `${side} at ${t.toFixed(2)} s` };
        for (const digit of ["Index", "Middle"] as const) {
          const finger: number =
            toRung(
              bonesOf(t)[AutoMovieGeometryBoneIndex[`${side}${digit}Distal`]]!
                .worldPosition,
            ) -
            RADIUS -
            depth(`${side}${digit}Intermediate`);
          if (finger > wrapped.value)
            wrapped = {
              value: finger,
              where: `${side} ${digit.toLowerCase()} at ${t.toFixed(2)} s`,
            };
        }
      }
    }
    const handsOn: number = Math.max(first.left, first.right);
    let fewest: number = handsOn < Infinity ? Infinity : 0;
    for (let t: number = handsOn; t <= performance.end + 1e-9; t += 1 / 24) {
      let count: number = 0;
      for (const side of ["left", "right"] as const) {
        if (toRung(grip(side, t)) <= 0.015) count++;
        if (sockets[side](bonesOf(t)).some((s) => onTop(s.point) <= 0.015))
          count++;
      }
      fewest = Math.min(fewest, count);
    }
    yield {
      name: `climb-ladder${bodies.length === 1 ? "" : `-${id}`}`,
      times: FamilyCaseKit.times(performance, 0.4, []),
      performers: [FamilyCaseKit.figure(performance, who.man)],
      boxes: Array.from({ length: 9 }, (_: unknown, i: number) => ({
        centre: { x: 0, y: (i + 1) * SPACING, z: AHEAD },
        half: { x: 0.22, y: RADIUS, z: RADIUS },
        color: 0x9aa4b0,
      })),
      verdicts: [
        ...everydayVerdicts.standard(performance, "a", who.body),
        everydayVerdicts.within(
          `gripping hand on its rung (${held.where})`,
          held.value,
          0.01,
          "mm",
        ),
        everydayVerdicts.within(
          `gripping fingers wrapped on the rung (${wrapped.where})`,
          wrapped.value,
          0,
          "mm",
        ),
        {
          name: "three limbs on the ladder at every frame",
          passed: fewest >= 3,
          detail: `${fewest} limbs`,
        },
      ],
    };

    function timeOf(ratio: number): number {
      return segment.offset + ratio * segment.motion.end;
    }
    function gripPlace(side: AutoMovieHumanSide) {
      const frame =
        who.body.surfaces.sockets[side === "left" ? "gripLeft" : "gripRight"];
      return {
        bone: AutoMovieGeometryBoneIndex[frame.bone],
        place:
          AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
            frame,
          ),
      };
    }
    function grip(side: AutoMovieHumanSide, t: number): IAutoMovieVector3 {
      return grips[side].place(bonesOf(t)[grips[side].bone]!).point;
    }
    // The finger's diameter at its middle phalanx.
    function depth(bone: string): number {
      return (
        2 *
        Math.max(
          ...who.body.colliders.segments
            .filter((s): boolean => s.bone === bone)
            .flatMap((s) => s.shapes)
            .map((shape): number =>
              shape.kind === "capsule" || shape.kind === "sphere"
                ? shape.radius
                : 0,
            ),
        )
      );
    }
  }

  function toRung(p: IAutoMovieVector3): number {
    const rung: number = Math.max(1, Math.round(p.y / SPACING));
    return Math.hypot(p.y - rung * SPACING, p.z - AHEAD);
  }
  function onTop(p: IAutoMovieVector3): number {
    if (Math.abs(p.z - AHEAD) > 0.05) return Math.abs(p.y);
    return Math.abs(p.y - (Math.round(p.y / SPACING) * SPACING + RADIUS));
  }
}

/** The worst reading and where it stood. */
interface IWorst {
  value: number;
  where: string;
}
