import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelSite,
} from "@automovie/interface";

import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeHandgun } from "../../models/weapons/AutoMovieArchetypeHandgun";
import { QUOTIENT } from "../model-laws/QUOTIENT";
import { combine } from "../model-laws/combine";
import { HANDGUN_ACTIONS_CHAMBERS } from "../stage-mechanisms/HANDGUN_ACTIONS_CHAMBERS";
import { HANDGUN_ACTIONS_ESTIMATES } from "../stage-mechanisms/HANDGUN_ACTIONS_ESTIMATES";
import { HANDGUN_ACTIONS_HAMMER } from "../stage-mechanisms/HANDGUN_ACTIONS_HAMMER";
import { HANDGUN_NAMES } from "../stage-mechanisms/HANDGUN_NAMES";
import { declareHandgunHold } from "./declareHandgunHold";
import { declareHandgunSights } from "./declareHandgunSights";

/**
 * A revolver: the frame over the grip, as wide as the cylinder it holds, the
 * hammer at its rear and the barrel ahead of the cylinder.
 *
 * The cylinder turns one chamber as the hammer reaches full cock. Each chamber
 * is a socket on the cylinder's rear face, loaded through the gate, which
 * swings out on the right.
 */
export function declareRevolver(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeHandgun.Dimension>,
  rounds: number,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHandgun.Affordance,
  AutoMovieArchetypeHandgun.Dimension
> {
  const { length, height, width, barrel, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeHandgun.Dimension, number>
  >;
  const e: typeof HANDGUN_ACTIONS_ESTIMATES = HANDGUN_ACTIONS_ESTIMATES;
  const color: string = "#2c2f33";
  const bore: number = combine([1, height], [-1, e.bore]);
  const muzzle: number = combine([1, length], [-1, e.tip]);
  const breech: number = combine([1, muzzle], [-1, barrel]);
  const back: number = combine([1, breech], [-1, e.cylinder]);
  /** The cylinder's turn after `chambers` chambers, degrees. */
  const turned = (chambers: number): number =>
    AutoMovieCoreModelCompiler.derive(
      { terms: [{ factor: 360, powers: { chambers: 1, count: -1 } }] },
      { chambers, count: HANDGUN_ACTIONS_CHAMBERS },
    );
  // The spur's read travel along its arc about the pivot.
  const cocked: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 1, powers: { full: 1, spur: -1, degree: -1 } }] },
    {
      full: HANDGUN_ACTIONS_HAMMER.full,
      spur: e.spur,
      degree: AutoMovieArchetypeUnits.DEGREE,
    },
  );
  // Where its maker gives none: from the groove behind the cylinder to the muzzle.
  const sightRadius: number =
    dimensions.values.sightRadius ?? combine([1, barrel], [1, e.cylinder]);
  const hold = declareHandgunHold(
    dimensions,
    combine([1, bore], [-1, e.bore]),
    color,
  );
  return {
    id,
    name: HANDGUN_NAMES.revolver,
    dimensions,
    derived: { sightRadius },
    parts: [
      ...hold.parts,
      {
        id: "frame",
        color,
        shape: { type: "box", width, height: e.frame, depth: back },
      },
      {
        id: "cylinder",
        color,
        shape: {
          type: "strut",
          radius: combine([0.5, width]),
          from: {
            part: "frame",
            align: { z: "max" },
            offset: { y: -e.chamber },
          },
          to: {
            part: "frame",
            align: { z: "max" },
            offset: { y: -e.chamber, z: e.cylinder },
          },
        },
      },
      {
        id: "barrel",
        color,
        shape: {
          type: "strut",
          radius: e.barrel,
          from: { part: null, offset: { y: bore, z: breech } },
          to: { part: null, offset: { y: bore, z: muzzle } },
        },
      },
      {
        id: "hammer",
        color,
        shape: {
          type: "strut",
          radius: e.hammer,
          from: { part: "frame", align: { z: "min" } },
          to: { part: null, offset: { y: height, z: -e.tip } },
        },
      },
      {
        id: "gate",
        color,
        shape: {
          type: "box",
          width: e.door.thickness,
          height: e.door.height,
          depth: e.door.length,
        },
      },
    ],
    connections: [
      ...hold.connections,
      {
        parent: { part: null, offset: { y: bore } },
        child: { part: "frame", align: { z: "min" } },
      },
      {
        parent: { part: "frame", align: { x: "min", z: "max" } },
        child: { part: "gate", align: { z: "max" } },
      },
    ],
    joints: [
      ...hold.joints,
      {
        id: "hammer",
        kind: "hinge",
        at: {
          part: "frame",
          align: { z: "min" },
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        travel: cocked,
        carries: ["hammer"],
      },
      {
        id: "cylinder",
        kind: "knob",
        at: {
          part: "cylinder",
          align: { y: "min" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: -1 } },
        },
        travel: 360,
        carries: ["cylinder"],
        rides: null,
        follows: {
          type: "ratio",
          id: "hammer",
          ratio: AutoMovieCoreModelCompiler.derive(QUOTIENT, {
            a: turned(1),
            b: cocked,
          }),
        },
      },
      {
        id: "gate",
        kind: "hinge",
        at: {
          part: "gate",
          align: { z: "max" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: -1 } },
        },
        travel: e.gate,
        carries: ["gate"],
        rides: null,
      },
    ],
    sites: [
      ...hold.sites,
      ...declareHandgunSights(sightRadius, e.cylinder, "surface"),
      ...(
        [
          "chamber1",
          "chamber2",
          "chamber3",
          "chamber4",
          "chamber5",
          "chamber6",
        ] as const
      ).map(
        (
          chamber,
          k: number,
        ): IAutoMovieModelSite<AutoMovieArchetypeHandgun.Affordance> => ({
          id: chamber,
          kind: "socket",
          at: {
            part: "cylinder",
            contact: "cylinder",
            turn: { y: turned(k) },
            reach: { z: e.chamber },
          },
        }),
      ),
    ],
    physics: {
      mass: combine([1, rounds], [1, mass]),
      material: "composite",
      acoustic: "metal",
    },
  };
}
