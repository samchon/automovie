import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeRowingMachine } from "../../models/gym/AutoMovieArchetypeRowingMachine";
import { ROWING_MACHINE_GRIP } from "./ROWING_MACHINE_GRIP";
import { ROWING_MACHINE_PLATE } from "./ROWING_MACHINE_PLATE";
import { ROWING_MACHINE_RAIL } from "./ROWING_MACHINE_RAIL";
import { ROWING_MACHINE_REACH } from "./ROWING_MACHINE_REACH";
import { ROWING_MACHINE_SEAT } from "./ROWING_MACHINE_SEAT";
import { ROWING_MACHINE_TILT } from "./ROWING_MACHINE_TILT";

/**
 * A rail on two feet with a sliding seat, a flywheel housing at the front, two
 * tilted foot plates and a handle drawn back along the rail.
 */
export function declareRowingMachine(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeRowingMachine.Dimension,
    { legs: AutoMovieArchetypeRowingMachine.Legs }
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeRowingMachine.Affordance,
  AutoMovieArchetypeRowingMachine.Dimension
> {
  const values = dimensions.values as Readonly<
    Record<AutoMovieArchetypeRowingMachine.Dimension, number>
  >;
  const { length, width, handleWidth, mass } = values;
  // A share of one dimension, and what is added to it.
  const part = (
    dimension: AutoMovieArchetypeRowingMachine.Dimension,
    factor: number,
    offset: number = 0,
  ): number =>
    AutoMovieCoreModelCompiler.derive(
      { terms: [{ factor, powers: { [dimension]: 1 } }, { factor: offset }] },
      values,
    );
  const top: number = part("seatHeight", 1, -ROWING_MACHINE_SEAT.thick);
  const halfGrip: number = part("handleWidth", 1 / 2);
  const back = { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: -1 } };
  const grip = { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } };
  const feet = [
    { name: "rearFoot", end: "min" },
    { name: "frontFoot", end: "max" },
  ] as const;
  const plates = [
    { name: "leftFoot", x: 0.02, side: "min" },
    { name: "rightFoot", x: -0.02, side: "max" },
  ] as const;
  const grips = [
    { name: "handle", share: 1 / 2, length: handleWidth },
    { name: "leftGrip", share: 3 / 4, length: halfGrip },
    { name: "rightGrip", share: 1 / 4, length: halfGrip },
  ] as const;
  return {
    id,
    name: `rowing machine on ${dimensions.choices.legs} legs`,
    dimensions,
    parts: [
      {
        id: "rail",
        color: "#2c2f33",
        shape: {
          type: "box",
          width: ROWING_MACHINE_RAIL,
          height: ROWING_MACHINE_RAIL,
          depth: length,
        },
      },
      ...feet.map(
        ({ name }): IAutoMovieModelElement => ({
          id: name,
          color: "#2c2f33",
          shape: {
            type: "box",
            width,
            height: part(
              "seatHeight",
              1,
              -ROWING_MACHINE_SEAT.thick - ROWING_MACHINE_RAIL,
            ),
            depth: 0.06,
          },
        }),
      ),
      {
        id: "seat",
        color: "#1d1f22",
        shape: {
          type: "box",
          width: ROWING_MACHINE_SEAT.width,
          height: ROWING_MACHINE_SEAT.thick,
          depth: ROWING_MACHINE_SEAT.depth,
        },
      },
      {
        id: "flywheel",
        color: "#3a3d42",
        shape: { type: "box", width: 0.5, height: 0.5, depth: 0.3 },
      },
      ...plates.map(
        ({ name }): IAutoMovieModelElement => ({
          id: `${name}Plate`,
          color: "#55595f",
          shape: {
            type: "box",
            width: ROWING_MACHINE_PLATE.width,
            height: ROWING_MACHINE_PLATE.height,
            depth: 0.02,
          },
        }),
      ),
      {
        id: "handle",
        color: "#1d1f22",
        shape: {
          type: "strut",
          radius: ROWING_MACHINE_GRIP / 2,
          from: {
            part: "rail",
            align: { y: "max", z: "max" },
            offset: { x: part("handleWidth", -1 / 2), y: 0.35, z: -0.32 },
          },
          to: {
            part: "rail",
            align: { y: "max", z: "max" },
            offset: { x: halfGrip, y: 0.35, z: -0.32 },
          },
        },
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { y: top } },
        child: { part: "rail", align: { y: "max" } },
      },
      ...feet.map(({ name, end }) => ({
        parent: { part: "rail", align: { y: "min", z: end } as const },
        child: { part: name, align: { y: "max", z: end } as const },
      })),
      {
        // The seat at its place nearest the feet.
        parent: {
          part: "rail",
          align: { y: "max", z: "max" },
          offset: { z: -ROWING_MACHINE_REACH },
        },
        child: { part: "seat", align: { y: "min", z: "max" } },
      },
      {
        parent: { part: "rail", align: { y: "max", z: "max" } },
        child: { part: "flywheel", align: { y: "min", z: "max" } },
      },
      ...plates.map(({ name, x, side }) => ({
        parent: {
          part: "rail",
          align: { y: "max", z: "max" } as const,
          offset: { x, z: -0.35 },
          turn: { x: ROWING_MACHINE_TILT },
        },
        child: {
          part: `${name}Plate`,
          align: { x: side, y: "min" } as const,
        },
      })),
    ],
    joints: [
      {
        id: "seatTravel",
        kind: "slider",
        at: { part: "seat", align: { y: "max", z: "max" }, facing: back },
        travel: part(
          "length",
          1,
          -ROWING_MACHINE_REACH - ROWING_MACHINE_SEAT.depth,
        ),
        carries: ["seat"],
        rides: null,
      },
      {
        id: "handleTravel",
        kind: "slider",
        at: { part: "handle", axes: "model", facing: back },
        travel: part("length", 1, -0.32),
        carries: ["handle"],
        rides: null,
      },
      // Both stretcher plates are fixed: pedals without travel.
      ...plates.map(
        ({
          name,
        }): IAutoMovieModelJoint<AutoMovieArchetypeRowingMachine.Affordance> => ({
          id: name,
          kind: "pedal",
          at: { part: `${name}Plate`, align: { z: "min" }, facing: grip },
          width: ROWING_MACHINE_PLATE.width,
          depth: ROWING_MACHINE_PLATE.height,
          carries: [`${name}Plate`],
          rides: null,
        }),
      ),
    ],
    sites: [
      {
        id: "seat",
        kind: "seat",
        at: { part: "seat", align: { y: "max", z: "max" } },
        depth: ROWING_MACHINE_SEAT.depth,
        width: ROWING_MACHINE_SEAT.width,
        workingSeat: true,
        // The rower's feet rest on the two stretcher plates.
        footrests: { left: "leftFoot", right: "rightFoot" },
      },
      ...grips.map(
        (
          held,
        ): IAutoMovieModelSite<AutoMovieArchetypeRowingMachine.Affordance> => ({
          id: held.name,
          kind: "bar",
          symmetry: "round",
          at: {
            part: "handle",
            axes: "model",
            align: { x: { share: held.share } },
            facing: grip,
          },
          grip: "power",
          aperture: ROWING_MACHINE_GRIP,
          length: held.length,
        }),
      ),
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
