import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeRowingMachine } from "../../models/gym/AutoMovieArchetypeRowingMachine";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { sitting } from "../contact-surfaces/sitting";
import { TRAINING_COLORS } from "./TRAINING_COLORS";

/**
 * A rail on two feet with a sliding seat, a flywheel housing at the front, two
 * tilted foot plates and a handle drawn back along the rail on its chain.
 *
 * A fan turns in the round opening of its housing. Without one the housing is
 * closed.
 */
export function declareRowingMachine(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeRowingMachine.Dimension>,
  params: AutoMovieArchetypeRowingMachine.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeRowingMachine.Affordance,
  AutoMovieArchetypeRowingMachine.Dimension
> {
  const colors = { ...TRAINING_COLORS.rowingMachine, ...params.colors };
  type Dimension = AutoMovieArchetypeRowingMachine.Dimension;
  type Id = AutoMovieArchetypeRowingMachine.Affordance;
  type Part = IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension>;
  type Joint = IAutoMovieModelDeclaration.INode<IAutoMovieModelJoint<Id>, Dimension>;
  type Site = IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<Id>, Dimension>;
  const length = { dimension: "length" } as const;
  const width = { dimension: "width" } as const;
  const mass = { dimension: "mass" } as const;
  const seatHeight = { dimension: "seatHeight" } as const;
  const handleWidth = { dimension: "handleWidth" } as const;
  const rail = { dimension: "rail" } as const;
  const seatWidth = { dimension: "seatWidth" } as const;
  const seatDepth = { dimension: "seatDepth" } as const;
  const seatThickness = { dimension: "seatThickness" } as const;
  const reach = { dimension: "reach" } as const;
  const plateWidth = { dimension: "plateWidth" } as const;
  const plateHeight = { dimension: "plateHeight" } as const;
  const plateThickness = { dimension: "plateThickness" } as const;
  const tilt = { dimension: "tilt" } as const;
  const grip = { dimension: "grip" } as const;
  const footDepth = { dimension: "footDepth" } as const;
  const caseWidth = { dimension: "caseWidth" } as const;
  const caseHeight = { dimension: "caseHeight" } as const;
  const caseDepth = { dimension: "caseDepth" } as const;
  const handleRise = { dimension: "handleRise" } as const;
  const handleInset = { dimension: "handleInset" } as const;
  const plateInset = { dimension: "plateInset" } as const;
  const plateGap = { dimension: "plateGap" } as const;
  const seatTravel = { dimension: "seatTravel" } as const;
  const handleTravel = { dimension: "handleTravel" } as const;
  const top = {
    operator: "-",
    left: seatHeight,
    right: seatThickness,
  } as const;
  const halfGrip = { operator: "*", left: 0.5, right: handleWidth } as const;
  const handleZ = { operator: "*", left: -1, right: handleInset } as const;
  const back = { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: -1 } };
  const heldFrame = { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } };
  const { fan } = params;
  const fanThickness = quantity<Dimension>("fanThickness");
  const fanRadius = scaled(0.5, quantity<Dimension>("fanDiameter"));
  const opening = scaled(0.5, quantity<Dimension>("fanOpening"));
  const beside = scaled(0.5, difference(caseWidth, fanThickness));
  // A stay stands in the middle of the room beside the fan.
  const stayAt = sum(scaled(0.5, fanThickness), scaled(0.5, beside));
  const stayRadius = quantity<Dimension>("fanStay");
  const axle = {
    part: "rail",
    align: { y: "max", z: "max" },
    offset: { y: scaled(0.5, caseHeight), z: scaled(-0.5, caseDepth) },
  } as const;
  const feet = [
    { name: "rearFoot", end: "min" },
    { name: "frontFoot", end: "max" },
  ] as const;
  const plates = [
    {
      name: "leftFoot",
      x: { operator: "*", left: 0.5, right: plateGap },
      side: "min",
    },
    {
      name: "rightFoot",
      x: { operator: "*", left: -0.5, right: plateGap },
      side: "max",
    },
  ] as const;
  const grips = [
    { name: "handle", share: 1 / 2, length: handleWidth },
    { name: "leftGrip", share: 3 / 4, length: halfGrip },
    { name: "rightGrip", share: 1 / 4, length: halfGrip },
  ] as const;
  return {
    type: "model", location: params.location, id: params.id ?? "rowingMachine",
    name: "rowing machine",
    draw,
    parts: [
      {
        id: "rail",
        color: colors.rail,
        shape: {
          type: "box",
          width: rail,
          height: rail,
          depth: length,
        },
      },
      ...feet.map(
        ({ name }): Part => ({
          id: name,
          color: colors.rail,
          shape: {
            type: "box",
            width,
            height: { operator: "-", left: top, right: rail },
            depth: footDepth,
          },
        }),
      ),
      {
        id: "seat",
        color: colors.seat,
        shape: {
          type: "box",
          width: seatWidth,
          height: seatThickness,
          depth: seatDepth,
        },
      },
      {
        id: "flywheel",
        color: colors.housing,
        shape: fan === undefined
          ? { type: "box", width: caseWidth, height: caseHeight, depth: caseDepth }
          : {
              type: "extrusion", depth: caseWidth,
              outer: [{ x: 0, y: 0 }, { x: caseDepth, y: 0 }, { x: caseDepth, y: caseHeight }, { x: 0, y: caseHeight }],
              holes: [[{
                center: { x: scaled(0.5, caseDepth), y: scaled(0.5, caseHeight) },
                radii: { x: opening, y: opening }, from: 0, to: 360,
              }]],
            },
      },
      ...(fan === undefined ? [] : [
        ...([
          ["fan", colors.fan, fanRadius, scaled(-0.5, fanThickness), scaled(0.5, fanThickness)],
          ["fanAxle", colors.metal, stayRadius, scaled(-1, stayAt), stayAt],
        ] as const).map(([id, color, radius, from, to]): Part => ({
          id, color,
          shape: {
            type: "strut", radius,
            from: { ...axle, offset: { ...axle.offset, x: from } },
            to: { ...axle, offset: { ...axle.offset, x: to } },
          },
        })),
        ...([["fanStay-left", 1], ["fanStay-right", -1]] as const).map((
          [id, sign],
        ): Part => ({
          id, color: colors.metal,
          shape: {
            type: "strut", radius: stayRadius,
            from: { ...axle, offset: { z: axle.offset.z, x: scaled(sign, stayAt) } },
            to: { ...axle, offset: { ...axle.offset, x: scaled(sign, stayAt) } },
          },
        })),
      ]),
      ...plates.map(
        ({ name }): Part => ({
          id: `${name}Plate`,
          color: colors.metal,
          shape: {
            type: "box",
            width: plateWidth,
            height: plateHeight,
            depth: plateThickness,
          },
        }),
      ),
      {
        id: "handle",
        color: colors.handle,
        shape: {
          type: "strut",
          radius: { operator: "*", left: 0.5, right: grip },
          from: {
            part: "rail",
            align: { y: "max", z: "max" },
            offset: { x: { operator: "*", left: -0.5, right: handleWidth }, y: handleRise, z: handleZ },
          },
          to: {
            part: "rail",
            align: { y: "max", z: "max" },
            offset: { x: halfGrip, y: handleRise, z: handleZ },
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
          offset: { z: { operator: "*", left: -1, right: reach } },
        },
        child: { part: "seat", align: { y: "min", z: "max" } },
      },
      {
        parent: { part: "rail", align: { y: "max", z: "max" } },
        child: fan === undefined
          ? { part: "flywheel", align: { y: "min", z: "max" } }
          : { part: "flywheel", align: { x: "max", y: "min" }, turn: { y: 90 } },
      },
      ...plates.map(({ name, x, side }) => ({
        parent: {
          part: "rail",
          align: { y: "max", z: "max" } as const,
          offset: { x, z: { operator: "*" as const, left: -1, right: plateInset } },
          turn: { x: tilt },
        },
        child: {
          part: `${name}Plate`,
          align: { x: side, y: "min" } as const,
        },
      })),
    ],
    fits: [
      { parts: ["rail", "leftFootPlate", "rightFootPlate"], depth: scaled(0.5, plateThickness) },
      ...(fan === undefined
        ? []
        : [
            { parts: ["fanAxle", "fanStay-left", "fanStay-right"], depth: stayRadius },
            {
              parts: ["fan", "fanAxle"],
              depth: {
                operator: "min" as const,
                left: sum(stayAt, scaled(0.5, fanThickness)),
                right: sum(fanRadius, stayRadius),
              },
            },
          ]),
    ],
    // The chain runs from the handle into the housing, level with the handle at rest.
    lines: [
      {
        id: "chain", color: colors.chain,
        radius: scaled(0.5, quantity<Dimension>("chain")),
        from: { part: "handle" },
        to: {
          part: "rail", align: { y: "max", z: "max" },
          offset: { y: { operator: "min", left: handleRise, right: caseHeight }, z: scaled(-1, caseDepth) },
        },
      },
    ],
    joints: touching([
      // A staging turns the fan: faster on the pull, running on in the return. The
      // handle does not drive it.
      ...(fan === undefined ? [] : [{
        id: "fan", kind: "hinge", endless: true,
        at: { ...axle, facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } } },
        radius: fanRadius,
        carries: ["fan"],
        rides: null,
      } satisfies Joint]),
      {
        id: "seatTravel",
        kind: "slider",
        at: { part: "seat", align: { y: "max", z: "max" }, facing: back },
        travel: seatTravel,
        carries: ["seat"],
        rides: null,
      },
      {
        id: "handleTravel",
        kind: "slider",
        at: { part: "handle", axes: "model", facing: back },
        travel: handleTravel,
        carries: ["handle"],
        rides: null,
      },
    ]),
    sites: touching([
      sitting({
        id: "seat",
        at: { part: "seat", align: { y: "max", z: "max" } },
        depth: seatDepth,
        width: seatWidth,
        // The rower's feet rest on the two stretcher plates.
      }),
      ...plates.map(
        ({ name }): Site => ({
          id: name,
          at: { part: `${name}Plate`, align: { z: "min" }, facing: heldFrame },
          width: plateWidth,
          depth: plateHeight,
        }),
      ),
      ...grips.map(
        (
          held,
        ): Site => ({
          id: held.name,
          symmetry: "round",
          at: {
            part: "handle",
            axes: "model",
            align: { y: { share: held.share } },
            facing: heldFrame,
          },
          aperture: grip,
          length: held.length,
        }),
      ),
    ]),
    relations: [
      {
        type: "apart", things: ["handle"],
        // The housing is open round its fan, so the handle must miss that as well.
        from: ["flywheel", ...(fan === undefined ? [] : ["fan", "fanAxle", "fanStay-left", "fanStay-right"])],
      },
      { type: "apart", things: ["seat"], from: plates.map(({ name }) => `${name}Plate`) },
      { type: "apart", things: ["rearFoot"], from: ["frontFoot"] },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
