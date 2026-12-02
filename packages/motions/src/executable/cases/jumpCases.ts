import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineGravity,
  AutoMovieEngineKinematics,
} from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanFoot, IAutoMovieMotionHumanPerformance, IAutoMoviePose, IAutoMovieResolvedBones, IAutoMovieVector3, AutoMovieHumanSide, AutoMovieHumanoidBone } from "@automovie/interface";

import { AutoMovieMotionHumanBody } from "../../body/AutoMovieMotionHumanBody";
import { AutoMovieMotionHumanChain } from "../../chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanPerformance } from "../../perform/AutoMovieMotionHumanPerformance";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { MotionBodies } from "../internal/MotionBodies";
import { FootSlip } from "./FootSlip";
import { prepareHumanFootSockets } from "../../posture/internal/humanFootSockets";

/*
 * Experiment E1 on the polygon man (`jump-e1-<body>` for the smallest, the
 * average and the tallest sweep bodies): the body walks at a normal pace and is
 * cut into a jump that lands 0.9 m ahead of where it is, at 21 shares across
 * one stride (from its second to its third left heel strike, 0.05 of the stride
 * apart). The middle cut is drawn every 0.1 s and at its events; the verdicts
 * hold over every cut, each measured from 0.3 s before its cut to the end, the
 * span the cut, the push, the flight and the landing lie in (the walking before
 * it is the walk captures'):
 *
 * - Every cut is legal, a stance foot being planted;
 * - The planted point of a foot, its lowest sole socket while within 1 cm of the
 *   floor, slides under 5 mm in both actions' plant windows (FootSlip,
 *   the rule the walk captures measure by);
 * - The velocity jump at the cut, the largest change of any bone's velocity
 *   across the cut, is at most 5 % of the largest bone speed within 0.5 s of
 *   it, each velocity the symmetric difference at the cut -/+ 1/240 s, naming
 *   the displayed channel (root translation or clinical angle) that changes
 *   most;
 * - Every displayed channel is continuous at the cut: within 0.5 degree, the root
 *   within 0.5 mm, from 1 microsecond before it to 1 after;
 * - The centre of mass in flight lies within 10 mm of the least-squares ballistic
 *   parabola with gravity fixed;
 * - After touchdown no heel, ball or toe sinks more than 10 mm under the floor;
 * - At take-off the reaching ankle is under the body, within 0.25 hip heights of
 *   the hips horizontally and at least 0.2 hip heights up.
 * Returns: The case.
 */
