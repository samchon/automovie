import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanContactWindowPersonSupport,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "node:test";

import { nclose } from "../../../../../test/src/features/internal/nclose";
import {
  throwsError,
} from "../../../../../test/src/features/internal/throwsError";
import { vclose } from "../../../../../test/src/features/internal/vclose";
import { personContactSupport } from "./personContactSupport";
import type { IPath as IHumanContactWindowPath } from "../mobility-aids/crutches/human-contact-window/IPath";
import type { Toes as HumanContactWindowToes } from "../mobility-aids/crutches/human-contact-window/Toes";
import type { Foot as HumanContactWindowFoot } from "../mobility-aids/crutches/human-contact-window/Foot";
import type { IContacts as IHumanContactWindowContacts } from "../mobility-aids/crutches/human-contact-window/IContacts";
import { fromPath as humanContactWindowFromPath } from "../mobility-aids/crutches/human-contact-window/fromPath";
import { prepareLocked as humanContactWindowPrepareLocked } from "../mobility-aids/crutches/human-contact-window/prepareLocked";

test(
  "sustains admitted contacts and refuses paths without enough frames",
  () => {
    const ROUNDING: number = 64 * Number.EPSILON * 2;

    const savedBone: IAutoMovieMotionHumanContactWindowPersonSupport = {
      kind: "person",
      subject: "partner",
      bone: "rightHand",
    };
    const savedRegion: IAutoMovieMotionHumanContactWindowPersonSupport = {
      kind: "person",
      subject: "partner",
      region: "sternum",
    };
    assert.deepEqual(
      personContactSupport(savedBone),
      { ...savedBone, type: "bone" },
      "a saved bone keeps its supporter and skeletal destination",
    );
    assert.deepEqual(
      personContactSupport(savedRegion),
      { ...savedRegion, type: "region" },
      "a saved surface keeps its supporter and surface region",
    );
    assert.deepEqual(
      personContactSupport({ ...savedRegion, type: "region" }),
      personContactSupport(savedRegion),
      "a named surface follows the same destination",
    );

    const hand: IAutoMovieMotionHumanContactWindow = {
      part: "rightHand",
      kind: "grip",
      start: 0.25,
      end: 0.75,
      support: { kind: "prop", subject: "rail" },
    };
    const foot: IAutoMovieMotionHumanContactWindow = {
      part: "leftFoot",
      kind: "pivot",
      start: 0.25,
      end: 0.5,
      support: { kind: "prop", subject: "step" },
      socket: "heel",
    };
    const path: IHumanContactWindowPath = {
      windows: [hand, foot],
      end: 0.25,
      toes: (seconds: number): HumanContactWindowToes => ({
        leftFoot: { x: 1 + 0.149 * seconds, y: 0, z: 0 },
        rightFoot: { x: 0, y: 0, z: 1 },
      }),
      floor: (part: HumanContactWindowFoot): number =>
        part === "leftFoot" ? 0.0625 : 0,
    };
    const contacts: IHumanContactWindowContacts =
      humanContactWindowFromPath(path);
    const [kept, detected] = contacts.windows;
    assert.ok(
      kept !== undefined &&
      kept.part === "rightHand" &&
      kept.kind === "grip" &&
      nclose(kept.start, 0.25, ROUNDING) &&
      nclose(kept.end, 0.75, ROUNDING),
      "the hand grip stays on its authored window",
    );
    assert.ok(
      contacts.windows.length === 2 &&
      detected !== undefined &&
      detected.part === "leftFoot" &&
      detected.kind === "pivot" &&
      detected.support.kind === "prop" &&
      detected.support.subject === "step" &&
      detected.socket === "heel" &&
      nclose(detected.start, 0, ROUNDING) &&
      nclose(detected.end, 1, ROUNDING),
      "the detected run extends the intent without changing its contact",
    );
    assert.ok(
      contacts.offsets.leftFoot.length === 16 &&
      contacts.offsets.leftFoot.every((offset, index): boolean =>
        vclose(offset, { x: (-0.149 * index) / 60, y: 0.0625, z: 0 }, ROUNDING),
      ) &&
      contacts.offsets.rightFoot.every((offset): boolean =>
        vclose(offset, { x: 0, y: 0, z: 0 }, ROUNDING),
      ),
      "the slow left toe holds its initial horizontal point and the floor",
    );

    const moving: IHumanContactWindowContacts = humanContactWindowFromPath({
      ...path,
      toes: (seconds: number): HumanContactWindowToes => ({
        leftFoot: { x: 0, y: 0, z: 0.151 * seconds },
        rightFoot: { x: 0, y: 0, z: 1 },
      }),
    });
    assert.ok(
      moving.windows.length === 1 && moving.windows[0]?.part === "rightHand",
      "a moving toe cannot create a foot window",
    );
    const stationaryShort: IHumanContactWindowContacts =
      humanContactWindowFromPath({
        end: 0.05,
        windows: [{ ...foot, start: 0, end: 1 }],
        toes: (): HumanContactWindowToes => ({
          leftFoot: { x: 1, y: 0, z: 0 },
          rightFoot: { x: 0, y: 0, z: 0 },
        }),
      });
    assert.ok(
      stationaryShort.windows.length === 1 &&
      nclose(stationaryShort.windows[0]!.start, 0, ROUNDING) &&
      nclose(stationaryShort.windows[0]!.end, 1, ROUNDING),
      "the shortest admitted path keeps the stationary toe at its first frame",
    );
    assert.ok(
      throwsError(
        (): IHumanContactWindowContacts =>
          humanContactWindowFromPath({
            ...path,
            end: 1 / 30,
            toes: (): never => {
              throw new Error("Unexpected toe sample");
            },
          }),
        "fewer than the four samples",
      ),
      "a short path fails before sampling",
    );

    const left: IAutoMovieHumanLimbGoal = {
      point: { x: 1, y: 0, z: 0 },
      bend: { x: 1, y: 1, z: 0 },
      planted: true,
    };
    const right: IAutoMovieHumanLimbGoal = { ...left, on: "hips" };
    const posture: IAutoMovieMotionHumanPosture = {
      root: { x: 0, y: 0, z: 0 },
      yaw: 0,
      pitch: 0,
      roll: 0,
      joints: {},
      limbs: { leftLeg: left, rightLeg: right },
    };
    const lock = humanContactWindowPrepareLocked(
      {
        windows: [],
        offsets: {
          leftFoot: [
            { x: 0, y: 0, z: 0 },
            { x: 0.25, y: 0.5, z: 0.75 },
          ],
          rightFoot: [
            { x: 0, y: 0, z: 0 },
            { x: 1, y: 1, z: 1 },
          ],
        },
      },
      1 / 60,
    );
    const sampled: IAutoMovieMotionHumanPosture = lock(posture, 1 / 120);
    assert.ok(
      sampled.limbs.leftLeg !== undefined &&
      vclose(
        sampled.limbs.leftLeg.point,
        { x: 1.125, y: 0.25, z: 0.375 },
        ROUNDING,
      ) &&
      vclose(
        sampled.limbs.leftLeg.bend,
        { x: 1.125, y: 1.25, z: 0.375 },
        ROUNDING,
      ) &&
      sampled.limbs.leftLeg.planted === true &&
      sampled.limbs.rightLeg === right &&
      posture.limbs.leftLeg === left,
      "the half-frame offset moves both world goal coordinates",
    );
  },
);
