import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieBodyMeasure,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeArmour } from "../../models/weapons/AutoMovieArchetypeArmour";
import { DIFFERENCE } from "../model-laws/DIFFERENCE";
import { HALF } from "../model-laws/HALF";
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
      : AutoMovieCoreModelCompiler.derive(
          {
            terms: [
              { factor: 2, powers: { forearm: 1 } },
              { factor: 2, powers: { thickness: 1 } },
            ],
          },
          { forearm: measure.forearmRadius, thickness },
        );
  const depth: number = measure === undefined ? values.depth : width;
  /** A share of the hand's height or depth. */
  const share = (of: number, factor: number): number =>
    AutoMovieCoreModelCompiler.derive(
      { terms: [{ factor, powers: { of: 1 } }] },
      { of },
    );
  const cuff: number = share(height, 1 / 3);
  const fingers: number = share(height, 1 - ARMOUR_PALM_SHARE);
  const palm: number = share(depth, 3 / 4);
  const thumb: number = share(depth, 1 / 4);
  const back: number = AutoMovieCoreModelCompiler.derive(
    {
      terms: [
        { factor: 1, powers: { height: 1 } },
        { factor: -1, powers: { cuff: 1 } },
        { factor: -1, powers: { fingers: 1 } },
      ],
    },
    { height, cuff, fingers },
  );
  /** A length short of one wall. */
  const short = (length: number): number =>
    AutoMovieCoreModelCompiler.derive(DIFFERENCE, { a: length, b: thickness });
  const halfWidth: number = AutoMovieCoreModelCompiler.derive(HALF, {
    a: width,
  });
  return {
    parts: [
      {
        id: "cuff",
        ...ARMOUR_PLATE,
        shape: armourSleeve(
          cuff,
          halfWidth,
          AutoMovieCoreModelCompiler.derive(HALF, { a: depth }),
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
      box("thumb", halfWidth, short(cuff), thumb, thickness),
      {
        id: "thumb-tip",
        ...ARMOUR_PLATE,
        shape: {
          type: "box",
          width: halfWidth,
          height: thickness,
          depth: thumb,
        },
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { y: share(height, 0.5) } },
        child: { part: "cuff", align: { y: "max" } },
      },
      {
        parent: {
          part: "cuff",
          align: { y: "min" },
          offset: { z: share(thumb, -0.5) },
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
  return {
    id,
    ...ARMOUR_PLATE,
    shape: AutoMovieCoreModelCompiler.rectangularTube(width, height, depth, wall),
  };
}
