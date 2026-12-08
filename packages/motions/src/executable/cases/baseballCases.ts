import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBaseball,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanTemplate,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBody } from "../../body/AutoMovieMotionHumanBody";
import { AutoMovieMotionHumanChain } from "../../chain/AutoMovieMotionHumanChain";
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
  | IAutoMovieMotionHumanTemplate<IAutoMovieMotionHumanBaseball.IParams>
  | undefined = undefined;

/*
 * Capture cases of the baseball positions from quiet standing.
 *
 * Every case reports foot slip at most 5 mm (the issue's planted-foot bound)
 * and no range-of-motion overshoot, and each planted foot within 5 mm of the
 * floor. Beyond that, mid-hold:
 *
 * - `baseball-catcherCrouch`: the glove palm at least half an arm ahead of the
 *   chest;
 * - `baseball-groundBall`: the glove palm within 10 cm of the floor;
 * - `baseball-battingStance`: the two fists within a hand's length of each other
 *   at the right shoulder's height, within 10 cm, and the feet at least three
 *   half shoulder widths apart.
 * Parameter bodies: The bodies; `m-average` when absent.
 * Returns: The cases.
 */
export function* baseballCases(
  bodies: readonly string[] = ["m-average"],
): Iterable<IMotionCaptureCase> {
  const out: IMotionCaptureCase[] = [];
  const kinds = [
    "catcherCrouch",
    "groundBall",
    "battingStance",
  ] as const satisfies readonly IAutoMovieMotionHumanBaseball.Kind[];
  for (const id of bodies) {
    const suffix: string = bodies.length === 1 ? "" : `-${id}`;
    if (TEMPLATE === undefined) {
      for (const kind of kinds)
        out.push(
          FamilyCaseKit.refused(
            `baseball-${kind}${suffix}`,
            "baseball has no prepared template",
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
      const name: string = `baseball-${kind}${suffix}`;
      let performance: IAutoMovieMotionHumanPerformance.IView;

      // Process boundary: a case that throws is reported as that case's refusal, and the remaining cases still run.
      try {
        performance = new AutoMovieMotionHumanPerformance({
          seed: "baseball",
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
            name: "baseball",
            template: TEMPLATE,
            params: { kind },
          }).node,
        });
      } catch (error) {
        out.push(FamilyCaseKit.refused(name, error));
        continue;
      }
      const ready: number = TouchVerdicts.event(performance, "a", "ready");
      const relax: number = TouchVerdicts.event(performance, "a", "relax");
      const mid: number = (ready + relax) / 2;
      const bones = performance.bones("a")(mid);
      function at(bone: AutoMovieHumanoidBone): IAutoMovieVector3 {
        return bones[AutoMovieEngineBoneIndex[bone]]!.worldPosition;
      }
      const palm = { surface: "palm", shape: "flat" } as const;
      const gloveAt: ReturnType<typeof prepareHumanTouchEffectorPoint> =
        prepareHumanTouchEffectorPoint(body, "left", palm);
      const off = everydayVerdicts.grounded(performance, "a", body);
      const verdicts: IMotionCaptureCase.IVerdict[] = [
        ...everydayVerdicts.standard(performance, "a", body),
        {
          ...everydayVerdicts.within(
            "planted foot off the floor",
            off.value,
            0.005,
            "mm",
          ),
          detail: `${(off.value * 1000).toFixed(1)} mm (limit 5.0 mm), worst in ${off.where}`,
        },
      ];
      switch (kind) {
        case "catcherCrouch": {
          const glove: IAutoMovieVector3 = gloveAt(bones);
          const ahead: number = glove.z - at("chest").z;
          verdicts.push({
            name: "glove half an arm ahead of the chest",
            passed: ahead >= 0.5 * (m.upperArm + m.forearm),
            detail: `${(ahead * 1000).toFixed(1)} mm`,
          });
          break;
        }
        case "groundBall": {
          const glove: IAutoMovieVector3 = gloveAt(bones);
          // Above the floor and within 100 mm of it: a palm under the floor
          // is not near it.
          verdicts.push({
            name: "glove palm above the floor",
            passed: glove.y >= 0 && glove.y <= 0.1,
            detail: `${(glove.y * 1000).toFixed(1)} mm (0 to 100.0 mm)`,
          });
          break;
        }
        case "battingStance": {
          verdicts.push(
            everydayVerdicts.within(
              "fists apart on the handle",
              AutoMovieEngineVector3.length(
                AutoMovieEngineVector3.subtract(
                  at("leftHand"),
                  at("rightHand"),
                ),
              ),
              m.hand,
              "mm",
            ),
            everydayVerdicts.within(
              "fists off the right shoulder's height",
              Math.abs(at("rightHand").y - at("rightUpperArm").y),
              0.1,
              "mm",
            ),
          );
          const apart: number = Math.abs(at("leftFoot").x - at("rightFoot").x);
          verdicts.push({
            name: "feet three half shoulder widths apart",
            passed: apart >= 3 * m.shoulderHalfWidth,
            detail: `${(apart * 1000).toFixed(1)} mm`,
          });
          break;
        }
      }
      out.push({
        name,
        times: TouchVerdicts.times(performance.end, 0.1, [
          [ready, "ready"],
          [relax, "relax"],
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
