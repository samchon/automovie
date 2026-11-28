import {
  AutoMovieEngineKinematics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidSocket,
  IAutoMovieComposition,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../chain/AutoMovieMotionHumanChain";
import { clinch } from "../../grappling/internal/clinch";
import type { AutoMovieMotionHumanPerformance } from "../../perform/AutoMovieMotionHumanPerformance";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { FamilyCaseKit } from "./FamilyCaseKit";
import { everydayVerdicts } from "./internal/everydayVerdicts";

/*
 * Capture cases of the grappling family: performer `a` takes a clinch grip on
 * performer `b`, who stands 0.55 m away facing it, in the plum (`grapple-plum`)
 * and in the collar and sleeve grip (`grapple-collarSleeve`).
 *
 * Every case reports each performer's foot slip at most 5 mm and no
 * range-of-motion overshoot, and that through every grip window each of `a`'s
 * gripping surfaces (the palm in the plum, the grip otherwise) stays within 10
 * mm of its place on `b`'s displayed region (the issue's M11 grip bound).
 * Parameter bodies: The sweep bodies, each gripping itself; `m-average` when
 * absent.
 * Returns: The cases.
 */
export function grappleCases(
  bodies: readonly string[] = ["m-average"],
): IMotionCaptureCase[] {
  const out: IMotionCaptureCase[] = [];
  for (const id of bodies) {
    const who: FamilyCaseKit.IBody = FamilyCaseKit.body(id);
    const suffix: string = bodies.length === 1 ? "" : `-${id}`;
    for (const grip of ["plum", "collarSleeve"] as const) {
      const composition: IAutoMovieComposition = {
        type: "parallel",
        parts: [
          AutoMovieMotionHumanChain.subject("a").act("clinch", {
            partner: "b",
            grip,
          }).node,
          AutoMovieMotionHumanChain.subject("b").act("stand", { hold: 4 }).node,
        ],
      };
      const performance: AutoMovieMotionHumanPerformance.IView =
        FamilyCaseKit.perform(
          "grapple",
          [
            { subject: "a", body: who.body },
            {
              subject: "b",
              body: who.body,
              at: { x: 0, y: 0, z: 0.55 },
              yaw: 180,
            },
          ],
          composition,
        );
      const segment = performance.segments("a")[0]!;
      const table = clinch.regions(grip, "right");
      let worst: IGrappleCasesWorst = { value: 0, where: "none" };
      for (const c of segment.plan.contacts) {
        if (c.kind !== "grip") continue;
        const side: AutoMovieHumanSide =
          c.part === "leftHand" ? "left" : "right";
        const name: AutoMovieHumanoidSocket =
          grip === "plum"
            ? side === "left"
              ? "palmLeft"
              : "palmRight"
            : side === "left"
              ? "gripLeft"
              : "gripRight";
        const from: number = segment.start + c.from * segment.plan.duration;
        const to: number = segment.start + c.to * segment.plan.duration;
        for (let t: number = from; t <= to + 1e-9; t += 1 / 24) {
          const frame = who.body.surfaces.sockets[name];
          const hand =
            AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfacePlace(
              frame,
              performance.bones("a", t).get(frame.bone)!,
            ).point;
          const want = clinch.place(
            who.body,
            performance.bones("b", t),
            table[side].region,
            table[side].across,
          ).point;
          const gap: number = AutoMovieEngineVector3.length(
            AutoMovieEngineVector3.subtract(hand, want),
          );
          if (gap > worst.value)
            worst = { value: gap, where: `${side} at ${t.toFixed(2)} s` };
        }
      }
      out.push({
        name: `grapple-${grip}${suffix}`,
        times: FamilyCaseKit.times(performance, 0.25, [
          [FamilyCaseKit.event(performance, "ready"), "grip"],
        ]),
        performers: [
          FamilyCaseKit.figure(performance, who.man, "a"),
          FamilyCaseKit.figure(performance, who.man, "b"),
        ],
        verdicts: [
          ...everydayVerdicts.standard(performance, "a", who.body),
          ...everydayVerdicts.standard(performance, "b", who.body),
          {
            name: "grip held on the partner's region within 10 mm",
            passed: worst.value <= 0.01,
            detail: `${(worst.value * 1000).toFixed(1)} mm, worst ${worst.where}`,
          },
        ],
      });
    }
  }
  return out;
}

/*
 * The record of `IGrappleCasesWorst`'s site.
 */
type IGrappleCasesWorst = { value: number; where: string };
