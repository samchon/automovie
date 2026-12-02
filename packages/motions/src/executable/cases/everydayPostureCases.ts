import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSeated,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../chain/AutoMovieMotionHumanChain";
import { seated } from "../../everyday/internal/seated";
import { HumanHand } from "../../posture/internal/HumanHand";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { everydayCaseKit } from "./internal/everydayCaseKit";
import { everydayPostureCaseObstacle } from "./internal/everydayPostureCaseObstacle";
import { everydayVerdicts } from "./internal/everydayVerdicts";
import { prepareReadHumanFoot } from "../../posture/internal/readHumanFoot";

/*
 * The seat, bend and step cases of `everydayCases` (`everyday-seat`,
 * `everyday-bend` and `everyday-step`), with the verdicts `everydayCases`
 * lists.
 * Parameter c: The body's case context.
 * Parameter wants: Whether a family is wanted.
 * Returns: The cases.
 */
export function everydayPostureCases(
  c: everydayCaseKit.IContext,
  wants: (name: string) => boolean,
): IMotionCaptureCase[] {
  const { man, body, suffix } = c;
  const out: IMotionCaptureCase[] = [];
  const within = everydayVerdicts.within;
  const { figure, event } = everydayCaseKit;
  function one(
    chain: AutoMovieMotionHumanChain,
    props: readonly IAutoMovieMotionHumanProp[] = [],
  ): IAutoMovieMotionHumanPerformance.IView {
    return everydayCaseKit.one(c, chain, props);
  }
  if (wants("seat")) {
    const seat: IAutoMovieMotionHumanSeated.ISeat = {
      at: {
        x: 0,
        y: seated.popliteal(body),
        z: body.rest[AutoMovieEngineBoneIndex.leftFoot]!.z - 0.1,
      },
      yaw: 0,
      depth: 0.45,
    };
    const performance: IAutoMovieMotionHumanPerformance.IView = one(
      AutoMovieMotionHumanChain.subject("a")
        .sit({ seat, hold: 0.5 })
        .shift({ by: 0.12 })
        .rise(),
    );
    const [sit, shift, rise] = performance.segments("a");
    const contact: number = event(performance, "a", 0, "seatContact");
    const seatOff: number = event(performance, "a", 2, "seatOff");
    const bonesOf: ReturnType<typeof performance.bones> =
      performance.bones("a");
    const seatPlace: ReturnType<
      typeof AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace
    > = AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
      body.surfaces.sockets.seat,
    );
    const seatBone: number =
      AutoMovieEngineBoneIndex[body.surfaces.sockets.seat.bone];
    function socket(t: number): IAutoMovieVector3 {
      return seatPlace(bonesOf(t)[seatBone]!).point;
    }
    function thighs(t: number): number {
      const b = bonesOf(t);
      let low: number = Infinity;
      for (const side of ["left", "right"] as const) {
        const along: ReturnType<typeof AutoMovieEngineVector3.prepareLerp> =
          AutoMovieEngineVector3.prepareLerp(
            b[AutoMovieEngineBoneIndex[`${side}UpperLeg`]]!.worldPosition,
            b[AutoMovieEngineBoneIndex[`${side}LowerLeg`]]!.worldPosition,
          );
        for (let k: number = 0; k <= 20; k++) {
          const p: IAutoMovieVector3 = along(k / 20);
          if (p.z <= seat.at.z && p.z >= seat.at.z - seat.depth!)
            low = Math.min(low, p.y - body.measure.thighRadius - seat.at.y);
        }
      }
      return low;
    }
    const margin: number = everydayVerdicts.prepareStability(
      performance,
      "a",
      body,
    )(seatOff);
    out.push({
      name: `everyday-seat${suffix}`,
      times: [
        { time: 0, label: "standing" },
        { time: contact / 2, label: "lowering" },
        { time: contact, label: "seat contact" },
        { time: sit!.end, label: "seated" },
        { time: (shift!.entryTime + shift!.end) / 2, label: "shifting" },
        { time: seatOff, label: "seat off" },
        {
          time: event(performance, "a", 2, "standing"),
          label: "standing",
        },
        { time: rise!.end, label: "end" },
      ],
      performers: [figure(performance, "a", man)],
      boxes: [
        {
          centre: {
            x: seat.at.x + 0.1,
            y: seat.at.y / 2,
            z: seat.at.z - 0.225,
          },
          half: { x: 0.45, y: seat.at.y / 2, z: 0.225 },
          color: 0x9a7b55,
        },
      ],
      verdicts: [
        within(
          "seated body on the seat at contact",
          Math.abs(Math.min(socket(contact).y - seat.at.y, thighs(contact))),
          0.015,
          "mm",
        ),
        within(
          "seated body on the seat while seated",
          Math.abs(Math.min(socket(sit!.end).y - seat.at.y, thighs(sit!.end))),
          0.015,
          "mm",
        ),
        within(
          "thighs not inside the seat",
          // Thighs never over the seat are no seated thighs: an unread
          // reading fails rather than passing as zero.
          thighs(sit!.end) === Infinity
            ? Infinity
            : Math.max(0, -thighs(sit!.end)),
          0.01,
          "mm",
        ),
        {
          name: "extrapolated centre of mass over the feet at seat-off",
          passed: margin >= 0,
          detail: `${(margin * 1000).toFixed(1)} mm margin`,
        },
        ...everydayVerdicts.standard(performance, "a", body),
      ],
    });
  }

  if (wants("bend")) {
    const strategies = ["stoop", "semiSquat", "squat"] as const;
    const points: Record<"stoop" | "semiSquat" | "squat", IAutoMovieVector3> = {
      stoop: {
        x: -0.15,
        y: body.measure.ankleHeight + 0.6 * body.measure.shank,
        z: 0.45,
      },
      semiSquat: {
        x: -0.15,
        y: body.measure.ankleHeight + 0.2 * body.measure.shank,
        z: 0.3,
      },
      squat: { x: -0.15, y: 0, z: 0.3 },
    };
    let chain: AutoMovieMotionHumanChain =
      AutoMovieMotionHumanChain.subject("a");
    for (const strategy of strategies)
      chain = chain.bend({
        target: { kind: "point", at: points[strategy], frame: "world" },
        strategy,
      });
    const performance: IAutoMovieMotionHumanPerformance.IView = one(chain);
    const verdicts: IMotionCaptureCase.IVerdict[] = everydayVerdicts.standard(
      performance,
      "a",
      body,
    );
    const palm: ReturnType<typeof HumanHand.prepareFrame> =
      HumanHand.prepareFrame(body, "right", "palm", "flat");
    const bonesOf: ReturnType<typeof performance.bones> =
      performance.bones("a");
    const stability: ReturnType<typeof everydayVerdicts.prepareStability> =
      everydayVerdicts.prepareStability(performance, "a", body);
    strategies.forEach((strategy, i: number): void => {
      const t: number = event(performance, "a", i, "deepest");
      verdicts.push(
        within(
          `${strategy} palm at the point`,
          AutoMovieEngineVector3.length(
            AutoMovieEngineVector3.subtract(
              palm(bonesOf(t)).point,
              points[strategy],
            ),
          ),
          0.015,
          "mm",
        ),
      );
      const margin: number = stability(t);
      verdicts.push({
        name: `${strategy} balanced over the feet`,
        passed: margin >= 0,
        detail: `${(margin * 1000).toFixed(1)} mm margin`,
      });
    });
    out.push({
      name: `everyday-bend${suffix}`,
      times: strategies.map((strategy, i: number) => ({
        time: event(performance, "a", i, "deepest"),
        label: strategy,
      })),
      performers: [figure(performance, "a", man)],
      targets: strategies.map((strategy) => ({
        at: points[strategy],
        radius: 0.03,
        color: 0xd04040,
      })),
      verdicts,
    });
  }

  if (wants("step")) {
    const box = { at: { x: 0, y: 0, z: 0.35 }, height: 0.3, depth: 0.25 };
    const performance: IAutoMovieMotionHumanPerformance.IView = one(
      AutoMovieMotionHumanChain.subject("a").stepOver({ obstacle: "box" }),
      [everydayPostureCaseObstacle(box)],
    );
    const crossing = performance.segments("a")[0]!;
    const readFoot: ReturnType<typeof prepareReadHumanFoot> =
      prepareReadHumanFoot(body);
    const bonesOf: ReturnType<typeof performance.bones> =
      performance.bones("a");
    let clearance: number = Infinity;
    for (let t: number = 0; t <= performance.end + 1e-9; t += 1 / 96)
      for (const p of readFoot(bonesOf(t)).base())
        if (p.z > box.at.z && p.z < box.at.z + box.depth)
          clearance = Math.min(clearance, p.y - box.height);
    out.push({
      name: `everyday-step${suffix}`,
      times: [0, 0.2, 0.3, 0.4, 0.5, 0.7, 0.8, 0.9, 1].map((u: number) => ({
        time: crossing.offset + u * (crossing.end - crossing.offset),
        label: `${Math.round(u * 100)} %`,
      })),
      performers: [figure(performance, "a", man)],
      boxes: [
        {
          centre: { x: 0, y: box.height / 2, z: box.at.z + box.depth / 2 },
          half: { x: 0.4, y: box.height / 2, z: box.depth / 2 },
          color: 0x9a7b55,
        },
      ],
      verdicts: [
        {
          name: "sole clearance over the box",
          // A sole never over the box did not step over it.
          passed: clearance < Infinity && clearance >= 0.05,
          detail:
            clearance === Infinity
              ? "no sole over the box"
              : `${(clearance * 1000).toFixed(1)} mm (at least 50 mm)`,
        },
        ...everydayVerdicts.standard(performance, "a", body),
      ],
    });
  }
  return out;
}
