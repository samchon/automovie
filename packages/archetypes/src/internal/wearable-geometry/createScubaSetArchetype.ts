import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeScubaSet } from "../../models/props/equipment/AutoMovieArchetypeScubaSet";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { withReference } from "../authored-measures/withReference";
import { touching } from "../contact-surfaces/touching";
import { SCUBA_SET_REFERENCE } from "./SCUBA_SET_REFERENCE";
import { SCUBA_SET_UNITS } from "./SCUBA_SET_UNITS";

/**
 * A scuba cylinder strapped to a buoyancy jacket, with a valve and a first stage
 * on it and a hose over the diver's right shoulder to the second stage.
 *
 * @todo The hose is three stiff bars. The compiler has no hose that bends between
 *   two parts that move apart; one replaces them with its length and its measured
 *   bending, so that the diver can take the second stage in hand.
 */
export function createScubaSetArchetype(
  params: AutoMovieArchetypeScubaSet.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeScubaSet.Affordance,
  Dimension
> {
  const { location, id, ...fixed } = params;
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
  const hose: readonly Bind<IAutoMovieModelAnchor>[] = [
    { part: "first-stage" },
    {
      part: null,
      offset: {
        x: hoseSide,
        y: sum<Dimension>(halfLength, quantity<Dimension>("valveHeight")),
        z: sum<Dimension>(plateDepth, scaled<Dimension>(0.5, diameter)),
      },
    },
    { part: null, offset: { x: hoseSide, y: mouth.y, z: mouth.z } },
    { part: "second-stage" },
  ];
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
        color: "#c8cdd1",
      },
      {
        id: "jacket",
        shape: {
          type: "box",
          width: quantity<Dimension>("jacketWidth"),
          height: quantity<Dimension>("jacketHeight"),
          depth: quantity<Dimension>("jacketDepth"),
        },
        color: DARK,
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
        color: DARK,
      },
      {
        id: "valve",
        shape: {
          type: "cylinder",
          radius: scaled<Dimension>(0.5, quantity<Dimension>("valveDiameter")),
          height: quantity<Dimension>("valveHeight"),
        },
        color: METAL,
      },
      {
        id: "first-stage",
        shape: {
          type: "sphere",
          radius: scaled<Dimension>(0.5, quantity<Dimension>("firstDiameter")),
        },
        color: METAL,
      },
      {
        id: "second-stage",
        shape: {
          type: "cylinder",
          radius: scaled<Dimension>(0.5, quantity<Dimension>("secondDiameter")),
          height: quantity<Dimension>("secondDepth"),
        },
        color: DARK,
      },
      ...hose.slice(1).map(
        (to, index): Bind<IAutoMovieModelElement> => ({
          id: `hose-${index + 1}`,
          shape: {
            type: "strut",
            radius: scaled<Dimension>(0.5, quantity<Dimension>("hoseDiameter")),
            round: true,
            from: hose[index]!,
            to,
          },
          color: DARK,
        }),
      ),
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
    ],
    relations: [
      { type: "on", things: ["valve"], of: "cylinder" },
      {
        type: "apart",
        things: ["hose-1", "hose-2", "hose-3", "second-stage"],
        from: ["cylinder", "jacket"],
      },
    ],
    sites: touching([
      {
        id: "wear",
        kind: "socket",
        at: {
          part: "jacket",
          align: { z: "min" },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
      },
      {
        id: "regulator",
        kind: "socket",
        at: { part: null, offset: mouth },
      },
    ]),
    physics: { mass: { dimension: "mass" }, material: "steel" },
  };
}
type Dimension = AutoMovieArchetypeScubaSet.Dimension;

type Bind<Value> = IAutoMovieModelDeclaration.IBind<Value, Dimension>;
const DARK = "#1f2a36";

const METAL = "#6b7177";
