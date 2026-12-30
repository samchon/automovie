import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { sidesAlike } from "../contact-surfaces/sidesAlike";
import type { AutoMovieArchetypeDrawbridge } from "../../models/architecture/structure/AutoMovieArchetypeDrawbridge";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { MOST_COPIES } from "../authored-measures/MOST_COPIES";
import { countLimit } from "../authored-measures/countLimit";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { withReference } from "../authored-measures/withReference";
import { touching } from "../contact-surfaces/touching";
import { declareBars } from "../vehicle-structures/declareBars";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { DRAWBRIDGE_BUILD } from "./DRAWBRIDGE_BUILD";
import { DRAWBRIDGE_COLORS } from "./DRAWBRIDGE_COLORS";
import { DRAWBRIDGE_REFERENCE } from "./DRAWBRIDGE_REFERENCE";
import { DRAWBRIDGE_UNITS } from "./DRAWBRIDGE_UNITS";
import { drawbridgeFit } from "./drawbridgeFit";

/**
 * A leaf of cross planks on three beams that turns on a round timber at its heel.
 *
 * The timber's top is level with the planks and its near side with the sill's face,
 * so the leaf neither passes behind that face nor leaves a gap as it goes up.
 */
export function createDrawbridgeArchetype(
  params: AutoMovieArchetypeDrawbridge.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeDrawbridge.Affordance, Dimension> {
  const { location, id, build: made, colors: chosen, ...fixed } = params;
  const { planks, joint, sill, rest } = { ...DRAWBRIDGE_BUILD, ...made };
  const colors = { ...DRAWBRIDGE_COLORS, ...chosen };
  const count = quantity<Dimension>("planks");
  const enabled = { operator: ">", left: count, right: 0 } as const;
  const length = quantity<Dimension>("length");
  const width = quantity<Dimension>("width");
  const plank = quantity<Dimension>("plank");
  const beam = quantity<Dimension>("beam");
  const beamDepth = quantity<Dimension>("beamDepth");
  const pin = quantity<Dimension>("pin");
  const radius = scaled<Dimension>(0.5, pin);
  /** The planks and the beams reach from the round timber to the toe. */
  const run = difference<Dimension>(length, pin);
  const under = scaled<Dimension>(-1, sum<Dimension>(plank, beamDepth));
  const side = scaled<Dimension>(0.5, difference<Dimension>(width, beam));
  const axis = { y: scaled<Dimension>(-1, radius), z: radius };
  const beams = [
    ["leftBeam", side],
    ["middleBeam", 0],
    ["rightBeam", scaled<Dimension>(-1, side)],
  ] as const;
  const timbers = declareBoxes<Dimension>([
    {
      id: "sill",
      size: [width, sill.height, sill.depth],
      on: { part: null },
      by: { y: "max", z: "max" },
      color: colors.sills,
    },
    {
      id: "rest",
      size: [width, rest.height, rest.depth],
      on: { part: null, offset: { y: under, z: length } },
      by: { y: "max", z: "max" },
      color: colors.sills,
    },
    ...beams.map(([name, x]) => ({
      id: name,
      size: [beam, beamDepth, run] as const,
      on: { part: null, offset: { x, y: scaled<Dimension>(-1, plank), z: pin } },
      by: { y: "max", z: "min" } as const,
      color: colors.beams,
    })),
  ]);
  // The pin and beams still move when the draw refuses the planked deck.
  const hinge = {
    id: "leaf",
    kind: "hinge",
    at: {
      part: null,
      offset: axis,
      facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
    },
    travel: quantity<Dimension>("raise"),
    rides: null,
  } as const;
  const beamIds = beams.map(([name]) => name);
  return {
    type: "model",
    rig: { symmetries: sidesAlike([["leftCorner", "rightCorner"]]) },
    location,
    id: id ?? "drawbridge",
    name: "drawbridge",
    draw: withReference<Dimension>(
      {
        family: "drawbridge",
        units: { ...DRAWBRIDGE_UNITS, planks: "" },
        seed,
        fixed: { ...fixed, joint, planks },
        laws: { beamDepth: scaled<Dimension>(1, beam) },
        limits: {
          planks: countLimit(1, "Planks carry who crosses the bridge.", MOST_COPIES),
          joint: { unit: "m", minimum: 0, maximum: null, source: "The planks must not overlap." },
          beamDepth: authoredLimit<Dimension>("m", "The beams have a height."),
          raise: {
            ...authoredLimit<Dimension>("degrees", "The leaf goes up as far as upright."),
            maximum: 90,
          },
        },
        constraints: drawbridgeFit(joint),
      },
      DRAWBRIDGE_REFERENCE,
    ),
    parts: [
      ...timbers.parts,
      ...declareBars<Dimension>([
        {
          id: "pin",
          radius,
          from: { part: null, offset: { ...axis, x: scaled<Dimension>(-0.5, width) } },
          to: { part: null, offset: { ...axis, x: scaled<Dimension>(0.5, width) } },
          color: colors.pin,
        },
      ]),
      {
        id: "plank",
        enabled,
        color: colors.planks,
        shape: {
          type: "box",
          width,
          height: plank,
          depth: difference<Dimension>({ operator: "/", left: run, right: count }, quantity<Dimension>("joint")),
        },
      },
    ],
    connections: [
      ...timbers.connections,
      { enabled, parent: { part: null }, child: { part: "plank", align: { y: "max" } } },
    ],
    repeats: [
      {
        enabled,
        parts: ["plank"],
        at: { part: null, offset: { z: pin } },
        course: { type: "line", along: "z", align: "min", length: run, space: "around" },
        count,
      },
    ],
    joints: [
      { ...hinge, enabled, carries: ["pin", "plank", ...beamIds] },
      { ...hinge, enabled: difference<Dimension>(1, enabled), carries: ["pin", ...beamIds] },
    ],
    sites: touching([
      {
        id: "top",
        enabled,
        // From the heel on, over the round timber too.
        at: {
          part: "middleBeam",
          align: { y: "max" },
          offset: { y: plank, z: scaled<Dimension>(-1, radius) },
        },
        width,
        depth: length,
      },
      { id: "heel", at: { part: null } },
      {
        id: "toe",
        at: { part: "middleBeam", align: { y: "max", z: "max" }, offset: { y: plank } },
      },
      ...(
        [
          ["leftCorner", "leftBeam"],
          ["rightCorner", "rightBeam"],
        ] as const
      ).map(([name, part]) => ({
        id: name,
        at: { part, align: { y: "max", z: "max" }, offset: { y: plank } } as const,
      })),
    ]),
    physics: { density: MATERIAL_DENSITIES.oak, material: "wood" },
  };
}

type Dimension = AutoMovieArchetypeDrawbridge.Dimension | "planks";
