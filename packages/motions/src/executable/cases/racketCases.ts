import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanRacketPosition,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanRacket,
  IAutoMovieMotionHumanTemplate,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBody } from "../../body/AutoMovieMotionHumanBody";
import { AutoMovieMotionHumanChain } from "../../chain/AutoMovieMotionHumanChain";
import { prepareHumanCollidersLowest } from "../../internal/collider-placement/bounds/prepareHumanCollidersLowest";
import { prepareHumanFootSockets } from "../../internal/foot-support/prepareHumanFootSockets";
import { AutoMovieMotionHumanPerformance } from "../../perform/AutoMovieMotionHumanPerformance";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { MotionBodies } from "../internal/MotionBodies";
import type { humanPolygonMan } from "../internal/humanPolygonMan";
import { FamilyCaseKit } from "./FamilyCaseKit";
import { TouchVerdicts } from "./TouchVerdicts";
import { everydayVerdicts } from "./internal/everydayVerdicts";

// This case waits for its action's prepared entry.
const TEMPLATE:
  | IAutoMovieMotionHumanTemplate<IAutoMovieMotionHumanRacket.IParams>
  | undefined = undefined;

/*
 * Capture cases of the racket and golf positions from quiet standing.
 *
 * Every case reports foot slip at most 5 mm (the issue's planted-foot bound,
 * pivot allowed) and no range-of-motion overshoot. Beyond that:
 *
 * - `racket-readyPosition`: the two fists within one and a half hand lengths of
 *   each other on the implied handle and the feet at least three half shoulder
 *   widths apart, mid-hold;
 * - `racket-splitStep`: both soles off the floor by more than 5 mm at the hop's
 *   peak, no collider deeper than 10 mm below the floor (decision 11's
 *   penetration bound), and the stance wider after the landing by at least 0.8
 *   half shoulder widths;
 * - `racket-golfAddress`: the trunk (hips to neck) inclined 25 to 45 degrees from
 *   the vertical (provisional band around the law's 35), the hands within 10 cm
 *   horizontally of the shoulders' midpoint (hanging arms), and two waggles
 *   counted as forward extremes of the hands.
 * Parameter bodies: The bodies; `m-average` when absent.
 * Returns: The cases.
 */
