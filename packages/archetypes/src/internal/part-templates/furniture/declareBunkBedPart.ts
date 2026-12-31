import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeBunkBed } from "../../../models/furniture/AutoMovieArchetypeBunkBed";
import { BED_BANDS } from "../../bed-geometry/BED_BANDS";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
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
import { rodRow } from "../mechanism/rodRow";
import { sized } from "../mechanism/sized";
import { times } from "../mechanism/times";
import { tubeSolid } from "../mechanism/tubeSolid";
import { bedContacts } from "./bedContacts";

type Dimension = Exclude<AutoMovieArchetypeBunkBed.Dimension, "mass">;

/**
 * Declare two mattresses between four posts, with a guardrail along each side of the upper one.
 *
 * The rail on `+X` ends at the stile of the ladder, whose rungs reach to the post at the foot.
 */
export function declareBunkBedPart(params: AutoMovieArchetypeBunkBed.IPartParams = {}): IAutoMoviePartAssembly {
  const { build: own, rungs, mass, drawings, ...stated } = params;
  const build = { ...AutoMovieArchetypeBunkBed.BUILD, ...own };
  const { mass: usual, thickness } = AutoMovieArchetypeBunkBed.REFERENCE;
  const listed: Record<string, PartMeasure> = { thickness };
  for (const [name, figure] of Object.entries(BED_BANDS.bunk)) listed[name] = middling(figure);
  const size = sized<Dimension>(listed, stated);
  const { width, length, clearance, gap } = size;
  const { post, bar, rung } = build;
  const x: PartMeasure = times(0.5, width);
  const z: PartMeasure = times(0.5, length);
  const postX: PartMeasure = times(0.5, minus(size.overallWidth, post));
  const postZ: PartMeasure = times(0.5, minus(size.overallLength, post));
  const upper: PartMeasure = plus(clearance, gap);
  const guard: PartMeasure = plus(upper, minus(plus(build.guardMattress, build.guardRise), times(0.5, bar)));
  const rail: PartMeasure = times(2, postZ);
  // The ladder is flush with the outer faces of the posts, clear of both bases.
  const ladderX: PartMeasure = plus(postX, times(0.5, minus(post, rung)));
  const stileZ: PartMeasure = minus(postZ, build.guardGap);
  const step: PartMeasure = minus(build.guardGap, times(0.5, post));

  const grips = { rung: { name: "rung", each: "copy" as const } };
  const ladder = rodRow({
    name: "rung", material: "pine", radius: times(0.5, rung), length: step,
    span: upper, pitch: build.rungSpacing, count: rungs, space: "around",
    ...heft(0.15),
    drawing: drawings?.["body-rung"],
    grip: gripContact(step, times(0.5, rung), [0, times(0.5, step), 0], facing("+z", "+y")),
  });
  const board = (
    material: IPartSolid["material"],
    low: PartMeasure,
    high: PartMeasure,
    kg: number,
  ): IPartSolid =>
    blockSolid(material, [times(-1, x), low, times(-1, z)], [x, high, z], heft(kg));
  const guardrail = (across: PartMeasure, long: PartMeasure): IPartSolid =>
    tubeSolid("pine", [times(0.5, bar), 0], long, [across, guard, times(-1, postZ)], {
      turn: facing("+z"),
      ...heft(0.8),
    });
  return declareMechanismPart({
    members: {
      body: {
        solids: {
          post: boxSolid("pine", [post, size.height, post], [0, 0, 0], {
            copies: cornerCopies(postX, postZ, times(0.5, size.height)),
            ...heft(2),
          }),
          baseLower: board("pine", minus(clearance, build.base), clearance, 11),
          baseUpper: board("pine", minus(upper, build.base), upper, 11),
          mattressLower: board("polyurethaneFoam", clearance, plus(clearance, size.thickness), 11),
          mattressUpper: board("polyurethaneFoam", upper, plus(upper, size.thickness), 11),
          guardLeft: guardrail(postX, minus(rail, build.guardGap)),
          guardRight: guardrail(times(-1, postX), rail),
          ladder: tubeSolid("pine", [times(0.5, rung), 0], guard, [ladderX, 0, stileZ], heft(0.5)),
        },
        sites: {
          ...bedContacts(width, length, plus(clearance, size.thickness)),
          upperTop: padContact([width, length], [0, plus(upper, size.thickness), 0], facing("+y")),
          guardGrip: gripContact(
            rail,
            times(0.5, bar),
            [times(-1, postX), guard, 0],
            facing("-x", "+z"),
          ),
          ladderGrip: gripContact(
            guard,
            times(0.5, rung),
            [ladderX, times(0.5, guard), stileZ],
            facing("+x", "+y"),
          ),
          ...cornerGrips(
            minus(x, build.gripSide),
            minus(z, build.gripEnd),
            minus(clearance, times(0.5, build.base)),
            build.base,
            "z",
            times(2, build.gripEnd),
          ),
        },
      },
    },
    fixtures: {
      rungs: {
        part: ladder,
        by: { at: [ladderX, 0, stileZ], turn: facing("+z", "+y") },
        ports: grips,
        sites: grips,
      },
    },
    pairs: [
      ["leftSide", "rightSide"],
      ["frontLeftGrip", "frontRightGrip"],
      ["rearLeftGrip", "rearRightGrip"],
    ],
    totalKg: mass ?? usual,
    drawings,
  });
}
