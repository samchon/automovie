import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieMotionHumanSit,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanEveryday } from "../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanSeatedTransitions } from "../../templates/everyday/tasks/AutoMovieMotionHumanSeatedTransitions";
import { AutoMovieMotionHumanStandingTransitions } from "../../templates/everyday/tasks/AutoMovieMotionHumanStandingTransitions";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { FamilyCaseKit } from "./FamilyCaseKit";
import { need } from "./feature/need";
import type { IPlacedSeat } from "./internal/IPlacedSeat";
import { everydayCaseKit } from "./internal/everydayCaseKit";
import { everydayVerdicts } from "./internal/everydayVerdicts";
import { placeSeatedSweepChair } from "./internal/placeSeatedSweepChair";
import { rigidCaptureProp } from "./internal/rigidCaptureProp";
import { seatedAnkleCrossVerdicts } from "./internal/seatedAnkleCrossVerdicts";
import { requireValue } from "./requireValue";

export namespace everydayActionCases {
  export interface IStage {
    takeAKnee?: AutoMovieMotionHumanStandingTransitions.IKneel;
    kneelBriefly?: AutoMovieMotionHumanStandingTransitions.IKneel;
    kneelSit?: Omit<AutoMovieMotionHumanStandingTransitions.IKneel, "kind">;
    squatSit?: AutoMovieMotionHumanStandingTransitions.ISquat;
    braceForImpact?: Omit<Parameters<typeof AutoMovieMotionHumanEveryday.brace>[0], "kind">;
    sit?: Omit<Parameters<typeof AutoMovieMotionHumanEveryday.sit>[0], "seat">;
    chair?: placeSeatedSweepChair.IInput;
    crossAnkle?: Omit<Parameters<typeof AutoMovieMotionHumanSeatedTransitions.crossAnkleOverKnee>[0], "side" | "hold">;
  }
}

/*
 * The everyday actions no other case plays, each with the standard everyday
 * verdicts (foot slip in plant windows and range of motion) and the goal its
 * law names where it names one.
 */
export function everydayActionCases(
  c: everydayCaseKit.IContext,
  wants: (name: string) => boolean,
  stage: everydayActionCases.IStage = {},
): IMotionCaptureCase[] {
  const out: IMotionCaptureCase[] = [];
  if (wants("stance")) stance(c, out);
  if (wants("kneel")) kneel(c, out, stage);
  if (wants("seated")) seated(c, out, stage);
  return out;
}

const FACING_FORWARD: IAutoMovieQuaternion = {
  x: Math.SQRT1_2,
  y: 0,
  z: 0,
  w: Math.SQRT1_2,
};

function entryJoints(c: everydayCaseKit.IContext, name: string) {
  const rehearsal = everydayCaseKit.one(
    c,
    `${name}-entry`,
    AutoMovieMotionHumanChain.subject("a"),
    [],
    {
      frames: [
        { type: "joint", performer: "a", path: ["rightUpperArm"] },
        { type: "joint", performer: "a", path: ["leftFoot"] },
      ],
    },
  );
  const sample = requireValue(rehearsal.reader.read({ filmSecond: rehearsal.reader.interval.start }));
  const frames = sample.performers.find((row) => row.id === "a")?.frames ?? [];
  const shoulder = frames.find((row) => row.path[0] === "rightUpperArm")?.world.translation;
  const leftFoot = frames.find((row) => row.path[0] === "leftFoot")?.world.translation;
  if (shoulder === undefined || leftFoot === undefined)
    throw new Error("Missing entry shoulder or foot joint.");
  return { shoulder, leftFoot };
}