export function* racketCases(
  bodies: readonly string[] = ["m-average"],
): Iterable<IMotionCaptureCase> {
  const out: IMotionCaptureCase[] = [];
  const kinds = [
    "readyPosition",
    "splitStep",
    "golfAddress",
  ] as const satisfies readonly AutoMovieMotionHumanRacketPosition[];
  for (const id of bodies) {
    const suffix: string = bodies.length === 1 ? "" : `-${id}`;
    if (TEMPLATE === undefined) {
      for (const kind of kinds)
        out.push(
          FamilyCaseKit.refused(
            `racket-${kind}${suffix}`,
            "racket has no prepared template",
          ),
        );
      continue;
    }
    const man: humanPolygonMan.IPolygonMan = MotionBodies.population(id);
    const body: IAutoMovieMotionHumanBody = AutoMovieMotionHumanBody.create(
      man.body.skeleton,
      man.body.profile,
    );
    const m = body.measure;
    for (const kind of kinds) {
      const name: string = `racket-${kind}${suffix}`;
      let performance: IAutoMovieMotionHumanPerformance.IView;

      // Process boundary: a case that throws is reported as that case's refusal, and the remaining cases still run.
      try {
        performance = new AutoMovieMotionHumanPerformance({
          seed: "racket",
          performers: [
            {
              subject: "a",
              body,
              at: { x: 0, y: 0, z: 0 },
              yaw: 0,
              proficiency: { type: "level", level: "trained" as const },
            },
          ],
          composition: AutoMovieMotionHumanChain.subject("a").play({
            name: "racket",
            template: TEMPLATE,
            params: { kind },
          }).node,
        });
      } catch (error) {
        out.push(FamilyCaseKit.refused(name, error));
        continue;
      }
      const ready: number = TouchVerdicts.event(performance, "a", "ready");
      const strokeStart: number = TouchVerdicts.event(
        performance,
        "a",
        "strokeStart",
      );
      const stroke: number = TouchVerdicts.event(performance, "a", "stroke");
      const strokeEnd: number = TouchVerdicts.event(
        performance,
        "a",
        "strokeEnd",
      );
      const relax: number = TouchVerdicts.event(performance, "a", "relax");
      const bonesOf: ReturnType<typeof performance.bones> =
        performance.bones("a");
      function at(t: number, bone: AutoMovieHumanoidBone): IAutoMovieVector3 {
        return bonesOf(t)[AutoMovieEngineBoneIndex[bone]]!.worldPosition;
      }
      function width(t: number): number {
        return Math.abs(at(t, "leftFoot").x - at(t, "rightFoot").x);
      }
      const verdicts: IMotionCaptureCase.IVerdict[] = [
        ...everydayVerdicts.standard(performance, "a", body),
      ];
      switch (kind) {
        case "readyPosition": {
          const mid: number = (ready + relax) / 2;
          verdicts.push(
            everydayVerdicts.within(
              "fists apart on the handle",
              AutoMovieEngineVector3.length(
                AutoMovieEngineVector3.subtract(
                  at(mid, "leftHand"),
                  at(mid, "rightHand"),
                ),
              ),
              1.5 * m.hand,
              "mm",
            ),
          );
          verdicts.push({
            name: "feet three half shoulder widths apart",
            passed: width(mid) >= 3 * m.shoulderHalfWidth,
            detail: `${(width(mid) * 1000).toFixed(1)} mm`,
          });
          break;
        }
        case "splitStep": {
          const peak: number = (strokeStart + stroke) / 2;
          const bones = bonesOf(peak);
          let low: number = Infinity;
          for (const side of ["left", "right"] as const)
            for (const s of prepareHumanFootSockets(body, side)(bones))
              low = Math.min(low, s.point.y);
          verdicts.push({
            name: "both soles off the floor at the hop's peak",
            passed: low > 0.005,
            detail: `${(low * 1000).toFixed(1)} mm`,
          });
          let deepest: number = Infinity;
          const lowestOf: ReturnType<typeof prepareHumanCollidersLowest> =
            prepareHumanCollidersLowest(body);
          for (let t: number = 0; t <= performance.end + 1e-9; t += 1 / 96)
            deepest = Math.min(deepest, lowestOf(bonesOf(t)));
          verdicts.push(
            everydayVerdicts.within(
              "deepest point below the floor",
              Math.max(0, -deepest),
              0.01,
              "mm",
            ),
          );
          const gained: number = width(strokeEnd) - width(strokeStart);
          verdicts.push({
            name: "stance wider after the landing",
            passed: gained >= 0.8 * m.shoulderHalfWidth,
            detail: `${(gained * 1000).toFixed(1)} mm`,
          });
          break;
        }
        case "golfAddress": {
          const mid: number = ready;
          const trunk: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
            at(mid, "neck"),
            at(mid, "hips"),
          );
          const lean: number =
            (Math.acos(trunk.y / AutoMovieEngineVector3.length(trunk)) * 180) /
            Math.PI;
          verdicts.push({
            name: "trunk 25 to 45 deg from the vertical",
            passed: lean >= 25 && lean <= 45,
            detail: `${lean.toFixed(1)} deg`,
          });
          const shoulders: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
            AutoMovieEngineVector3.add(
              at(mid, "leftUpperArm"),
              at(mid, "rightUpperArm"),
            ),
            0.5,
          );
          const hands: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
            AutoMovieEngineVector3.add(
              at(mid, "leftHand"),
              at(mid, "rightHand"),
            ),
            0.5,
          );
          verdicts.push(
            everydayVerdicts.within(
              "hands off the line under the shoulders",
              Math.hypot(hands.x - shoulders.x, hands.z - shoulders.z),
              0.1,
              "mm",
            ),
          );
          let waggles: number = 0;
          let prev: number = at(strokeStart, "rightHand").z;
          let rising: boolean = false;
          for (
            let t: number = strokeStart + 1 / 96;
            t <= strokeEnd + 1e-9;
            t += 1 / 96
          ) {
            const z: number = at(t, "rightHand").z;
            if (z > prev) rising = true;
            else if (rising && z < prev) {
              waggles++;
              rising = false;
            }
            prev = z;
          }
          verdicts.push({
            name: "two waggles",
            passed: waggles === 2,
            detail: `${waggles} forward extremes`,
          });
          break;
        }
      }
      out.push({
        name,
        times: TouchVerdicts.times(performance.end, 0.1, [
          [ready, "ready"],
          [stroke, "stroke"],
        ]),
        performers: [TouchVerdicts.figure(performance, "a", man)],
        verdicts,
      });
    }
    // Release this body's performances before the next body is built.
    yield* out.splice(0);
  }
  yield* out;
}
