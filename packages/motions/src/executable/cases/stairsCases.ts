import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanClimbStairs,
  IAutoMovieMotionHumanClimbStairsFlight,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../chain/AutoMovieMotionHumanChain";
import { prepareHumanFootSockets } from "../../internal/foot-support/prepareHumanFootSockets";
import { standFootprints } from "../../internal/foot-support/standFootprints";
import { prepareHumanFrameLocal } from "../../internal/reference-frames/prepareHumanFrameLocal";
import {
  prepareClimbStairsFlightFlight,
} from "../../internal/stair-contact/prepareClimbStairsFlightFlight";
import {
  prepareClimbStairsFlightSurface,
} from "../../internal/stair-contact/prepareClimbStairsFlightSurface";
import { AutoMovieMotionHumanTerrain } from "../../terrain/AutoMovieMotionHumanTerrain";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { FamilyCaseKit } from "./FamilyCaseKit";
import { everydayVerdicts } from "./internal/everydayVerdicts";
import { stairsCaseBoxes } from "./internal/stairsCaseBoxes";

/*
 * Capture cases of the stairs family: a four-tread flight of 170 mm risers and
 * 280 mm treads (2010 ADA 504.2), climbed up step over step, down step over
 * step, and up step by step, each from quiet standing before the first nosing.
 *
 * Every case reports foot slip at most 5 mm and no range-of-motion overshoot.
 * Beyond that, on the displayed sole sockets (heel, ball, toe) against the
 * flight's surface:
 *
 * - Every swinging foot's sockets clear each nosing line they pass over by at
 *   least 20 mm (the issue's provisional toe clearance);
 * - No socket ever lies more than 10 mm under the floor, a tread or a riser's top
 *   (decision 11);
 * - A planted foot's lowest socket stays within 5 mm of the surface under it.
 * Parameter bodies: The sweep bodies; `m-average` when absent.
 * Returns: The cases.
 */