/* Point, swipe, tilt the head, shift the weight and lean on a wall. */
function stance(c: everydayCaseKit.IContext, out: IMotionCaptureCase[]): void {
  const { measure: m, suffix, location } = c;
  const name: string = `everyday-stance${suffix}`;
  const by: number = 0.05;
  let pointed: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  let wall: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const prepared = FamilyCaseKit.attempt(out, name, () => {
    const { shoulder, leftFoot } = entryJoints(c, name);
    pointed = { x: shoulder.x, y: shoulder.y - 0.15, z: shoulder.z + 1 };
    const yaw: number = Math.PI / 12;
    const pitch: number = (-75 * Math.PI) / 360;
    const screen = rigidCaptureProp(
      {
        id: "screen",
        location,
        fixed: true,
        frame: {
          position: { x: -0.15, y: 0.75 * m.stature, z: 0.35 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
        points: {},
      },
      "kiosk-screen",
      { mass: 0, centerOfMass: null, restitution: 0 },
      [],
      [
        {
          id: "glass",
          kind: "surface",
          frame: {
            translation: { x: 0, y: 0, z: 0 },
            rotation: AutoMovieGeometryQuaternion.multiply(
              { x: 0, y: Math.sin(yaw), z: 0, w: Math.cos(yaw) },
              { x: Math.sin(pitch), y: 0, z: 0, w: Math.cos(pitch) },
            ),
            scale: { x: 1, y: 1, z: 1 },
          },
          extent: null,
          width: 0.18,
          depth: 0.12,
        },
      ],
    );
    wall = { x: 0, y: m.shoulderHeight - 0.12, z: leftFoot.z - m.hand - 0.05 };
    return everydayCaseKit.one(
      c,
      name,
      AutoMovieMotionHumanChain.subject("a")
        .play({
          id: "pointAt",
          location,
          ...AutoMovieMotionHumanEveryday.pointAt({
            side: "right",
            target: {
              type: "world",
              transform: {
                position: pointed,
                rotation: { x: 0, y: 0, z: 0, w: 1 },
              },
            },
            approach: 0.75,
            recovery: 0.75,
          }),
        })
        .play({
          id: "swipeTouchscreen",
          location,
          ...AutoMovieMotionHumanEveryday.swipeTouchscreen({
            hand: "right",
            prop: "screen",
            screen: "glass",
            from: 0.04 / 0.18,
            to: -0.04 / 0.18,
            approach: 0.5,
            duration: 0.4,
            withdraw: 0.5,
          }),
        })
        .play({
          id: "headTilt",
          location,
          ...AutoMovieMotionHumanEveryday.headTilt({ degrees: 15, duration: 1.2 }),
        })
        .play({
          id: "shiftStandingWeight",
          location,
          ...AutoMovieMotionHumanEveryday.shiftStandingWeight({
            by,
            duration: 0.8,
            hold: 0.6,
            returnDuration: 0.8,
          }),
        })
        .play({
          id: "leanOn",
          location,
          ...AutoMovieMotionHumanEveryday.leanOn({
            effector: { type: "back" },
            target: {
              type: "world",
              transform: { position: wall, rotation: FACING_FORWARD },
            },
            angle: 8,
            approach: 0.8,
            hold: 1.2,
            recovery: 0.8,
          }),
        }),
      [screen],
      {
        shapes: ["a"],
        keypoints: ["a"],
        polygon: ["a"],
        frames: [{ type: "joint", performer: "a", path: ["hips"] }],
      },
    );
  });
  if (prepared === null) return;
  const { motion, reader, bodies, warnings } = prepared;
  const actions = reader.actions.filter((row) => row.performer === "a");
  const shift = actions.find((row) => row.action === "shiftStandingWeight");
  if (shift === undefined) throw new Error("Missing shiftStandingWeight action.");
  const shiftedAt = everydayCaseKit.event(reader, "a", "shifted", "shiftStandingWeight");
  const hipsX = (filmSecond: number): number => {
    const sample = requireValue(reader.read({ filmSecond }));
    const frame = sample.performers.find((row) => row.id === "a")?.frames[0];
    if (frame === undefined) throw new Error(`Missing hips frame at ${filmSecond} s.`);
    return frame.world.translation.x;
  };
  const shifted = hipsX(shiftedAt) - hipsX(shift.interval.start);
  out.push(FamilyCaseKit.figures(c.compiler, reader, bodies, {
    name,
    times: FamilyCaseKit.times(
      reader.interval,
      0.2,
      actions.flatMap((row) => [
        [row.interval.start, `${row.action} start`] satisfies [number, string],
        ...row.events.map(
          (e): [number, string] => [e.filmSecond, `${row.action} ${e.name}`],
        ),
      ]),
    ),
    targets: [
      { at: pointed, radius: 0.03, color: 0xd04040 },
      { at: wall, radius: 0.03, color: 0x4060d0 },
    ],
    verdicts: [
      {
        name: "the weight shift moves the hips by its distance within 5 mm",
        passed: Math.abs(shifted - by) <= 0.005,
        detail: `${(shifted * 1000).toFixed(1)} mm against ${by * 1000} mm`,
      },
      ...everydayVerdicts.standard({ motion, reader }, "a"),
    ],
    diagnostics: warnings,
  }));
}

/* Take a knee, kneel briefly, kneel-sit, squat-sit and brace for impact. */
function kneel(
  c: everydayCaseKit.IContext,
  out: IMotionCaptureCase[],
  stage: everydayActionCases.IStage,
): void {
  const { suffix, location } = c;
  const rows = [
    [
      "takeAKnee",
      () => AutoMovieMotionHumanChain.subject("a").play({
        id: "takeAKnee",
        location,
        ...AutoMovieMotionHumanStandingTransitions.takeAKnee(
          need(stage.takeAKnee, "takeAKnee needs authored kneel side, step, lower, settle and posture."),
        ),
      }),
    ],
    [
      "kneelBriefly",
      () => AutoMovieMotionHumanChain.subject("a").play({
        id: "kneelBriefly",
        location,
        ...AutoMovieMotionHumanStandingTransitions.kneelBriefly(
          need(stage.kneelBriefly, "kneelBriefly needs authored kneel side, step, lower, settle and posture."),
        ),
      }),
    ],
    [
      "kneelSit",
      () => AutoMovieMotionHumanChain.subject("a").play({
        id: "kneelSit",
        location,
        ...AutoMovieMotionHumanStandingTransitions.kneelSit(
          need(stage.kneelSit, "kneelSit needs authored kneel side, step, lower, settle and posture."),
        ),
      }),
    ],
    [
      "squatSit",
      () => AutoMovieMotionHumanChain.subject("a").play({
        id: "squatSit",
        location,
        ...AutoMovieMotionHumanStandingTransitions.squatSit(
          need(stage.squatSit, "squatSit needs authored knee degrees, pitch, descend and ascend durations."),
        ),
      }),
    ],
    [
      "braceForImpact",
      () => AutoMovieMotionHumanChain.subject("a").play({
        id: "braceForImpact",
        location,
        ...AutoMovieMotionHumanStandingTransitions.braceForImpact(
          need(stage.braceForImpact, "braceForImpact needs authored target, prepare and hold durations."),
        ),
      }),
    ],
  ] as const;
  for (const [row, build] of rows) {
    const name: string = `everyday-kneel-${row}${suffix}`;
    const prepared = FamilyCaseKit.attempt(out, name, () => everydayCaseKit.one(c, name, build()));
    if (prepared === null) continue;
    const { motion, reader, bodies, warnings } = prepared;
    const action = reader.actions.find((item) => item.performer === "a");
    out.push(FamilyCaseKit.figures(c.compiler, reader, bodies, {
      name,
      times: FamilyCaseKit.times(
        reader.interval,
        0.2,
        (action?.events ?? []).map((e): [number, string] => [e.filmSecond, e.name]),
      ),
      verdicts: everydayVerdicts.standard({ motion, reader }, "a"),
      diagnostics: warnings,
    }));
  }
}

/* Mount a bar stool; sit on a chair, cross an ankle over the other knee and bounce a heel. */
function seated(
  c: everydayCaseKit.IContext,
  out: IMotionCaptureCase[],
  stage: everydayActionCases.IStage,
): void {
  const { measure: m, suffix, location } = c;
  const popliteal: number = m.ankleHeight + m.shank - m.thighRadius;
  for (const seat of ["stool", "chair"] as const) {
    const name: string = `everyday-seated-${seat}${suffix}`;
    const prepared = FamilyCaseKit.attempt(out, name, () => {
      const { leftFoot } = entryJoints(c, name);
      const behind = leftFoot.z - 0.1;
      const sitTiming = need(stage.sit, "Seated cases need authored sit descent, forward, settle and hold durations.");
      if (seat === "stool") {
        const stool: IAutoMovieMotionHumanSit.IParams["seat"] = {
          at: { x: 0, y: 1.3 * popliteal, z: behind },
          yaw: 0,
          depth: 0.35,
        };
        return everydayCaseKit.one(
          c,
          name,
          AutoMovieMotionHumanChain.subject("a").play({
            id: "sitCarried",
            location,
            ...AutoMovieMotionHumanSeatedTransitions.sitCarried({ ...sitTiming, seat: stool }),
          }),
        );
      }
      const chair: IPlacedSeat = { at: { x: 0, y: popliteal, z: behind }, yaw: 0, depth: 0.45 };
      const chairProp = placeSeatedSweepChair(c.compiler, chair, stage.chair);
      const cross = need(stage.crossAnkle, "Chair case needs authored ankle cross travel duration and knee target.");
      return everydayCaseKit.one(
        c,
        name,
        AutoMovieMotionHumanChain.subject("a")
          .play({
            id: "sit",
            location,
            ...AutoMovieMotionHumanSeatedTransitions.sit({
              ...sitTiming,
              seat: { ...chair, carrier: chairProp.id, point: "seat" },
            }),
          })
          .play({
            id: "crossAnkleOverKnee",
            location,
            ...AutoMovieMotionHumanSeatedTransitions.crossAnkleOverKnee({
              ...cross,
              side: "right",
              hold: 1.5,
            }),
          })
          .play({
            id: "seatedHeelBounce",
            location,
            ...AutoMovieMotionHumanSeatedTransitions.seatedHeelBounce({
              side: "left",
              count: 4,
              cadence: 3,
              amplitude: 0.03,
            }),
          }),
        [chairProp],
        {
          shapes: ["a"],
          keypoints: ["a"],
          polygon: ["a"],
          frames: [
            { type: "joint", performer: "a", path: ["rightFoot"] },
            { type: "joint", performer: "a", path: ["leftLowerLeg"] },
          ],
        },
      );
    });
    if (prepared === null) continue;
    const { motion, reader, bodies, warnings } = prepared;
    const actions = reader.actions.filter((row) => row.performer === "a");
    out.push(FamilyCaseKit.figures(c.compiler, reader, bodies, {
      name,
      times: FamilyCaseKit.times(
        reader.interval,
        seat === "chair" ? 0.1 : 0.2,
        actions.flatMap((row) =>
          row.events.map((e): [number, string] => [e.filmSecond, `${row.action} ${e.name}`]),
        ),
      ),
      verdicts: [
        ...everydayVerdicts.standard({ motion, reader }, "a"),
        ...(seat === "chair" ? seatedAnkleCrossVerdicts(motion, reader, "a", "chair", "right") : []),
      ],
      diagnostics: warnings,
    }));
  }
}
