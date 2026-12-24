import type { AutoMovieCompilerModel } from "@automovie/compiler";

import { cableCarCases } from "../../cases/cableCarCases";
import { hammockCases } from "../../cases/hammockCases";
import { harpCases } from "../../cases/harpCases";
import { pogoStickCases } from "../../cases/pogoStickCases";
import { robotArmCases } from "../../cases/robotArmCases";
import { wallClockCases } from "../../cases/wallClockCases";
import type { ArchetypeCaptureSubjectFactory } from "../capture-subjects/ArchetypeCaptureSubjectFactory";
import type { IArchetypeCaptureSubject } from "../capture-subjects/IArchetypeCaptureSubject";
import { createStillArchetypeCaptureSubject } from "../capture-subjects/createStillArchetypeCaptureSubject";

/** Machines and fixtures that a motion drives by a joint. Each at rest and moved. */
export const mechanismTopicCaptures: Readonly<
  Record<string, ArchetypeCaptureSubjectFactory>
> = {
  "cable-car": (
    compiler: AutoMovieCompilerModel,
  ): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      rest: cableCarCases["cable-car-rest"]!.create(),
      open: {
        declaration: cableCarCases["cable-car-open"]!.create(),
        state: { frontDoor: [0.4] },
      },
    }),
  "hammock": (
    compiler: AutoMovieCompilerModel,
  ): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      rest: hammockCases["hammock-rest"]!.create(),
      swung: {
        declaration: hammockCases["hammock-swung"]!.create(),
        state: { hanger: [30] },
      },
    }),
  "harp": (
    compiler: AutoMovieCompilerModel,
  ): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      rest: harpCases["harp-rest"]!.create(),
    }),
  "pogo-stick": (
    compiler: AutoMovieCompilerModel,
  ): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      rest: pogoStickCases["pogo-stick-rest"]!.create(),
      pressed: {
        declaration: pogoStickCases["pogo-stick-pressed"]!.create(),
        state: { tip: [0.12] },
      },
    }),
  "robot-arm": (
    compiler: AutoMovieCompilerModel,
  ): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      rest: robotArmCases["robot-arm-rest"]!.create(),
      closed: {
        declaration: robotArmCases["robot-arm-closed"]!.create(),
        state: { leftFinger: [0.045] },
      },
      raised: {
        declaration: robotArmCases["robot-arm-raised"]!.create(),
        state: { elbow: [-90] },
      },
    }),
  "wall-clock": (
    compiler: AutoMovieCompilerModel,
  ): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      noon: wallClockCases["wall-clock-noon"]!.create(),
      oneOClock: {
        declaration: wallClockCases["wall-clock-one-o-clock"]!.create(),
        state: { secondHand: [60 * 360] },
      },
    }),
};
