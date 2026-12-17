import type {
  IAutoMovieBodyMeasure,
  IAutoMovieModelElement,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeArmour } from "../../weapons/AutoMovieArchetypeArmour";
import { ARMOUR_PALM_SHARE } from "./ARMOUR_PALM_SHARE";
import { ARMOUR_PLATE } from "./ARMOUR_PLATE";
import type { IArmourShell } from "./IArmourShell";
import { armourSleeve } from "./armourSleeve";

/**
 * A gauntlet, the hand hanging down: a cuff over the upper third, the back of
 * the hand, mitten fingers closed at their tip and a thumb on the `+Z` side, as
 * a hand lies at rest. The fingers part from the back at the palm's measured
 * share of the hand. The cuff and the boxes of the hand are coarse authored
 * envelopes, not a measured hand.
 *
 * @param measure The wearer's measures in metres; absent for a catalogue piece.
 */
export function declareGauntlet(
  values: Readonly<Record<AutoMovieArchetypeArmour.Dimension, number>>,
  measure: IAutoMovieBodyMeasure | undefined,
): IArmourShell {
  const { thickness } = values;
  const height: number = measure === undefined ? values.height : measure.hand;
  const width: number =
    measure === undefined
      ? values.width
      : 2 * (measure.forearmRadius + thickness);
  const depth: number = measure === undefined ? values.depth : width;
  const cuff: number = height / 3;
  const fingers: number = height * (1 - ARMOUR_PALM_SHARE);
  const palm: number = (3 / 4) * depth;
  const thumb: number = depth / 4;
  return {
    parts: [
      {
        id: "cuff",
        ...ARMOUR_PLATE,
        shape: armourSleeve(
          cuff,
          width / 2,
          depth / 2,
          thickness,
          measure !== undefined,
        ),
      },
      box("hand", width, height - cuff - fingers, palm, thickness),
      box("fingers", width, fingers - thickness, palm, thickness),
      {
        id: "fingertips",
        ...ARMOUR_PLATE,
        shape: { type: "box", width, height: thickness, depth: palm },
      },
      box("thumb", width / 2, height / 3 - thickness, thumb, thickness),
      {
        id: "thumb-tip",
        ...ARMOUR_PLATE,
        shape: {
          type: "box",
          width: width / 2,
          height: thickness,
          depth: thumb,
        },
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { y: height / 2 } },
        child: { part: "cuff", align: { y: "max" } },
      },
      {
        parent: { part: "cuff", align: { y: "min" }, offset: { z: -thumb / 2 } },
        child: { part: "hand", align: { y: "max" } },
      },
      {
        parent: { part: "hand", align: { y: "min" } },
        child: { part: "fingers", align: { y: "max" } },
      },
      {
        parent: { part: "fingers", align: { y: "min" } },
        child: { part: "fingertips", align: { y: "max" } },
      },
      {
        parent: { part: "hand", align: { y: "max", z: "max" } },
        child: { part: "thumb", align: { y: "max", z: "min" } },
      },
      {
        parent: { part: "thumb", align: { y: "min" } },
        child: { part: "thumb-tip", align: { y: "max" } },
      },
    ],
    derived: measure === undefined ? {} : { height, width, depth },
  };
}

/** Four walls round a hollow open at both ends, from the part's origin up. */
function box(
  id: string,
  width: number,
  height: number,
  depth: number,
  wall: number,
): IAutoMovieModelElement {
  const ring = (y: number, x: number, z: number): IAutoMovieVector3[] => [
    { x, y, z },
    { x: -x, y, z },
    { x: -x, y, z: -z },
    { x, y, z: -z },
  ];
  return {
    id,
    ...ARMOUR_PLATE,
    shape: {
      type: "loft",
      closed: true,
      outer: [0, height].map((y) => ring(y, width / 2, depth / 2)),
      inner: [0, height].map((y) => ring(y, width / 2 - wall, depth / 2 - wall)),
    },
  };
}
