import { AutoMovieArchetypeBarbell } from "../../models/gym/AutoMovieArchetypeBarbell";
import { AutoMovieArchetypeBench } from "../../models/gym/AutoMovieArchetypeBench";
import { AutoMovieArchetypeDumbbell } from "../../models/gym/AutoMovieArchetypeDumbbell";
import { AutoMovieArchetypeKettlebell } from "../../models/gym/AutoMovieArchetypeKettlebell";
import { AutoMovieArchetypeRack } from "../../models/gym/AutoMovieArchetypeRack";
import type { IArchetypeCase } from "./IArchetypeCase";

/** The load-bearing gym equipment's cases. */
export const gymCases: Readonly<Record<string, IArchetypeCase>> = {
  "gym-barbell-loaded": {
    create: () =>
      AutoMovieArchetypeBarbell.create({ kind: "mens", load: 12.5 }, 3),
    promises: [
      {
        name: "the bar and both loads weigh together 20 kg and 2 x 12.5 kg",
        read: { type: "mass" },
        equals: 45,
        within: 1e-9,
      },
    ],
  },
  "gym-barbell-womens-bare": {
    create: () =>
      AutoMovieArchetypeBarbell.create({ kind: "womens", load: 0 }, 3),
    promises: [
      {
        name: "the bare bar weighs 15 kg",
        read: { type: "mass" },
        equals: 15,
        within: 1e-9,
      },
    ],
  },
  "gym-barbell-grip": {
    create: () =>
      AutoMovieArchetypeBarbell.create({ kind: "mens", grip: 0.8 }, 3),
    promises: [
      {
        name: "the shaft piece the left hand closes on is centred on that hand",
        read: {
          type: "distance",
          from: { site: "gripLeft" },
          to: { parts: ["shaft-grip-left"] },
          along: "x",
        },
        equals: 0,
        within: 1e-12,
      },
      {
        name: "the shaft piece the right hand closes on is centred on that hand",
        read: {
          type: "distance",
          from: { site: "gripRight" },
          to: { parts: ["shaft-grip-right"] },
          along: "x",
        },
        equals: 0,
        within: 1e-12,
      },
    ],
  },
  "gym-barbell-heaviest-side": {
    create: () =>
      AutoMovieArchetypeBarbell.create({ kind: "mens", load: 100 }, 3),
    promises: [
      {
        name: "the discs end on the sleeve, never past its end",
        read: {
          type: "distance",
          from: { parts: ["discs-left"], align: { x: "max" } },
          to: { parts: ["sleeve-left"], align: { x: "max" } },
          along: "x",
        },
        least: 0,
      },
    ],
  },
  "gym-bench-flat": {
    create: () => AutoMovieArchetypeBench.create({ kind: "flat" }, 7),
    promises: [
      {
        name: "a leg stands on the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["leg-left-front"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-12,
      },
      {
        name: "a leg reaches the pad's underside",
        read: { type: "gap", from: ["leg-left-front"], to: ["pad"] },
        equals: 0,
        within: 1e-12,
      },
    ],
  },
  "gym-dumbbell-light": {
    create: () =>
      AutoMovieArchetypeDumbbell.create(
        { handle: 0.14, diameter: 0.034, mass: 1 },
        1,
      ),
    promises: [
      {
        name: "a head is never thinner than the handle",
        read: { type: "extent", parts: ["head-left"], along: "z" },
        least: { read: { type: "extent", parts: ["handle"], along: "z" } },
      },
    ],
  },
  "gym-kettlebell": {
    create: () => AutoMovieArchetypeKettlebell.create({}, 4),
    promises: [
      {
        name: "the bell's body rests on the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["body"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-12,
      },
      {
        name: "the handle tops at the bell's height",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["handle"], align: { y: "max" } },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "height" } },
        within: 1e-12,
      },
    ],
  },
  "gym-rack-squat": {
    create: () => AutoMovieArchetypeRack.create({ width: 1.1, rest: 1.3 }, 1),
    promises: [
      {
        name: "the bar's axis rests at the stated rest height",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "rest" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "rest" } },
        within: 1e-12,
      },
      {
        name: "an upright stands on the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["upright-left"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-12,
      },
      {
        name: "the hooks reach toward the lifter at -Z, past the uprights' front",
        read: {
          type: "distance",
          from: { parts: ["upright-left"], align: { z: "min" } },
          to: { parts: ["hook-left"], align: { z: "min" } },
          along: "z",
        },
        most: 0,
      },
    ],
  },
};
