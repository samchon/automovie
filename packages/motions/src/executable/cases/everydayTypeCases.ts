import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanEveryday } from "../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { FamilyCaseKit } from "./FamilyCaseKit";
import { need } from "./feature/need";
import { everydayCaseKit } from "./internal/everydayCaseKit";
import { everydayTypeCaseBoard } from "./internal/everydayTypeCaseBoard";
import { everydayVerdicts } from "./internal/everydayVerdicts";
import { requireValue } from "./requireValue";

export namespace everydayTypeCases {
  export interface IStage {
    keyboardWidth?: number;
    sit?: Omit<Parameters<typeof AutoMovieMotionHumanEveryday.sit>[0], "seat">;
  }
}

/*
 * The typing cases of `everydayCases` (`everyday-type-seated` and
 * `everyday-type-standing`).
 */
export function everydayTypeCases(
  c: everydayCaseKit.IContext,
  stage: everydayTypeCases.IStage = {},
): IMotionCaptureCase[] {
  const { measure, suffix, location } = c;
  const out: IMotionCaptureCase[] = [];
  for (const label of ["seated", "standing"] as const) {
    const name = `everyday-type-${label}${suffix}`;
    const built = FamilyCaseKit.attempt(out, name, (): IMotionCaptureCase => {
      const width = need(stage.keyboardWidth, "Typing cases need authored keyboard width in metres.");
      const rehearsal = everydayCaseKit.one(
        c,
        `${name}-entry`,
        AutoMovieMotionHumanChain.subject("a"),
        [],
        {
          frames: [
            { type: "joint", performer: "a", path: ["leftFoot"] },
            { type: "joint", performer: "a", path: ["rightUpperArm"] },
          ],
        },
      );
      const entrySample = requireValue(rehearsal.reader.read({ filmSecond: rehearsal.reader.interval.start }));
      const frames = entrySample.performers.find((row) => row.id === "a")?.frames ?? [];
      const leftFoot = frames.find((row) => row.path[0] === "leftFoot")?.world.translation;
      const rightShoulder = frames.find((row) => row.path[0] === "rightUpperArm")?.world.translation;
      if (leftFoot === undefined || rightShoulder === undefined)
        throw new Error("Missing entry foot or shoulder frame.");
      const popliteal = measure.ankleHeight + measure.shank - measure.thighRadius;
      const seat = {
        at: { x: 0, y: popliteal, z: leftFoot.z - 0.1 },
        yaw: 0,
        depth: 0.45,
      };
      const reach = measure.forearm + 0.5 * measure.hand;
      let start = AutoMovieMotionHumanChain.subject("a");
      let at: IAutoMovieVector3 = {
        x: 0,
        y: measure.shoulderHeight - measure.upperArm - 0.005,
        z: rightShoulder.z + reach,
      };
      if (label === "seated") {
        const sitTiming = need(stage.sit, "Seated typing case needs authored sit descent, forward, settle and hold durations.");
        start = start.play({
          id: "sit",
          location,
          ...AutoMovieMotionHumanEveryday.sit({ ...sitTiming, seat }),
        });
        const sitting = everydayCaseKit.one(c, `${name}-sit`, start, [], {
          keypoints: ["a"],
        });
        const held = requireValue(sitting.reader.read({ filmSecond: sitting.reader.interval.end }));
        const root = held.performers.find((row) => row.id === "a")?.root?.position;
        if (root === undefined) throw new Error("Missing seated root position.");
        at = {
          x: 0,
          y: root.y + measure.shoulderHeight - measure.upperArm,
          z: root.z + rightShoulder.z + reach,
        };
      }
      const text = "hello world";
      const prepared = everydayCaseKit.one(
        c,
        name,
        start.play({
          id: "typeText",
          location,
          ...AutoMovieMotionHumanEveryday.typeText({ keyboard: "keyboard", text }),
        }),
        [everydayTypeCaseBoard(at, width)],
        {
          shapes: ["a"],
          keypoints: ["a"],
          polygon: ["a"],
          frames: [
            { type: "site", performer: "a", path: ["indexTipLeft"] },
            { type: "site", performer: "a", path: ["indexTipRight"] },
          ],
        },
      );
      const { motion, reader, bodies, warnings } = prepared;
      const typing = reader.actions.filter((row) => row.performer === "a").at(-1);
      if (typing === undefined) throw new Error("Missing typeText action.");
      const verdicts: IMotionCaptureCase.IVerdict[] = [
        ...everydayVerdicts.standard({ motion, reader }, "a"),
        {
          name: "fingertip on each key at its press",
          passed: false,
          detail: "Unsupported compiler observation: per-keystroke key-centre coordinates and travel are not exposed on IAutoMovieCompilerMotion.",
        },
        {
          name: "key dip 2 to 4 mm",
          passed: false,
          detail: "Unsupported compiler observation: per-keystroke key-travel measurement is not exposed on IAutoMovieCompilerMotion.",
        },
      ];
      const boxes: NonNullable<IMotionCaptureCase["boxes"]> = [
        {
          centre: { x: 0, y: at.y - 0.045, z: at.z + 0.2 },
          half: { x: 0.6, y: 0.015, z: 0.3 },
          color: 0x8a6d4b,
        },
        {
          centre: { x: 0, y: at.y - 0.015, z: at.z },
          half: { x: 0.22, y: 0.015, z: 0.08 },
          color: 0x444444,
        },
      ];
      if (label === "seated")
        boxes.push({
          centre: { x: seat.at.x, y: seat.at.y / 2, z: seat.at.z - 0.225 },
          half: { x: 0.25, y: seat.at.y / 2, z: 0.225 },
          color: 0x9a7b55,
        });
      return FamilyCaseKit.figures(c.compiler, reader, bodies, {
        name,
        times: [0, 2, 4, 6, 8].flatMap((i): IMotionCaptureCase.ITime[] => {
          const event = typing.events[i];
          return event === undefined ? [] : [{ time: event.filmSecond, label: `press ${text[i]}` }];
        }),
        boxes,
        verdicts,
        diagnostics: warnings,
      });
    });
    if (built !== null) out.push(built);
  }
  return out;
}
