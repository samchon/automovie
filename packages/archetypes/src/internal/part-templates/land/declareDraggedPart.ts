import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeDragged } from "../../../models/vehicles/land/AutoMovieArchetypeDragged";
import { vehicleCopies } from "../vehicleCopies";
import { DRAGGED_COLORS } from "../../wheeled-carriages/DRAGGED_COLORS";
import { DRAGGED_CONSTRAINTS } from "../../wheeled-carriages/DRAGGED_CONSTRAINTS";
import { DRAGGED_LIMITS } from "../../wheeled-carriages/DRAGGED_LIMITS";
import { DRAGGED_REFERENCE } from "../../wheeled-carriages/DRAGGED_REFERENCE";
import { DRAGGED_UNITS } from "../../wheeled-carriages/DRAGGED_UNITS";
import { BY_VOLUME } from "../mechanism/BY_VOLUME";
import type { IPartMember } from "../mechanism/IPartMember";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import { barSolid } from "../mechanism/barSolid";
import { blockSolid } from "../mechanism/blockSolid";
import { boxSolid } from "../mechanism/boxSolid";
import { declareDrawnPart } from "../mechanism/declareDrawnPart";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { facing } from "../mechanism/facing";
import { gripContact } from "../mechanism/gripContact";
import { least } from "../mechanism/least";
import { minus } from "../mechanism/minus";
import { padContact } from "../mechanism/padContact";
import { plus } from "../mechanism/plus";
import { pointContact } from "../mechanism/pointContact";
import { sidePairs } from "../mechanism/sidePairs";
import { sized } from "../mechanism/sized";
import { product } from "../mechanism/product";
import { times } from "../mechanism/times";
import { tubeSolid } from "../mechanism/tubeSolid";

type Size = Readonly<Record<AutoMovieArchetypeDragged.Dimension, PartMeasure>>;
type Paint = Readonly<Record<AutoMovieArchetypeDragged.Colored, string>>;

/** Both sides of a load, `+X` its left. */
const SIDES = [["Left", 1], ["Right", -1]] as const;

/** Declare a load that is drawn along the ground toward `+Z` by the coupling at its front. */
export function declareDraggedPart(params: AutoMovieArchetypeDragged.IPartParams): IAutoMoviePartAssembly {
  const { kind, colors, drawings, tines = { bars: 5, each: 4 }, ...stated } = params;
  const paint: Paint = { ...DRAGGED_COLORS, ...colors };
  return declareDrawnPart<AutoMovieArchetypeDragged.Dimension>(
    {
      family: "dragged",
      units: DRAGGED_UNITS,
      limits: DRAGGED_LIMITS[kind],
      constraints: DRAGGED_CONSTRAINTS[kind],
    },
    sized<AutoMovieArchetypeDragged.Dimension>({ ...DRAGGED_REFERENCE[kind], ...AutoMovieArchetypeDragged.REFERENCE[kind] }, stated),
    (size) =>
      declareMechanismPart({
        members: { body: bodyOf(kind, size, paint) },
        ...(kind === "plough" ? { pairs: sidePairs("Grip") } : {}),
        ...(kind === "harrow" ? { groups: harrowRows(size, tines) } : {}),
        totalKg: size.mass,
        ...(drawings === undefined ? {} : { drawings }),
      }),
  );
}

function bodyOf(
  kind: AutoMovieArchetypeDragged.Kind,
  size: Size,
  paint: Paint,
): IPartMember {
  const hitch = (y: PartMeasure) =>
    pointContact([0, y, times(0.5, size.length)], facing("+y"));
  switch (kind) {
    case "plough": {
      const { solids, sites } = plough(size, paint);
      return { solids, sites: { ...sites, coupling: hitch(size.height) } };
    }
    case "harrow":
      return { solids: harrow(size, paint), sites: { coupling: hitch(size.height) } };
    case "log": {
      const radius: PartMeasure = times(0.5, size.width);
      return {
        solids: {
          log: tubeSolid("oak", [radius, 0], size.length, [0, radius, times(-0.5, size.length)], {
            ...BY_VOLUME,
            color: paint.wood,
            turn: facing("+z"),
          }),
        },
        sites: { coupling: hitch(radius) },
      };
    }
    case "sledge":
      return {
        solids: sledge(size, paint),
        sites: {
          inside: padContact([size.width, size.bedLength], [0, size.height, 0], facing("+y")),
          coupling: hitch(size.height),
        },
      };
  }
}

/**
 * An iron share on the furrow's bottom under a standard, with the mouldboard on its right edge, and
 * a wooden beam and two handles from the head of the standard.
 *
 * The tapered forged share and curved mouldboard sit inside box bounds, so all solids share the
 * published mass by volume.
 */
