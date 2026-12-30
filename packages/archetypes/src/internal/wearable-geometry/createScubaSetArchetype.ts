import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeScubaSet } from "../../models/props/equipment/AutoMovieArchetypeScubaSet";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { withReference } from "../authored-measures/withReference";
import { touching } from "../contact-surfaces/touching";
import { cordOf } from "../yielding-parts/cordOf";
import { sheetOf } from "../yielding-parts/sheetOf";
import { SCUBA_SET_COLORS } from "./SCUBA_SET_COLORS";
import { SCUBA_SET_REFERENCE } from "./SCUBA_SET_REFERENCE";
import { SCUBA_SET_UNITS } from "./SCUBA_SET_UNITS";

/**
 * A scuba cylinder strapped to a buoyancy jacket, with a valve and a first stage
 * on it and a hose over the diver's right shoulder to the second stage.
 *
 * A hose whose matter was measured is limp from the first stage on and carries the
 * second stage, which the diver takes in hand. Without it both keep their places.
 */
export function createScubaSetArchetype(
  params: AutoMovieArchetypeScubaSet.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeScubaSet.Affordance,
  Dimension
> {
  const { location, id, hose, sheet, colors: chosen, ...fixed } = params;
  const colors = { ...SCUBA_SET_COLORS, ...chosen };
  const length = quantity<Dimension>("length");
  const diameter = quantity<Dimension>("diameter");
  const plateDepth = quantity<Dimension>("plateDepth");
  const hoseSide = quantity<Dimension>("hoseSide");
  const halfLength = scaled<Dimension>(0.5, length);
  const mouth = {
    x: quantity<Dimension>("mouthSide"),
    y: sum<Dimension>(halfLength, quantity<Dimension>("mouthRise")),
    z: scaled<Dimension>(-1, quantity<Dimension>("mouthReach")),
  };
  // The middle of the first stage, on the valve's top.
  const first = {
    y: sum<Dimension>(halfLength, quantity<Dimension>("valveHeight")),
    z: sum<Dimension>(plateDepth, scaled<Dimension>(0.5, diameter)),
  };
  return {
    type: "model",
    location,
    id: id ?? "scubaSet",
    name: "a scuba set",
    draw: withReference<Dimension>(
      {
        family: "scubaSet",
        units: SCUBA_SET_UNITS,
        seed,
        fixed,
        limits: {
          length: authoredLimit("m", "Supply scuba cylinder length in metres."),
          diameter: authoredLimit("m", "Supply scuba cylinder diameter in metres."),
          mass: authoredLimit("kg", "Supply scuba set mass in kilograms."),
        },
      },
      SCUBA_SET_REFERENCE,
    ),
    parts: [
      {
        id: "cylinder",
        shape: {
          type: "cylinder",
          radius: scaled<Dimension>(0.5, diameter),
          height: length,
        },
        color: colors.cylinder,
      },
      {
        id: "jacket",
        ...sheetOf(sheet, "y", ["wear"]),
        shape: {
          type: "box",
          width: quantity<Dimension>("jacketWidth"),
          height: quantity<Dimension>("jacketHeight"),
          depth: quantity<Dimension>("jacketDepth"),
        },
        color: colors.jacket,
      },
      {
        // It fills the space off the jacket and holds the cylinder's near side.
        id: "plate",
        shape: {
          type: "box",
          width: quantity<Dimension>("bandWidth"),
          height: quantity<Dimension>("bandHeight"),
          depth: sum<Dimension>(plateDepth, scaled<Dimension>(0.25, diameter)),
        },
        color: colors.jacket,
      },
      {
        id: "valve",
        shape: {
          type: "cylinder",
          radius: scaled<Dimension>(0.5, quantity<Dimension>("valveDiameter")),
          height: quantity<Dimension>("valveHeight"),
        },
        color: colors.valve,
      },
      {
        id: "first-stage",
        shape: {
          type: "sphere",
          radius: scaled<Dimension>(0.5, quantity<Dimension>("firstDiameter")),
        },
        color: colors.valve,
      },
      {
        id: "second-stage",
        shape: {
          type: "cylinder",
          radius: scaled<Dimension>(0.5, quantity<Dimension>("secondDiameter")),
          height: quantity<Dimension>("secondDepth"),
        },
        color: colors.regulator,
      },
      {
        // Out to the side, over the shoulder and in to the mouth.
        id: "hose",
        shape: {
          type: "path",
          points: [
            { x: 0, ...first },
            { x: hoseSide, ...first },
            { x: hoseSide, y: mouth.y, z: mouth.z },
            {
              x: mouth.x,
              y: mouth.y,
              z: sum<Dimension>(
                mouth.z,
                scaled<Dimension>(-0.5, quantity<Dimension>("secondDepth")),
              ),
            },
          ],
          radius: scaled<Dimension>(0.5, quantity<Dimension>("hoseDiameter")),
          round: true,
        },
        color: colors.regulator,
        ...cordOf(hose, ["hosePort"], ["second-stage"]),
      },
    ],
    // The plate holds the cylinder's near side. The first stage sits on the valve, and
    // the hose runs from its middle into the second stage.
    fits: [
      { parts: ["plate", "cylinder"], depth: scaled<Dimension>(0.25, diameter) },
      { parts: ["valve", "first-stage", "hose"], depth: scaled<Dimension>(0.5, quantity<Dimension>("firstDiameter")) },
      { parts: ["second-stage", "hose"], depth: scaled<Dimension>(0.5, quantity<Dimension>("secondDepth")) },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "jacket", align: { z: "max" } },
      },
      {
        parent: { part: "jacket", align: { z: "max" } },
        child: { part: "plate", align: { z: "min" } },
      },
      {
        parent: {
          part: "jacket",
          align: { z: "max" },
          offset: { z: plateDepth },
        },
        child: { part: "cylinder", align: { z: "min" } },
      },
      {
        parent: { part: "cylinder", align: { y: "max" } },
        child: { part: "valve", align: { y: "min" } },
      },
      {
        parent: { part: "valve", align: { y: "max" } },
        child: { part: "first-stage" },
      },
      {
        // The mouth takes its back; the rest stands before the diver's face.
        parent: { part: null, offset: mouth, turn: { x: 90 } },
        child: { part: "second-stage", align: { y: "max" } },
      },
      { parent: { part: null }, child: { part: "hose" } },
    ],
    relations: [
      { type: "on", things: ["valve"], of: "cylinder" },
      {
        type: "apart",
        things: ["hose", "second-stage"],
        from: ["cylinder", "jacket"],
      },
    ],
    sites: touching([
      {
        id: "wear",
        at: {
          part: "jacket",
          align: { z: "min" },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
      },
      {
        id: "regulator",
        at: { part: "second-stage", align: { y: "max" }, axes: "model", facing: UP },
      },
      {
        id: "hosePort",
        at: {
          part: "first-stage",
          axes: "model",
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
      },
    ]),
    physics: { mass: { dimension: "mass" }, material: "steel" },
  };
}
type Dimension = AutoMovieArchetypeScubaSet.Dimension;

/** Upright, as the model stands. */
const UP = {
  out: { x: 0, y: 1, z: 0 },
  along: { x: 1, y: 0, z: 0 },
} as const;
