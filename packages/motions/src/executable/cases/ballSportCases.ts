import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBallSport,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanTemplate,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBody } from "../../body/AutoMovieMotionHumanBody";
import { AutoMovieMotionHumanChain } from "../../chain/AutoMovieMotionHumanChain";
import { prepareHumanTouchEffectorLocal } from "../../internal/touch-placement/prepareHumanTouchEffectorLocal";
import { prepareHumanTouchEffectorPoint } from "../../internal/touch-placement/prepareHumanTouchEffectorPoint";
import { AutoMovieMotionHumanPerformance } from "../../perform/AutoMovieMotionHumanPerformance";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { MotionBodies } from "../internal/MotionBodies";
import type { humanPolygonMan } from "../internal/humanPolygonMan";
import { FamilyCaseKit } from "./FamilyCaseKit";
import { TouchVerdicts } from "./TouchVerdicts";
import { everydayVerdicts } from "./internal/everydayVerdicts";

// This case waits for its action's prepared entry.
const TEMPLATE:
  | IAutoMovieMotionHumanTemplate<IAutoMovieMotionHumanBallSport.IParams>
  | undefined = undefined;

/*
 * Capture cases of the team ball skills from quiet standing, with an implied
 * ball.
 *
 * Every case reports foot slip at most 5 mm (decision 11's planted-foot bound)
 * and no range-of-motion overshoot. Beyond that:
 *
 * - `team-ball-dribble`: four pushes counted as palm drops, the palm facing
 *   within 30 degrees of straight down at each lowest point;
 * - `team-ball-dig`: the two wrists within 8 cm of each other at `stroke` and the
 *   forearms pointing between 10 and 60 degrees below the horizontal (the
 *   platform);
 * - `team-ball-set`: both wrists above the crown at `stroke`;
 * - `team-ball-throwIn`: both wrists behind the head at `ready` and, at the
 *   instant the hands move fastest, their path rising between 20 and 40 degrees
 *   (about 30 degrees, Linthorne and Everett 2006).
 * Parameter bodies: The bodies; `m-average` when absent.
 * Returns: The cases.
 */