function plough(size: Size, paint: Paint): Required<Pick<IPartMember, "solids" | "sites">> {
  const { width, length, shareDepth, shareLength, beamRise, standardWidth, handleHeight } = size;
  const iron = { ...BY_VOLUME, color: paint.metal };
  const wood = { ...BY_VOLUME, color: paint.wood };
  const radius: PartMeasure = times(0.5, size.handleDiameter);
  const right: PartMeasure = times(-0.5, width);
  const behind: PartMeasure = times(-1, size.mouldboardBehind);
  const handles: Record<string, IPartSolid> = {};
  for (const [name, sign] of SIDES)
    handles[`handle${name}`] = barSolid(
      "oak",
      [radius, 0],
      [times(times(0.5, sign), standardWidth), beamRise, 0],
      [times(times(0.5, sign), size.handleSpread), handleHeight, times(-0.5, length)],
      wood,
    );
  const hold = (sign: 1 | -1) =>
    gripContact(
      size.gripLength,
      radius,
      [times(times(0.5, sign), size.handleSpread), handleHeight, times(-0.5, length)],
      facing("+y", "+z"),
    );
  return {
    solids: {
      share: blockSolid(
        "wroughtIron",
        [right, 0, times(-0.5, shareLength)],
        [times(0.5, width), shareDepth, times(0.5, shareLength)],
        iron,
      ),
      standard: blockSolid(
        "wroughtIron",
        [times(-0.5, standardWidth), shareDepth, times(-0.5, standardWidth)],
        [times(0.5, standardWidth), beamRise, times(0.5, standardWidth)],
        iron,
      ),
      mouldboard: boxSolid(
        "wroughtIron",
        [size.mouldboardSheet, size.mouldboardHeight, size.mouldboardLength],
        [
          plus(right, times(0.5, size.mouldboardSheet)),
          plus(shareDepth, times(0.5, size.mouldboardHeight)),
          behind,
        ],
        iron,
      ),
      beam: barSolid(
        "oak",
        [times(0.5, size.beamDiameter), 0],
        [0, beamRise, 0],
        [0, size.height, times(0.5, length)],
        wood,
      ),
      ...handles,
    },
    sites: {
      leftGrip: hold(1),
      rightGrip: hold(-1),
      share: padContact([width, shareLength], [0, 0, 0], facing("+y")),
    },
  };
}

/**
 * Bars along the harrow between one across its front and one across its rear, with iron tines
 * through each bar down to the ground.
 */
function harrow(
  size: Size,
  paint: Paint,
): Readonly<Record<string, IPartSolid>> {
  const { width, length, height, barWidth, barHeight } = size;
  const wood = { ...BY_VOLUME, color: paint.wood };
  const run: PartMeasure = minus(length, times(2, barWidth));
  const end: PartMeasure = times(0.5, minus(length, barWidth));

  return {
    frame: boxSolid("oak", [width, barHeight, barWidth], [0, height, end], {
      ...wood,
      copies: { front: [0, height, end], rear: [0, height, times(-1, end)] },
    }),
    bar: boxSolid("oak", [barWidth, barHeight, run], [0, height, 0], { ...wood, copies: {} }),
    tine: tubeSolid(
      "wroughtIron",
      [times(0.5, size.tineDiameter), 0],
      plus(height, times(0.5, barHeight)),
      [0, 0, 0],
      { color: paint.metal, copies: {} },
    ),
  };
}

/** Each bar and each tine stands in the middle of its share of the span. */
function harrowRows(size: Size, tines: AutoMovieArchetypeDragged.ITines): readonly IAutoMoviePartAssembly.IGroup[] {
  const share = (index: PartMeasure, count: number, span: PartMeasure): PartMeasure =>
    product(minus({ operator: "/", left: plus(index, 0.5), right: count }, 0.5), span);
  const x = share({ dimension: "{bar}" }, tines.bars, size.width);
  const z = share({ dimension: "{tine}" }, tines.each, minus(size.length, times(2, size.barWidth)));
  const count = { name: "each", value: tines.each, least: 1, reason: "A bar has a tine to rake with." };
  return [{
    index: "bar",
    count: { name: "bars", value: tines.bars, least: 1, reason: "A bar carries the tines." },
    each: {
      ...vehicleCopies("{bar}", { bar: [x, size.height, 0] }),
      groups: [{ index: "tine", count, each: vehicleCopies("{bar}-{tine}", { tine: [x, 0, z] }) }],
    },
    empty: { groups: [{ index: "tine", count }] },
  }];
}

/** A bed on two supports over the runners, which fill what those leave of the height. */
function sledge(size: Size, paint: Paint): Readonly<Record<string, IPartSolid>> {
  const { width, length, height, bedLength, runnerWidth, runnerHeight } = size;
  const wood = { ...BY_VOLUME, color: paint.wood };
  const under: PartMeasure = minus(height, size.bedThickness);
  const side: PartMeasure = times(0.5, width);
  const solids: Record<string, IPartSolid> = {
    bed: blockSolid(
      "oak",
      [times(-1, side), under, times(-0.5, bedLength)],
      [side, height, times(0.5, bedLength)],
      wood,
    ),
  };
  for (const [name, sign] of SIDES) {
    const beam = (low: PartMeasure, high: PartMeasure, along: PartMeasure): IPartSolid =>
      boxSolid(
        "oak",
        [runnerWidth, minus(high, low), along],
        [times(sign, minus(side, times(0.5, runnerWidth))), times(0.5, plus(low, high)), 0],
        wood,
      );
    solids[`runner${name}`] = beam(0, runnerHeight, length);
    // A bed may reach past its runners, and its supports may not.
    solids[`support${name}`] = beam(runnerHeight, under, least(bedLength, length));
  }
  return solids;
}
