import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeRowingMachine } from "../../models/gym/AutoMovieArchetypeRowingMachine";

/**
 * A rail on two feet with a sliding seat, a flywheel housing at the front, two
 * tilted foot plates and a handle drawn back along the rail.
 */
export function declareRowingMachine(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeRowingMachine.Dimension>,
  params: AutoMovieArchetypeRowingMachine.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeRowingMachine.Affordance,
  AutoMovieArchetypeRowingMachine.Dimension
> {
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
  const top = { operator: "-", left: seatHeight, right: seatThickness } as const;
  const halfGrip = { operator: "*", left: 0.5, right: handleWidth } as const;
  const handleZ = { operator: "*", left: -1, right: handleInset } as const;
  const back = { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: -1 } };
  const heldFrame = { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } };
  const feet = [
    { name: "rearFoot", end: "min" },
    { name: "frontFoot", end: "max" },
  ] as const;
  const plates = [
    { name: "leftFoot", x: { operator: "*", left: 0.5, right: plateGap }, side: "min" },
    { name: "rightFoot", x: { operator: "*", left: -0.5, right: plateGap }, side: "max" },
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
        color: "#2c2f33",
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
          color: "#2c2f33",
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
        color: "#1d1f22",
        shape: {
          type: "box",
          width: seatWidth,
          height: seatThickness,
          depth: seatDepth,
        },
      },
      {
        id: "flywheel",
        color: "#3a3d42",
        shape: { type: "box", width: caseWidth, height: caseHeight, depth: caseDepth },
      },
      ...plates.map(
        ({ name }): Part => ({
          id: `${name}Plate`,
          color: "#55595f",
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
        color: "#1d1f22",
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
        child: { part: "flywheel", align: { y: "min", z: "max" } },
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
    joints: [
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
      // Both stretcher plates are fixed: pedals without travel.
      ...plates.map(
        ({
          name,
        }): Joint => ({
          id: name,
          kind: "pedal",
          at: { part: `${name}Plate`, align: { z: "min" }, facing: heldFrame },
          width: plateWidth,
          depth: plateHeight,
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
        depth: seatDepth,
        width: seatWidth,
        workingSeat: true,
        // The rower's feet rest on the two stretcher plates.
        footrests: { left: "leftFoot", right: "rightFoot" },
      },
      ...grips.map(
        (
          held,
        ): Site => ({
          id: held.name,
          kind: "bar",
          symmetry: "round",
          at: {
            part: "handle",
            axes: "model",
            align: { y: { share: held.share } },
            facing: heldFrame,
          },
          grip: "power",
          aperture: grip,
          length: held.length,
        }),
      ),
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