export function jumpCases(who: string): IMotionCaptureCase[] {
  const man = MotionBodies.population(who);
  const body: IAutoMovieMotionHumanBody = AutoMovieMotionHumanBody.create(
    man.body.skeleton,
    man.body.profile,
  );
  const l: number = body.measure.hipHeight;
  const goal: IAutoMovieVector3 = { x: 0, y: 0, z: 6 };
  function perform(
    chain: AutoMovieMotionHumanChain,
  ): IAutoMovieMotionHumanPerformance.IView {
    return new AutoMovieMotionHumanPerformance({
      seed: "jump",
      performers: [
        {
          subject: "a",
          body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" as const },
        },
      ],
      composition: chain.node,
    });
  }
  const walking: IAutoMovieMotionHumanPerformance.IView = perform(
    AutoMovieMotionHumanChain.subject("a").walk({ to: goal }),
  );
  const walk = walking.segments("a")[0]!;
  function ratio(name: string): number {
    return walk.motion.events.find((e) => e.name === name)!.ratio;
  }
  const s0: number = ratio("leftHeelStrike2");
  const s1: number = ratio("leftHeelStrike3");
  const model = AutoMovieEngineKinematics.resolveAutoMovieCenterOfMass(
    body.skeleton,
    body.profile,
  );
  // The body's readers, prepared once for every cut.
  const massAt: ReturnType<
    typeof AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassPlace
  > = AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassPlace(model);
  const soles: Record<
    AutoMovieHumanSide,
    ReturnType<typeof prepareHumanFootSockets>
  > = {
    left: prepareHumanFootSockets(body, "left"),
    right: prepareHumanFootSockets(body, "right"),
  };
  const walkingBones: ReturnType<typeof walking.bones> = walking.bones("a");
  let illegal: string[] = [];
  let slip: IJumpCasesSink = { value: 0, where: "none" };
  let jumpRatio: IJumpCasesSink = { value: 0, where: "none" };
  let pop: IJumpCasesSink = { value: 0, where: "none" };
  // A displayed pose's channels: the root translation and every clinical angle.
  function channels(pose: IAutoMoviePose): IChannel[] {
    const r: IAutoMovieVector3 = pose.root?.translation ?? { x: 0, y: 0, z: 0 };
    return [
      { name: "root.tx", value: r.x },
      { name: "root.ty", value: r.y },
      { name: "root.tz", value: r.z },
      ...pose.joints.flatMap((j): IChannel[] => [
        { name: `${j.bone}.flexion`, value: j.flexion ?? 0 },
        { name: `${j.bone}.abduction`, value: j.abduction ?? 0 },
        { name: `${j.bone}.twist`, value: j.twist ?? 0 },
      ]),
    ];
  }
  let flight: IJumpCasesSink = { value: 0, where: "none" };
  let sink: IJumpCasesSink = { value: 0, where: "none" };
  const tuck: string[] = [];
  let tuckOk: boolean = true;
  let drawn: IAutoMovieMotionHumanPerformance.IView | undefined;
  for (let k: number = 0; k <= 20; k++) {
    const cut: number = s0 + ((s1 - s0) * k) / 20;
    const at: number = walk.offset + cut * walk.motion.end;
    const hips: IAutoMovieVector3 = walkingBones(at)[
      AutoMovieEngineBoneIndex.hips
    ]!.worldPosition;
    let performance: IAutoMovieMotionHumanPerformance.IView;

    // Process boundary: a jump the law refuses at this k is recorded as illegal with its message, and the scan goes on to the next k.
    try {
      performance = perform(
        AutoMovieMotionHumanChain.subject("a")
          .walk({ to: goal })
          .until({ type: "share", ratio: cut })
          .jump({ to: { x: hips.x, y: 0, z: hips.z + 0.9 } }),
      );
    } catch (error) {
      illegal = [
        ...illegal,
        `k=${k}: ${(error as Error).message.slice(0, 120)}`,
      ];
      continue;
    }
    if (k === 10) drawn = performance;
    const segments = performance.segments("a");
    const leap = segments[1]!;
    function event(name: string): number {
      return (
        leap.offset +
        leap.motion.events.find((e) => e.name === name)!.ratio *
          leap.motion.end
      );
    }
    const takeoff: number = event("takeoff");
    const touchdown: number = event("touchdown");
    const end: number = performance.end;
    const bonesOf: ReturnType<typeof performance.bones> =
      performance.bones("a");
    const poseOf: ReturnType<typeof performance.pose> = performance.pose("a");
    function bones(t: number): IAutoMovieResolvedBones {
      return bonesOf(t);
    }

    // Slip: the planted point on the floor inside either action's plant window.
    const windows = segments.flatMap((seg) =>
      seg.motion.contacts
        .filter((c) => c.kind === "plant")
        .map((c) => ({
          part: c.part,
          start: Math.max(seg.entryTime, seg.offset + c.start * seg.motion.end),
          end: Math.min(seg.end, seg.offset + c.end * seg.motion.end),
        })),
    );
    // Where each window's planted point first stood, by the window's place.
    const anchored: FootSlip.Anchors[] = windows.map((): FootSlip.Anchors => ({}));
    for (
      let n: number = Math.floor((at - 0.3) * 120);
      n <= Math.ceil(end * 120);
      n++
    ) {
      const t: number = Math.min(end, n / 120);
      const map = bones(t);
      for (const side of ["left", "right"] as const) {
        const w: number = windows.findIndex(
          (x) => x.part === `${side}Foot` && t >= x.start && t < x.end,
        );
        const sole: IAutoMovieMotionHumanFoot.ISocket[] = soles[side](map);
        for (const { socket, point } of sole)
          if (t >= touchdown && -point.y > sink.value)
            sink = {
              value: -point.y,
              where: `k=${k} ${side} ${socket} t=${t.toFixed(3)} (${t < takeoff ? (t < at ? "walk" : "push-off") : "landing"})`,
            };
        const planted: IAutoMovieMotionHumanFoot.ISocket =
          FootSlip.contact(sole);
        if (w < 0 || planted.point.y > 0.01) continue;
        const d: number = FootSlip.drift(anchored[w]!, planted);
        if (d > slip.value)
          slip = {
            value: d,
            where: `k=${k} ${side} ${planted.socket} t=${t.toFixed(3)}`,
          };
      }
    }

    // Velocity jump at the cut against the window's peak bone speed.
    function velocity(t: number, h: number): (IAutoMovieVector3 | undefined)[] {
      const a = bones(t - h);
      const b = bones(t + h);
      const out: (IAutoMovieVector3 | undefined)[] = [];
      for (const r of a) {
        if (r === undefined) continue;
        const q: IAutoMovieVector3 =
          b[AutoMovieEngineBoneIndex[r.bone]]!.worldPosition;
        out[AutoMovieEngineBoneIndex[r.bone]] = {
          x: (q.x - r.worldPosition.x) / (2 * h),
          y: (q.y - r.worldPosition.y) / (2 * h),
          z: (q.z - r.worldPosition.z) / (2 * h),
        };
      }
      return out;
    }
    const h: number = 1 / 480;
    const before = velocity(at - 2 * h, h);
    const after = velocity(at + 2 * h, h);
    let change: number = 0;
    let jumped: string = "";
    for (const bone of Object.keys(
      AutoMovieEngineBoneIndex,
    ) as AutoMovieHumanoidBone[]) {
      const v: IAutoMovieVector3 | undefined =
        before[AutoMovieEngineBoneIndex[bone]];
      if (v === undefined) continue;
      const w: IAutoMovieVector3 = after[AutoMovieEngineBoneIndex[bone]]!;
      const c: number = Math.hypot(w.x - v.x, w.y - v.y, w.z - v.z);
      if (c > change) {
        change = c;
        jumped = `${bone} ${Math.hypot(v.x, v.y, v.z).toFixed(2)}->${Math.hypot(w.x, w.y, w.z).toFixed(2)} m/s`;
      }
    }
    // The displayed channel whose velocity changes most across the cut: the
    // root translation (m/s) and every clinical angle (deg/s), by symmetric
    // difference at the cut -/+ 1/240 s.
    function channel(cut: number): string {
      function rate(t: number): IChannel[] {
        const a: IChannel[] = channels(poseOf(t - h));
        const b: IChannel[] = channels(poseOf(t + h));
        return a.map(
          ({ name, value }: IChannel, i: number): IChannel => ({
            name,
            value: ((b[i]?.value ?? 0) - value) / (2 * h),
          }),
        );
      }
      const v0 = rate(cut - 2 * h);
      const v1 = rate(cut + 2 * h);
      let best: number = -1;
      let score: number = -1;
      v0.forEach(({ name, value }: IChannel, i: number): void => {
        // Metres against degrees: 1 m/s weighs as 100 deg/s, a 1 m segment's turn.
        const d: number =
          Math.abs((v1[i]?.value ?? 0) - value) *
          (name.startsWith("root.t") ? 100 : 1);
        if (d <= score) return;
        best = i;
        score = d;
      });
      const worst: IChannel = v0[best]!;
      const unit: string = worst.name.startsWith("root.t") ? "m/s" : "deg/s";
      return `channel ${worst.name} ${worst.value.toFixed(2)}->${(v1[best]?.value ?? 0).toFixed(2)} ${unit}`;
    }
    let peak: number = 0;
    for (
      let t: number = Math.max(h, at - 0.5);
      t <= Math.min(end - h, at + 0.5);
      t += 1 / 60
    )
      for (const v of velocity(t, h))
        if (v !== undefined) peak = Math.max(peak, Math.hypot(v.x, v.y, v.z));
    if (change / peak > jumpRatio.value)
      jumpRatio = {
        value: change / peak,
        where: `k=${k} ${jumped}, peak ${peak.toFixed(2)} m/s; ${channel(at)}`,
      };

    // Continuity of every displayed channel at the cut itself.
    const before0 = channels(poseOf(at - 1e-6));
    const after0 = channels(poseOf(at + 1e-6));
    for (const [i, { name: key, value: x }] of before0.entries()) {
      const d: number = Math.abs((after0[i]?.value ?? 0) - x);
      const scaled: number = key.startsWith("root.t") ? d * 1000 : d;
      if (scaled > pop.value)
        pop = {
          value: scaled,
          where: `k=${k} ${key} ${x.toFixed(key.startsWith("root.t") ? 4 : 2)}->${(after0[i]?.value ?? 0).toFixed(key.startsWith("root.t") ? 4 : 2)}`,
        };
    }

    // Flight: least-squares parabola with gravity fixed.
    const samples: IFitValueS[] = [];
    for (
      let t: number = takeoff + 1 / 240;
      t < touchdown - 1 / 240;
      t += 1 / 120
    )
      samples.push({ time: t - takeoff, p: massAt(bones(t)) });
    function fit(value: (s: IFitValueS) => number): (t: number) => number {
      const n: number = samples.length;
      const st: number = samples.reduce((a, s) => a + s.time, 0);
      const stt: number = samples.reduce((a, s) => a + s.time * s.time, 0);
      const sv: number = samples.reduce((a, s) => a + value(s), 0);
      const stv: number = samples.reduce((a, s) => a + s.time * value(s), 0);
      const slope: number = (n * stv - st * sv) / (n * stt - st * st);
      const intercept: number = (sv - slope * st) / n;
      return (t: number): number => intercept + slope * t;
    }
    if (samples.length >= 3) {
      const fx = fit((s) => s.p.x);
      const fz = fit((s) => s.p.z);
      const fy = fit(
        (s) =>
          s.p.y + 0.5 * AutoMovieEngineGravity.STANDARD * s.time * s.time,
      );
      for (const s of samples) {
        const e: number = Math.hypot(
          s.p.x - fx(s.time),
          s.p.y -
            (fy(s.time) -
              0.5 * AutoMovieEngineGravity.STANDARD * s.time * s.time),
          s.p.z - fz(s.time),
        );
        if (e > flight.value)
          flight = {
            value: e,
            where: `k=${k} t=${(s.time + takeoff).toFixed(3)}`,
          };
      }
    }

    // The reaching leg under the body at take-off.
    const map = bones(takeoff);
    const hipsAt: IAutoMovieVector3 =
      map[AutoMovieEngineBoneIndex.hips]!.worldPosition;
    const takeoffSide: string = leap.motion.contacts[0]!.part.startsWith("left")
      ? "left"
      : "right";
    const reach: IAutoMovieVector3 =
      map[
        AutoMovieEngineBoneIndex[
          takeoffSide === "left" ? "rightFoot" : "leftFoot"
        ]
      ]!.worldPosition;
    const horizontal: number = Math.hypot(
      reach.x - hipsAt.x,
      reach.z - hipsAt.z,
    );
    if (horizontal > 0.25 * l || reach.y < 0.2 * l) {
      tuckOk = false;
      tuck.push(
        `k=${k} ${(horizontal / l).toFixed(2)} l away, ${(reach.y / l).toFixed(2)} l up`,
      );
    }
  }
  if (drawn === undefined)
    throw new Error(`The middle cut of E1 failed: ${illegal.join("; ")}`);
  const leap = drawn.segments("a")[1]!;
  const named = leap.motion.events.map((e) => ({
    time: leap.offset + e.ratio * leap.motion.end,
    label: e.name,
  }));
  const grid = Array.from(
    { length: Math.floor(drawn.end / 0.1) + 1 },
    (_, n: number) => ({
      time: n * 0.1,
      label: `${(n * 0.1).toFixed(1)} s`,
    }),
  ).filter((g) => g.time >= leap.entryTime - 0.6);
  const performance: IAutoMovieMotionHumanPerformance.IView = drawn;
  return [
    {
      name: `jump-e1-${who}`,
      times: [
        ...grid,
        ...named,
        { time: leap.entryTime, label: "cut" },
      ].sort((a, b) => a.time - b.time),
      performers: [
        {
          id: "a",
          body: man.body,
          pose: performance.pose("a"),
        },
      ],
      verdicts: [
        {
          name: "every cut across the stride is legal",
          passed: illegal.length === 0,
          detail: illegal.join("; ") || "21 of 21",
        },
        {
          name: "contact points on the floor slide under 5 mm",
          passed: slip.value <= 0.005,
          detail: `max ${(slip.value * 1000).toFixed(2)} mm at ${slip.where}`,
        },
        {
          name: "velocity jump at the cut within 5 % of the window peak",
          passed: jumpRatio.value <= 0.05,
          detail: `max ${(jumpRatio.value * 100).toFixed(2)} % at ${jumpRatio.where}`,
        },
        {
          name: "every displayed channel is continuous at the cut, under 0.5 degree or 0.5 mm",
          passed: pop.value <= 0.5,
          detail: `max ${pop.value.toFixed(2)} (degrees, root millimetres) at ${pop.where}`,
        },
        {
          name: "flight within 10 mm of a ballistic parabola",
          passed: flight.value <= 0.01,
          detail: `max ${(flight.value * 1000).toFixed(2)} mm at ${flight.where}`,
        },
        {
          name: "landing sinks at most 10 mm",
          passed: sink.value <= 0.01,
          detail: `max ${(sink.value * 1000).toFixed(2)} mm at ${sink.where}`,
        },
        {
          name: "the reaching leg is under the body at take-off",
          passed: tuckOk,
          detail: tuck.join("; ") || "all 21",
        },
      ],
    },
  ];
}

/*
 * The record of `IFitValueS`'s site.
 */
type IFitValueS = { time: number; p: IAutoMovieVector3 };

/*
 * The record of `IJumpCasesSink`'s site.
 */
type IJumpCasesSink = { value: number; where: string };

/*
 * A displayed channel of a pose: the root translation or a clinical angle.
 */
interface IChannel {
  name: string;
  value: number;
}
