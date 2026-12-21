import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryQuaternion, AutoMovieGeometryTransform } from "@automovie/geometry";
import {
  AutoMovieArchetypeBarbell,
  AutoMovieArchetypeBench,
} from "@automovie/archetypes";

import type {
  IAutoMovieAffordance,
  IAutoMovieCompilerLocation,
  IAutoMovieMotionPerformance,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanMat } from "../../../templates/activity/exercise/AutoMovieMotionHumanMat";
import { toolCaseContact } from "../internal/toolCaseContact";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

interface IPressEquipment {
  bench: Omit<AutoMovieArchetypeBench.IParams, "kind">;
  bar: Omit<AutoMovieArchetypeBarbell.IParams, "kind">;
  benchSeed?: number;
  barSeed?: number;
}

/**
 * A hip thrust rests the upper back on the bench, lifts the hips in every
 * repetition with both feet planted and ends standing.
 */
export function benchFeatures(input?: IPressEquipment): readonly IMotionFeatureCase[] {
  return [
    {
      name: "bench-hip-thrust",
      location: { file: "packages/motions/src/executable/cases/feature/benchFeatures.ts", line: 36, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      props: [bench()],
      composition: AutoMovieMotionHumanChain.subject("a").play({
        id: "thrusts",
        location: { file: "packages/motions/src/executable/cases/feature/benchFeatures.ts", line: 41, column: 9 },
        ...AutoMovieMotionHumanMat.hipThrust({
          on: { kind: "prop", subject: "bench", point: "edge" },
          count: 2,
          enter: 2,
          rise: 1,
          lower: 1,
          recover: 2,
          loweredAngle: 30,
        }),
      }),
      promises: [
        {
          type: "order",
          instants: ["benchOn", "thrust1", "thrust2", "stood"],
        },
        {
          type: "travel",
          point: { type: "joint", bone: "hips" },
          from: "benchOn",
          to: "thrust1",
          measure: "height",
          minimum: AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
        },
        ...(["back", "leftFoot", "rightFoot"] as const).map(
          (part): IMotionFeaturePromise => ({
            type: "contact",
            part,
            open: true,
            during: { type: "at", instants: ["thrust1", "thrust2"] },
          }),
        ),
        { type: "end", base: "standing" },
      ],
    },
    benchPressCase(input),
  ];
}

/** The lifter lies back with the bar, lowers it to the chest and presses it. */
function benchPressCase(input?: IPressEquipment): IMotionFeatureCase {
  const bar: IMotionFeaturePoint = {
    type: "site",
    prop: "bar",
    site: "gripLeft",
  };
  const at = (z: number, y: number) => ({
    position: { x: 0, y, z },
    rotation: AutoMovieGeometryQuaternion.identity(),
  });
  return {
    name: "bench-press",
    location: { file: "packages/motions/src/executable/cases/feature/benchFeatures.ts", line: 93, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    get props(): readonly IAutoMovieMotionPerformance.IProp[] {
      const equipment = input ?? DEFAULT_EQUIPMENT;
      return [
        AutoMovieMotionHumanObject.prop({
          id: "bench",
          location: { file: "packages/motions/src/executable/cases/feature/benchFeatures.ts", line: 100, column: 11 },
          subject: AutoMovieArchetypeBench.create({ ...equipment.bench, kind: "flat" }, equipment.benchSeed),
          frame: { position: { x: 0, y: 0, z: -0.65 }, rotation: AutoMovieGeometryQuaternion.identity() },
          fixed: true,
        }),
        {
          ...AutoMovieMotionHumanObject.prop({
            id: "bar",
            location: { file: "packages/motions/src/executable/cases/feature/benchFeatures.ts", line: 108, column: 13 },
            subject: AutoMovieArchetypeBarbell.create({ ...equipment.bar, kind: "mens" }, equipment.barSeed),
            frame: { position: { x: 0, y: 0.9, z: 0.2 }, rotation: AutoMovieGeometryQuaternion.identity() },
          }),
          held: { subject: "a", side: "right", site: "gripRight" },
        },
      ];
    },
    composition: AutoMovieMotionHumanChain.subject("a").play({
      id: "press",
      location: { file: "packages/motions/src/executable/cases/feature/benchFeatures.ts", line: 118, column: 7 },
      ...AutoMovieMotionHumanMat.benchPress({
        count: 1,
        on: { kind: "prop", subject: "bench", point: "surface" },
        prop: "bar",
        lead: "right",
        supportGrip: "gripLeft",
        frame: { type: "world", transform: at(0, 0) },
        chest: at(-0.6, 0.7),
        lockout: at(-0.6, 1),
        enter: 3,
        lower: 1.5,
        hold: 0.5,
        press: 1,
      }),
    }),
    promises: [
      { type: "order", instants: ["lower1", "chest1", "press1", "locked"] },
      {
        type: "travel",
        point: bar,
        from: "lower1",
        to: "chest1",
        measure: "height",
        maximum: -AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
      },
      {
        type: "travel",
        point: bar,
        from: "chest1",
        to: "locked",
        measure: "height",
        minimum: AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
      },
      ...(["leftHand", "rightHand", "back", "leftFoot", "rightFoot"] as const).map(
        (part): IMotionFeaturePromise => ({
          type: "contact",
          part,
          open: true,
          during: { type: "at", instants: ["chest1", "locked"] },
        }),
      ),
    ],
  };
}

/** A bench whose level edge stands behind the lifter, 0.42 m up. */
function bench(): IAutoMovieMotionPerformance.IProp {
  const location: IAutoMovieCompilerLocation = { file: "packages/motions/src/executable/cases/feature/benchFeatures.ts", line: 166, column: 1 };
  const contact: IAutoMovieAffordance = toolCaseContact(
    "edge",
    "ledge",
    { x: 0, y: 0, z: 0 },
    { x: 0, y: 1, z: 0 },
    { x: 1, y: 0, z: 0 },
  );
  return {
    id: "bench", location,
    frame: {
      position: { x: 0, y: 0.42, z: -0.45 },
      rotation: AutoMovieGeometryQuaternion.identity(),
    },
    fixed: true,
    points: {
      edge: { point: { x: 0, y: 0, z: 0 }, normal: { x: 0, y: 1, z: 0 } },
    },
    subject: {
      type: "supplied-model", id: "bench", location,
      source: {
        type: "rig",
        entity: {
          profile: null,
          rig: {
            id: "bench",
            bones: [{
              bone: "bench", parent: null, joint: { type: "fixed" },
              rest: AutoMovieGeometryTransform.identity(),
            }],
          },
          bodies: [], slots: [], effectors: [],
          sites: [{ id: contact.id, link: "bench", affordance: contact }],
        },
      },
    },
  };
}

const DEFAULT_EQUIPMENT: IPressEquipment = {
  bench: {
    location: { file: "packages/motions/src/executable/cases/feature/benchFeatures.ts", line: 204, column: 3 },
    length: 1.25,
    mass: 30,
    pad: 0.05,
    leg: 0.03,
    inset: 0.15,
    seat: 0.3,
  },
  bar: {
    location: { file: "packages/motions/src/executable/cases/feature/benchFeatures.ts", line: 214, column: 3 },
    grip: 0.6,
    hand: 0.1,
    load: 0,
  },
  benchSeed: 1,
  barSeed: 1,
};
