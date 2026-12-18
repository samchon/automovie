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
import { deriveArmourSize } from "./deriveArmourSize";
import { halveArmourSize } from "./halveArmourSize";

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
      : deriveArmourSize(
          [
            { factor: 2, powers: { radius: 1 } },
            { factor: 2, powers: { thickness: 1 } },
          ],
          { radius: measure.forearmRadius, thickness },
        );
  const depth: number = measure === undefined ? values.depth : width;
  const cuff: number = deriveArmourSize(
    [{ factor: 1 / 3, powers: { height: 1 } }],
    { height },
  );
  const fingers: number = deriveArmourSize(
    [{ factor: 1 - ARMOUR_PALM_SHARE, powers: { height: 1 } }],
    { height },
  );
  const palm: number = deriveArmourSize(
    [{ factor: 3 / 4, powers: { depth: 1 } }],
    { depth },
  );
  const thumb: number = deriveArmourSize(
    [{ factor: 1 / 4, powers: { depth: 1 } }],
    { depth },
  );
  const back: number = deriveArmourSize(
    [
      { factor: 1, powers: { height: 1 } },
      { factor: -1, powers: { cuff: 1 } },
      { factor: -1, powers: { fingers: 1 } },
    ],
    { height, cuff, fingers },
  );
  /** A length short of one wall. */
  const short = (length: number): number =>
    deriveArmourSize(
      [
        { factor: 1, powers: { length: 1 } },
        { factor: -1, powers: { thickness: 1 } },
      ],
      { length, thickness },
    );
  return {
    parts: [
      {
        id: "cuff",
        ...ARMOUR_PLATE,
        shape: armourSleeve(
          cuff,
          halveArmourSize(width),
          halveArmourSize(depth),
          thickness,
          measure !== undefined,
        ),
      },
      box("hand", width, back, palm, thickness),
      box("fingers", width, short(fingers), palm, thickness),
      {
        id: "fingertips",
        ...ARMOUR_PLATE,
        shape: { type: "box", width, height: thickness, depth: palm },
      },
      box("thumb", halveArmourSize(width), short(cuff), thumb, thickness),
      {
        id: "thumb-tip",
        ...ARMOUR_PLATE,
        shape: {
          type: "box",
          width: halveArmourSize(width),
          height: thickness,
          depth: thumb,
        },
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { y: halveArmourSize(height) } },
        child: { part: "cuff", align: { y: "max" } },
      },
      {
        parent: {
          part: "cuff",
          align: { y: "min" },
          offset: { z: -halveArmourSize(thumb) },
        },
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
  const inner = (outer: number): number =>
    deriveArmourSize(
      [
        { factor: 0.5, powers: { outer: 1 } },
        { factor: -1, powers: { wall: 1 } },
      ],
      { outer, wall },
    );
  const across: number = inner(width);
  const along: number = inner(depth);
  const half = { x: halveArmourSize(width), z: halveArmourSize(depth) };
  return {
    id,
    ...ARMOUR_PLATE,
    shape: {
      type: "loft",
      closed: true,
      outer: [0, height].map((y) => ring(y, half.x, half.z)),
      inner: [0, height].map((y) => ring(y, across, along)),
    },
  };
}
