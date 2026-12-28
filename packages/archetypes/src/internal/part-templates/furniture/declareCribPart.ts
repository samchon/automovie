import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeCrib as Crib } from "../../../models/furniture/AutoMovieArchetypeCrib";
import { BED_BANDS } from "../../bed-geometry/BED_BANDS";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
import { blockSolid } from "../mechanism/blockSolid";
import { boxSolid } from "../mechanism/boxSolid";
import { cornerCopies } from "../mechanism/cornerCopies";
import { cornerGrips } from "../mechanism/cornerGrips";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { facing } from "../mechanism/facing";
import { gripContact } from "../mechanism/gripContact";
import { heft } from "../mechanism/heft";
import { middling } from "../mechanism/middling";
import { minus } from "../mechanism/minus";
import { padContact } from "../mechanism/padContact";
import { plus } from "../mechanism/plus";
import { sized } from "../mechanism/sized";
import { times } from "../mechanism/times";
import { tubeSolid } from "../mechanism/tubeSolid";

type Dimension = Exclude<Crib.Dimension, "mass">;

/** Declare a mattress on its support inside four slatted sides between corner posts. */
export function declareCribPart(params: Crib.IPartParams = {}): IAutoMoviePartAssembly {
  const { build: own, sideSlats = 17, endSlats = 9, mass, drawings, ...stated } = params;
  const build = { ...Crib.BUILD, ...own };
  const { bar, post, deck, slat } = build;
  const listed: Record<string, number> = {};
  for (const [name, figure] of Object.entries(BED_BANDS.crib)) listed[name] = middling(figure);
  const size = sized<Dimension>(listed, stated);
  const { width, length, height, rail, thickness } = size;
  const support: PartMeasure = minus(height, rail);
  const under: PartMeasure = minus(support, deck);
  const x: PartMeasure = times(0.5, width);
  const z: PartMeasure = times(0.5, length);
  /** The middles of the side and the end frames, which stand outside the mattress. */
  const sideX: PartMeasure = plus(x, 0.5 * bar);
  const endZ: PartMeasure = plus(z, 0.5 * bar);
  const crown: PartMeasure = minus(height, 0.5 * bar);

  const sides: Record<string, PartPoint> = {};
  const ends: Record<string, PartPoint> = {};
  const place = (index: number, count: number, span: PartMeasure): PartMeasure =>
    times((index + 0.5) / count - 0.5, span);
  for (let index = 0; index < sideSlats; ++index) {
    const at: PartMeasure = place(index, sideSlats, length);
    sides[`left${index}`] = [sideX, support, at];
    sides[`right${index}`] = [times(-1, sideX), support, at];
  }
  for (let index = 0; index < endSlats; ++index) {
    const at: PartMeasure = place(index, endSlats, width);
    ends[`front${index}`] = [at, support, endZ];
    ends[`rear${index}`] = [at, support, times(-1, endZ)];
  }
  const slats = (copies: Readonly<Record<string, PartPoint>>): IPartSolid =>
    tubeSolid("beech", [0.5 * slat, 0], minus(rail, bar), [0, 0, 0], { copies, ...heft(0.16) });
  const hold = (sign: 1 | -1) =>
    gripContact(
      length,
      0.5 * bar,
      [times(sign, sideX), crown, 0],
      facing(sign === 1 ? "+x" : "-x", "+z"),
    );
  return declareMechanismPart({
    members: {
      body: {
        solids: {
          support: blockSolid(
            "beech",
            [times(-1, x), under, times(-1, z)],
            [x, support, z],
            heft(6),
          ),
          mattress: blockSolid(
            "polyurethaneFoam",
            [times(-1, x), support, times(-1, z)],
            [x, plus(support, thickness), z],
            heft(4),
          ),
          post: boxSolid("beech", [post, height, post], [0, 0, 0], {
            copies: cornerCopies(plus(x, 0.5 * post), plus(z, 0.5 * post), times(0.5, height)),
            ...heft(1.2),
          }),
          railSide: tubeSolid("beech", [0.5 * bar, 0], length, [0, 0, 0], {
            turn: facing("+z"),
            copies: {
              left: [sideX, crown, times(-1, z)],
              right: [times(-1, sideX), crown, times(-1, z)],
            },
            ...heft(0.5),
          }),
          railEnd: tubeSolid("beech", [0.5 * bar, 0], width, [0, 0, 0], {
            turn: facing("+x"),
            copies: {
              front: [times(-1, x), crown, endZ],
              rear: [times(-1, x), crown, times(-1, endZ)],
            },
            ...heft(0.3),
          }),
          baseSide: boxSolid("beech", [bar, deck, length], [0, 0, 0], {
            copies: {
              left: [sideX, minus(support, 0.5 * deck), 0],
              right: [times(-1, sideX), minus(support, 0.5 * deck), 0],
            },
            ...heft(0.6),
          }),
          baseEnd: boxSolid("beech", [width, deck, bar], [0, 0, 0], {
            copies: {
              front: [0, minus(support, 0.5 * deck), endZ],
              rear: [0, minus(support, 0.5 * deck), times(-1, endZ)],
            },
            ...heft(0.3),
          }),
          slatSide: slats(sides),
          slatEnd: slats(ends),
        },
        sites: {
          top: padContact([width, length], [0, plus(support, thickness), 0], facing("+y")),
          leftRailGrip: hold(1),
          rightRailGrip: hold(-1),
          ...cornerGrips(
            sideX,
            minus(z, build.gripInset),
            minus(support, 0.5 * deck),
            deck,
            "z",
            2 * build.gripInset,
          ),
        },
      },
    },
    pairs: [
      ["leftRailGrip", "rightRailGrip"],
      ["frontLeftGrip", "frontRightGrip"],
      ["rearLeftGrip", "rearRightGrip"],
    ],
    totalKg: mass ?? Crib.REFERENCE.mass,
    drawings,
  });
}
