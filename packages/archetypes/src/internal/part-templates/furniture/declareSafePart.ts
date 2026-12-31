import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeSafe } from "../../../models/furniture/AutoMovieArchetypeSafe";
import { MOST_COPIES } from "../../authored-measures/MOST_COPIES";
import type { IPartContact } from "../mechanism/IPartContact";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
import { blockSolid } from "../mechanism/blockSolid";
import { caseSolids } from "../mechanism/caseSolids";
import { catching } from "../mechanism/catching";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { facing } from "../mechanism/facing";
import { gripContact } from "../mechanism/gripContact";
import { heft } from "../mechanism/heft";
import { memberGroup } from "../mechanism/memberGroup";
import { minus } from "../mechanism/minus";
import { padContact } from "../mechanism/padContact";
import { plus } from "../mechanism/plus";
import { releasing } from "../mechanism/releasing";
import { roundContact } from "../mechanism/roundContact";
import { sized } from "../mechanism/sized";
import { times } from "../mechanism/times";
import { tubeSolid } from "../mechanism/tubeSolid";

/**
 * Declare a hollow steel safe with its back at `Z = 0`, whose door fills its frame.
 *
 * The bolts hold the shut door until the lever has drawn them in, and the lock holds the lever
 * level until its combination is dialled.
 */
export function declareSafePart(params: AutoMovieArchetypeSafe.IPartParams = {}): IAutoMoviePartAssembly {
  const { hinge = "left", shelves: asked = 0, build, handleTurn, mass, drawings, ...stated } =
    params;
  const { mass: usual, handleTurn: turn, ...reference } = AutoMovieArchetypeSafe.REFERENCE;
  const size = sized<Exclude<AutoMovieArchetypeSafe.Dimension, "mass" | "handleTurn">>(reference, stated);
  const { height, width, depth, clearHeight, clearWidth, door, wall } = size;
  /** The hinge is on this side, and the free edge on the other. */
  const sign: 1 | -1 = hinge === "right" ? 1 : -1;
  const x: PartMeasure = times(0.5, width);
  const back: PartMeasure = minus(depth, door);
  const stile: PartMeasure = times(0.5, clearWidth);
  const rail: PartMeasure = times(0.5, minus(height, clearHeight));
  const crown: PartMeasure = minus(height, rail);
  const inner: PartMeasure = minus(width, times(2, wall));
  const hollow: PartMeasure = minus(back, wall);
  const middle: PartMeasure = plus(wall, times(0.5, hollow));
  const radius: PartMeasure = times(0.5, size.handleDiameter);
  const stand: PartMeasure = plus(depth, plus(size.handleClearance, radius));
  /** The spindle and the dial stand on one line, in from the free edge. */
  const line: PartMeasure = times(sign, minus(size.handleInset, stile));
  const spindle: PartPoint = [line, size.handleHeight, stand];
  const dial: PartPoint = [line, size.dialHeight, plus(depth, size.dialDepth)];
  const thrown: number = handleTurn ?? turn;

  const sites: Record<string, IPartContact> = {
    inside: padContact([inner, hollow], [0, wall, middle], facing("+y")),
    top: padContact([inner, hollow], [0, height, middle], facing("+y")),
  };
  const room: PartMeasure = minus(height, times(2, wall));
  const shelf = { dimension: "{shelf}" } as const;
  const over: PartMeasure = plus(
    plus(wall, times({ operator: "/", left: shelf, right: plus(asked, 1) }, room)),
    times(0.5, size.shelfThickness),
  );
  const board = blockSolid(
    "steel",
    [times(-0.5, inner), minus(over, size.shelfThickness), wall],
    [times(0.5, inner), over, back],
    heft(20),
  );
  const top = padContact([inner, hollow], [0, over, middle], facing("+y"));
  const frame = (low: PartPoint, high: PartPoint, kg: number): IPartSolid =>
    blockSolid("steel", low, high, heft(kg));
  return declareMechanismPart({
    members: {
      body: {
        solids: {
          ...caseSolids(
            "steel",
            [times(-1, x), 0, 0],
            [x, height, back],
            wall,
            ["left", "right", "back", "bottom", "roof"],
            heft(50),
          ),
          stileLeft: frame([stile, 0, back], [x, height, depth], 25),
          stileRight: frame([times(-1, x), 0, back], [times(-1, stile), height, depth], 25),
          railTop: frame([times(-1, stile), crown, back], [stile, height, depth], 13),
          railBottom: frame([times(-1, stile), 0, back], [stile, rail, depth], 13),
        },
        sites,
      },
      door: {
        joint: {
          type: "hinge",
          at: [times(sign, stile), times(0.5, height), depth],
          turn: facing(sign === 1 ? "+y" : "-y", sign === 1 ? "-x" : "+x"),
          range: [0, size.swing],
        },
        solids: { leaf: frame([times(-1, stile), rail, back], [stile, crown, depth], 160) },
      },
      handle: {
        on: "door",
        // From level, pointing at the hinge, it goes down.
        joint: {
          type: "hinge",
          at: spindle,
          turn: facing(sign === 1 ? "-z" : "+z", sign === 1 ? "+x" : "-x"),
          range: [0, thrown],
        },
        solids: {
          spindle: tubeSolid(
            "steel",
            [radius, 0],
            minus(stand, depth),
            [line, size.handleHeight, depth],
            { turn: facing("+z"), ...heft(0.3) },
          ),
          lever: tubeSolid("steel", [radius, 0], size.handleLength, spindle, {
            turn: facing(sign === 1 ? "+x" : "-x"),
            ...heft(0.5),
          }),
        },
        sites: {
          handleGrip: gripContact(
            size.handleLength,
            radius,
            [plus(line, times(0.5, times(sign, size.handleLength))), size.handleHeight, stand],
            facing("+z", "+x"),
          ),
        },
      },
      dial: {
        on: "door",
        joint: { type: "hinge", at: dial, turn: facing("+z"), range: "endless" },
        solids: {
          knob: tubeSolid(
            "steel",
            [times(0.5, size.dialDiameter), 0],
            size.dialDepth,
            [line, size.dialHeight, depth],
            { turn: facing("+z"), ...heft(0.5) },
          ),
        },
        sites: { dialFace: roundContact(times(0.5, size.dialDiameter), dial, facing("+z")) },
      },
    },
    channels: [releasing("combination")],
    couplings: [
      catching("door", "handle", times(build?.release ?? AutoMovieArchetypeSafe.BUILD.release, thrown)),
      catching("handle", "combination"),
    ],
    totalKg: mass ?? usual,
    drawings,
    groups: [{
      count: { name: "shelves", value: asked, least: 0, most: MOST_COPIES, reason: "A safe can be one space." },
      index: "shelf", first: 1,
      each: memberGroup({
        members: { body: { solids: { "shelf{shelf}": board }, sites: { "shelf{shelf}": top } } },
      }),
    }],
  });
}