export function* ballSportCases(
  bodies: readonly string[] = ["m-average"],
): Iterable<IMotionCaptureCase> {
  const out: IMotionCaptureCase[] = [];
  const kinds = [
    "dribble",
    "dig",
    "set",
    "throwIn",
  ] as const satisfies readonly IAutoMovieMotionHumanBallSport.Kind[];
  for (const id of bodies) {
    const suffix: string = bodies.length === 1 ? "" : `-${id}`;
    if (TEMPLATE === undefined) {
      for (const kind of kinds)
        out.push(
          FamilyCaseKit.refused(
            `team-ball-${kind}${suffix}`,
            "ballSport has no prepared template",
          ),
        );
      continue;
    }
    const man: humanPolygonMan.IPolygonMan = MotionBodies.population(id);
    const body: IAutoMovieMotionHumanBody = AutoMovieMotionHumanBody.create(
      man.body.skeleton,
      man.body.profile,
    );
    for (const kind of kinds) {
      const name: string = `team-ball-${kind}${suffix}`;
      let performance: IAutoMovieMotionHumanPerformance.IView;

      // Process boundary: a case that throws is reported as that case's refusal, and the remaining cases still run.
      try {
        performance = new AutoMovieMotionHumanPerformance({
          seed: "ball",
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
            name: "ballSport",
            template: TEMPLATE,
            params: { kind },
          }).node,
        });
      } catch (error) {
        out.push(FamilyCaseKit.refused(name, error));
        continue;
      }
      const ready: number = TouchVerdicts.event(performance, "a", "ready");
      const stroke: number = TouchVerdicts.event(performance, "a", "stroke");
      const strokeStart: number = TouchVerdicts.event(
        performance,
        "a",
        "strokeStart",
      );
      const strokeEnd: number = TouchVerdicts.event(
        performance,
        "a",
        "strokeEnd",
      );
      const bonesOf: ReturnType<typeof performance.bones> =
        performance.bones("a");
      function at(t: number, bone: AutoMovieHumanoidBone): IAutoMovieVector3 {
        return bonesOf(t)[AutoMovieEngineBoneIndex[bone]]!.worldPosition;
      }
      const verdicts: IMotionCaptureCase.IVerdict[] = [
        ...everydayVerdicts.standard(performance, "a", body),
      ];
      switch (kind) {
        case "dribble": {
          const palm = { surface: "palm", shape: "flat" } as const;
          const lows: number[] = [];
          const pointAt: ReturnType<typeof prepareHumanTouchEffectorPoint> =
            prepareHumanTouchEffectorPoint(body, "right", palm);
          let last: number = Infinity;
          let falling: boolean = false;
          for (
            let t: number = strokeStart;
            t <= strokeEnd + 1e-9;
            t += 1 / 96
          ) {
            const y: number = pointAt(bonesOf(t)).y;
            if (y < last) falling = true;
            else if (falling && y > last) {
              lows.push(t - 1 / 96);
              falling = false;
            }
            last = y;
          }
          verdicts.push({
            name: "four pushes",
            passed: lows.length === 4,
            detail: `${lows.length} palm drops`,
          });
          let worst: number = 0;
          const local = prepareHumanTouchEffectorLocal(body, "right")(palm);
          for (const t of lows) {
            const hand = bonesOf(t)[AutoMovieEngineBoneIndex.rightHand]!;
            const n: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
              hand.worldRotation,
              local.normal,
            );
            worst = Math.max(
              worst,
              (Math.acos(Math.max(-1, Math.min(1, -n.y))) * 180) / Math.PI,
            );
          }
          verdicts.push(
            everydayVerdicts.within(
              "palm off straight down at each push",
              worst,
              30,
              "deg",
            ),
          );
          break;
        }
        case "dig": {
          const apart: number = AutoMovieEngineVector3.length(
            AutoMovieEngineVector3.subtract(
              at(stroke, "leftHand"),
              at(stroke, "rightHand"),
            ),
          );
          verdicts.push(
            everydayVerdicts.within(
              "wrists apart at stroke",
              apart,
              0.08,
              "mm",
            ),
          );
          for (const side of ["left", "right"] as const) {
            const d: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
              at(stroke, `${side}Hand`),
              at(stroke, `${side}LowerArm`),
            );
            const below: number =
              (Math.asin(-d.y / AutoMovieEngineVector3.length(d)) * 180) /
              Math.PI;
            verdicts.push({
              name: `${side} forearm 10 to 60 deg below the horizontal`,
              passed: below >= 10 && below <= 60,
              detail: `${below.toFixed(1)} deg`,
            });
          }
          break;
        }
        case "set": {
          const crown: number = TouchVerdicts.preparePlace(performance, {
            subject: "a",
            body,
            region: "crown",
          })(stroke).point.y;
          for (const side of ["left", "right"] as const)
            verdicts.push({
              name: `${side} wrist above the crown at stroke`,
              passed: at(stroke, `${side}Hand`).y > crown,
              detail: `${((at(stroke, `${side}Hand`).y - crown) * 1000).toFixed(1)} mm`,
            });
          break;
        }
        case "throwIn": {
          for (const side of ["left", "right"] as const)
            verdicts.push({
              name: `${side} wrist behind the head at ready`,
              passed: at(ready, `${side}Hand`).z < at(ready, "head").z,
              detail: `${((at(ready, `${side}Hand`).z - at(ready, "head").z) * 1000).toFixed(1)} mm ahead`,
            });
          let fastest: IBallSportCasesFastest = {
            speed: 0,
            v: { x: 0, y: 0, z: 0 },
          };
          for (
            let t: number = strokeStart;
            t + 1 / 96 <= stroke + 1e-9;
            t += 1 / 96
          ) {
            const v: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
              AutoMovieEngineVector3.subtract(
                at(t + 1 / 96, "rightHand"),
                at(t, "rightHand"),
              ),
              96,
            );
            if (AutoMovieEngineVector3.length(v) > fastest.speed)
              fastest = { speed: AutoMovieEngineVector3.length(v), v };
          }
          const angle: number =
            (Math.atan2(fastest.v.y, Math.hypot(fastest.v.x, fastest.v.z)) *
              180) /
            Math.PI;
          verdicts.push({
            name: "hands' path rising 20 to 40 deg at their fastest",
            passed: angle >= 20 && angle <= 40,
            detail: `${angle.toFixed(1)} deg at ${fastest.speed.toFixed(2)} m/s`,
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

/*
 * The record of `IBallSportCasesFastest`'s site.
 */
type IBallSportCasesFastest = { speed: number; v: IAutoMovieVector3 };
