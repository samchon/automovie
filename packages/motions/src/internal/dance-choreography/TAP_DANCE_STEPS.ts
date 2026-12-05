import type { IAutoMovieMotionHumanTapDance } from "@automovie/interface";

import type { ITapDanceStepsStep } from "./ITapDanceStepsStep";

/**
 * The steps' strike tables: shuffle, flap, ball change, heel drop, cramp roll
 * and a single time step.
 */
export const TAP_DANCE_STEPS: Readonly<
  Record<IAutoMovieMotionHumanTapDance.Step, ITapDanceStepsStep>
> = {
  shuffle: {
    beats: 1,
    strikes: [
      {
        foot: "lead",
        at: -2,
        mode: "ball",
        where: "front",
        bears: false,
        sound: "ball",
      },
      {
        foot: "lead",
        at: 0,
        mode: "ball",
        where: "back",
        bears: false,
        sound: "ball",
      },
      { foot: "lead", at: 2, mode: "flat", where: "home", bears: true },
    ],
  },
  flap: {
    beats: 1,
    strikes: [
      {
        foot: "lead",
        at: -2,
        mode: "ball",
        where: "front",
        bears: false,
        sound: "ball",
      },
      {
        foot: "lead",
        at: 0,
        mode: "ball",
        where: "front",
        bears: true,
        sound: "ball",
      },
      {
        foot: "lead",
        at: 2,
        mode: "flat",
        where: "front",
        bears: true,
        roll: true,
      },
    ],
  },
  ballChange: {
    beats: 1,
    strikes: [
      {
        foot: "lead",
        at: 0,
        mode: "ball",
        where: "back",
        bears: true,
        sound: "ball",
      },
      {
        foot: "other",
        at: 2,
        mode: "flat",
        where: "home",
        bears: true,
        sound: "flat",
      },
      { foot: "lead", at: 4, mode: "flat", where: "home", bears: true },
    ],
  },
  heelDrop: {
    beats: 1,
    strikes: [
      {
        foot: "lead",
        at: -2,
        mode: "ball",
        where: "home",
        bears: true,
        roll: true,
      },
      {
        foot: "lead",
        at: 0,
        mode: "flat",
        where: "home",
        bears: true,
        sound: "heel",
        roll: true,
      },
    ],
  },
  crampRoll: {
    beats: 1,
    strikes: [
      {
        foot: "lead",
        at: 0,
        mode: "ball",
        where: "home",
        bears: true,
        sound: "ball",
      },
      {
        foot: "other",
        at: 1,
        mode: "ball",
        where: "home",
        bears: true,
        sound: "ball",
      },
      {
        foot: "lead",
        at: 2,
        mode: "flat",
        where: "home",
        bears: true,
        sound: "heel",
        roll: true,
      },
      {
        foot: "other",
        at: 3,
        mode: "flat",
        where: "home",
        bears: true,
        sound: "heel",
        roll: true,
      },
    ],
  },
  timeStep: {
    beats: 2,
    strikes: [
      {
        foot: "lead",
        at: -2,
        mode: "ball",
        where: "front",
        bears: false,
        sound: "ball",
      },
      {
        foot: "lead",
        at: -1,
        mode: "ball",
        where: "back",
        bears: false,
        sound: "ball",
      },
      {
        foot: "other",
        at: 0,
        mode: "ball",
        where: "home",
        bears: true,
        sound: "ball",
      },
      {
        foot: "lead",
        at: 2,
        mode: "flat",
        where: "home",
        bears: true,
        sound: "flat",
      },
      {
        foot: "other",
        at: 3,
        mode: "ball",
        where: "front",
        bears: false,
        sound: "ball",
      },
      {
        foot: "other",
        at: 4,
        mode: "flat",
        where: "front",
        bears: true,
        sound: "flat",
      },
      {
        foot: "lead",
        at: 6,
        mode: "flat",
        where: "front",
        bears: true,
        sound: "flat",
      },
    ],
  },
};