export function* stairsCases(
  bodies: readonly string[] = ["m-average"],
): Iterable<IMotionCaptureCase> {
  const out: IMotionCaptureCase[] = [];
  for (const id of bodies) {
    const who: FamilyCaseKit.IBody = FamilyCaseKit.body(id);
    const suffix: string = bodies.length === 1 ? "" : `-${id}`;
    const flights: [string, IAutoMovieMotionHumanClimbStairs.IParams][] = [
      ["up", { count: 4, direction: "up" }],
      ["down", { count: 4, direction: "down" }],
      ["up-step-by-step", { count: 4, direction: "up", pattern: "stepByStep" }],
    ];
    for (const [label, params] of flights) {
      const name: string = `stairs-${label}${suffix}`;
      // Process boundary: a flight that throws is reported as that flight's
      // refusal, and the remaining flights still run.
      try {
        const performance: IAutoMovieMotionHumanPerformance.IView =
          FamilyCaseKit.perform(
            "stairs",
            [{ subject: "a", body: who.body }],
            AutoMovieMotionHumanChain.subject("a").play({
              name: "climbStairs",
              template: AutoMovieMotionHumanTerrain.climbStairs,
              params,
            }).node,
          );
        const segment = performance.segments("a")[0]!;
        // The flight the climb planned on: its nosing distance is the default
        // the plan reports when the parameters give none.
        const start: number = Number(
          segment.motion.defaults.find(
            (use: IAutoMovieMotionHumanDefault.IUse): boolean =>
              use.key === "stairs.start",
          )?.value ?? 0,
        );
        // The settled standing the climb reads its flight from: the entry's
        // feet set flat, as `standFootprints` gives the template.
        const flight: IAutoMovieMotionHumanClimbStairsFlight.IFlight =
          prepareClimbStairsFlightFlight(who.body)(
            standFootprints(segment.context).standing,
            params,
            start,
          );
        function planted(side: AutoMovieHumanSide, t: number): boolean {
          return segment.motion.contacts.some(
            (c) =>
              c.part === `${side}Foot` &&
              c.kind === "plant" &&
              t >= segment.offset + c.start * segment.motion.end &&
              t < segment.offset + c.end * segment.motion.end,
          );
        }
        const edges: number[] = Array.from(
          { length: flight.count },
          (_, i: number): number => flight.first + i * flight.tread,
        );
        const surfaceAt: ReturnType<typeof prepareClimbStairsFlightSurface> =
          prepareClimbStairsFlightSurface(flight);
        const toLocal: ReturnType<typeof prepareHumanFrameLocal> =
          prepareHumanFrameLocal(flight.frame);
        const bonesOf: ReturnType<typeof performance.bones> =
          performance.bones("a");
        const soles: Record<
          AutoMovieHumanSide,
          ReturnType<typeof prepareHumanFootSockets>
        > = {
          left: prepareHumanFootSockets(who.body, "left"),
          right: prepareHumanFootSockets(who.body, "right"),
        };
        let nosing: IStairsCasesStance = {
          value: Infinity,
          where: "none",
        };
        let under: IStairsCasesStance = {
          value: Infinity,
          where: "none",
        };
        let stance: IStairsCasesStance = {
          value: 0,
          where: "none",
        };
        for (let t: number = 0; t <= performance.end + 1e-9; t += 1 / 24) {
          const bones = bonesOf(t);
          for (const side of ["left", "right"] as const) {
            const sockets = soles[side](bones);
            const gaps = sockets.map((s) => {
              const local: IAutoMovieVector3 = toLocal(s.point);
              return {
                socket: s.socket,
                y: s.point.y,
                z: local.z,
                gap: s.point.y - surfaceAt(local.z),
              };
            });
            for (const g of gaps)
              if (g.gap < under.value)
                under = {
                  value: g.gap,
                  where: `${side} ${g.socket} at ${t.toFixed(2)} s`,
                };
            if (planted(side, t)) {
              const low: number = Math.min(...gaps.map((g) => g.gap));
              if (Math.abs(low) > stance.value)
                stance = {
                  value: Math.abs(low),
                  where: `${side} at ${t.toFixed(2)} s`,
                };
            } else
              for (const g of gaps)
                for (const edge of edges)
                  if (Math.abs(g.z - edge) <= 0.02) {
                    const top: number = Math.max(
                      surfaceAt(edge - 0.001),
                      surfaceAt(edge + 0.001),
                    );
                    const clear: number = g.y - top;
                    if (clear < nosing.value)
                      nosing = {
                        value: clear,
                        where: `${side} ${g.socket} at ${t.toFixed(2)} s`,
                      };
                  }
          }
        }
        const verdicts: IMotionCaptureCase.IVerdict[] = [
          ...everydayVerdicts.standard(performance, "a", who.body),
          {
            name: "swing sole clears every nosing by 20 mm",
            passed: nosing.value >= 0.02,
            detail: `${(nosing.value * 1000).toFixed(1)} mm, worst ${nosing.where}`,
          },
          {
            name: "no sole socket under the flight by more than 10 mm",
            passed: under.value >= -0.01,
            detail: `${(under.value * 1000).toFixed(1)} mm, worst ${under.where}`,
          },
          {
            name: "planted foot on its surface within 5 mm",
            passed: stance.value <= 0.005,
            detail: `${(stance.value * 1000).toFixed(1)} mm, worst ${stance.where}`,
          },
        ];
        out.push({
          name,
          times: FamilyCaseKit.times(performance, 0.25, [
            [FamilyCaseKit.event(performance, "treadContact1"), "treadContact1"],
            [FamilyCaseKit.event(performance, "arrived"), "arrived"],
          ]),
          performers: [FamilyCaseKit.figure(performance, who.man)],
          boxes: stairsCaseBoxes(flight),
          verdicts,
        });
      } catch (error) {
        out.push(FamilyCaseKit.refused(name, error));
      }
    }
    // Release this body's performances before the next body is built.
    yield* out.splice(0);
  }
  yield* out;
}

/*
 * The record of `IStairsCasesStance`'s site.
 */
type IStairsCasesStance = { value: number; where: string };
