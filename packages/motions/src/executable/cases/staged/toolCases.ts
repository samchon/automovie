import { AutoMovieArchetypeHammer, AutoMovieArchetypeScrewdriver, AutoMovieArchetypeWall, AutoMovieArchetypeWoodStock } from "@automovie/archetypes";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { onPart } from "../../../internal/statement/onPart";
import { shifted } from "../../../internal/statement/shifted";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { tilted } from "../../../internal/whole-body/tilted";
import { AutoMovieMotionToolUse } from "../../../templates/interaction/handling/AutoMovieMotionToolUse";
import { AXES } from "./AXES";
import type { IStagedCase } from "./IStagedCase";
import { barGrip } from "./barGrip";
import { bodySeen as seen } from "./bodySeen";
import { companyCase } from "./companyCase";
import { inHand } from "./inHand";
import { propAct } from "./propAct";
import type { tableAt } from "./tableAt";
import { workBench } from "./workBench";

/**
 * A hammer that beats on a plank and a screwdriver that turns at a wall, each in the right hand for
 * four alike strokes. A saw is shown by `craftCases` and a spatula that stirs by `kitchenCases`.
 *
 * Both tools begin and end their strokes on the work. All sizes, places, degrees and seconds are chosen.
 */
export function toolCases(): readonly IStagedCase[] {
  return [hammers(), screws()];
}

const PLANK = AutoMovieArchetypeWoodStock.REFERENCE.board;

/** The face lies on the wood, swings back over the wrist and comes down again, while the left palm keeps the plank. */
function hammers(): IStagedCase {
  const top: number = workBench.TOP + PLANK.thickness;
  const spot: IAutoMovieVector3 = { x: -0.2, y: top, z: 0.5 };
  return worked("hammer", {
    tool: AutoMovieArchetypeHammer.create({ location: here(), id: "tool", length: 0.33, gripDiameter: 2 * RADIUS, mass: 0.7, headMass: 0.45 }), period: 0.6, on: spot, out: AXES.up, hold: propAct.nearly(15),
    tables: [workBench()], work: () => [placeModel({ declaration: AutoMovieArchetypeWoodStock.create({ location: here(), id: "plank", kind: "board", ...PLANK }), at: { x: 0, y: workBench.TOP, z: 0.5 }, fixed: true })],
    // Back over the wrist, the face looks ahead.
    places: [[0.6, facing(shifted(worldAt(spot), { y: 0.22, z: -0.08 }, turnedBy("x", -60)))], [1, facing(worldAt(spot))]],
    also: propAct.steadies("steadies", "left", at(STAGE_START.id, 0.3), { a: onPart("a", "leftPalm"), b: facing(worldAt({ x: 0.2, y: top, z: 0.45 })), hold: tilted(20) }, 0.6, "works/done"),
  });
}

/** The point turns a screw, comes out of it, turns back in the air and goes in again. */
function screws(): IStagedCase {
  const spot: IAutoMovieVector3 = { x: -0.2, y: 1.15, z: 0.6 };
  /** The tool points ahead, turned to the right about its own length, some metres off the wall. */
  const turned = (degrees: number, off: number) => shifted(shifted(worldAt(spot), { z: -off }, turnedBy("x", 90)), undefined, turnedBy("y", degrees));
  return worked("screwdriver", {
    tool: AutoMovieArchetypeScrewdriver.create({ location: here(), id: "tool", length: 0.24, blade: 0.13, tipLength: 0.008, tipThickness: 0.0016, gripDiameter: 2 * RADIUS, mass: 0.14 }), period: 0.8, on: spot, out: AXES.ahead, hold: propAct.SQUARE,
    tables: [], work: () => [placeModel({ declaration: AutoMovieArchetypeWall.create({ location: here(), id: "wall", kind: "full", height: 2.2, length: 1, thickness: 0.1, mass: 150 }), at: { x: 0, y: 0, z: spot.z + 0.05 }, facing: 180, fixed: true })],
    places: [[0.45, turned(60, 0)], [0.6, turned(60, OUT)], [0.85, turned(0, OUT)], [1, turned(0, 0)]], also: [],
  });
}

interface IWork {
  readonly tool: Parameters<typeof inHand.loose>[0];

  /** Seconds of a stroke. */
  readonly period: number;

  /** Where the tool meets the work, and the direction in which it is seen to stay there. */
  readonly on: IAutoMovieVector3;
  readonly out: IAutoMovieVector3;
  readonly hold: NonNullable<Parameters<typeof propAct.comes>[3]>;

  /** Places of the working face and the share of a stroke at which it is there. The last one is where a stroke begins. */
  readonly places: readonly (readonly [share: number, place: Parameters<typeof propAct.comes>[1]])[];
  readonly tables: readonly tableAt.ITable[];
  readonly work: () => readonly IPlacedModel[];
  readonly also: ReturnType<companyCase.ICompany["does"]>;
}

/** One tool from where it hangs in the hand to its work, through its strokes, and back beside the body. */
function worked(name: string, { tool, period, on, out, hold, places, tables, work, also }: IWork): IStagedCase {
  const face = onPart("tool", "face");
  const [first, ...others] = places.map(([share, target]) => {
    const { arrives: _, ...place } = propAct.comes(face, target, 0, hold);
    return { ...place, share, sets: null };
  });
  return companyCase(`tool-${name}`, {
    seconds: 0.3 + 0.6 + COUNT * period + 0.5 + 0.3, tables, things: () => [...work(), inHand.loose(tool)],
    does: () => [
      // The knuckles lead the way of the face.
      inHand.holds("tool", barGrip.join("right", { on: shifted(onPart("tool", "grip"), undefined, turnedBy("x", 90)), radius: RADIUS, hold: "firm" })),
      AutoMovieMotionToolUse.useTool({
        id: "works", location: here(), from: at(STAGE_START.id, 0.3), bearings: [], balanced: [], ready: propAct.comes(face, places.at(-1)![1], 0.6, hold),
        stroke: { places: [first!, ...others], touches: [], period: { least: period, most: period }, count: COUNT }, returns: null,
      }),
      propAct.home(at("works/done")), ...also,
      ...["works/ready", "works/done"].map((when) => seen.past(face, worldAt(on), out, when, { least: -0.002, most: 0.002 })),
    ],
  });
}

const COUNT: number = 4;

/** Metres from the middle line of both handles to their surface, and by which the point comes out of the screw. */
const RADIUS: number = 0.016;
const OUT: number = 0.008;
