import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePlatformBed } from "../../../models/furniture/AutoMovieArchetypePlatformBed";
import { BED_BANDS } from "../../bed-geometry/BED_BANDS";
import type { PartMeasure } from "../mechanism/PartMeasure";
import { blockSolid } from "../mechanism/blockSolid";
import { cornerCopies } from "../mechanism/cornerCopies";
import { cornerGrips } from "../mechanism/cornerGrips";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { heft } from "../mechanism/heft";
import { middling } from "../mechanism/middling";
import { minus } from "../mechanism/minus";
import { plus } from "../mechanism/plus";
import { sized } from "../mechanism/sized";
import { times } from "../mechanism/times";
import { tubeSolid } from "../mechanism/tubeSolid";
import { bedContacts } from "./bedContacts";

/** Declare a mattress on a base before a headboard, on feet where their height is stated. */
export function declarePlatformBedPart(
  params: AutoMovieArchetypePlatformBed.IPartParams = {},
): IAutoMoviePartAssembly {
  const { kind = "single", build: own, footHeight, mass, squeeze, drawings, ...stated } = params;
  const build = { ...AutoMovieArchetypePlatformBed.BUILD, ...own };
  const { mass: usual, thickness } = AutoMovieArchetypePlatformBed.REFERENCE[kind];
  const { width, length, height } = BED_BANDS[kind];
  const size = sized<Exclude<AutoMovieArchetypePlatformBed.Dimension, "mass" | "footHeight">>(
    {
      width: middling(width!),
      length: middling(length!),
      height: middling(height!),
      thickness,
    },
    stated,
  );
  const x: PartMeasure = times(0.5, size.width);
  const z: PartMeasure = times(0.5, size.length);
  const rear: PartMeasure = times(-1, z);
  const support: PartMeasure = minus(size.height, size.thickness);
  const raised: boolean = footHeight !== undefined;
  // The side boards hang below the base of a raised bed.
  const underside: PartMeasure = raised ? plus(footHeight!, build.sideBoardDrop) : 0;
  return declareMechanismPart({
    members: {
      body: {
        solids: {
          mattress: {
            ...blockSolid(
              "polyurethaneFoam",
              [times(-1, x), support, rear],
              [x, size.height, z],
              heft(10),
            ),
            ...(squeeze === undefined ? {} : { yields: squeeze }),
          },
          base: blockSolid("pine", [times(-1, x), underside, rear], [x, support, z], heft(24)),
          headboard: blockSolid(
            "pine",
            [times(-1, x), 0, minus(rear, build.headboardThickness)],
            [x, plus(size.height, build.headboardRise), rear],
            heft(6),
          ),
          ...(raised
            ? {
                boardLeft: blockSolid(
                  "pine",
                  [minus(x, build.sideBoard), footHeight!, rear],
                  [x, underside, z],
                  heft(1.2),
                ),
                boardRight: blockSolid(
                  "pine",
                  [times(-1, x), footHeight!, rear],
                  [plus(times(-1, x), build.sideBoard), underside, z],
                  heft(1.2),
                ),
                foot: tubeSolid("pine", [build.footRadius, 0], underside, [0, 0, 0], {
                  copies: cornerCopies(minus(x, build.footInset), minus(z, build.footInset), 0),
                  ...heft(0.3),
                }),
              }
            : {}),
        },
        sites: {
          ...bedContacts(size.width, size.length, size.height),
          ...(raised
            ? cornerGrips(
                minus(x, times(0.5, build.sideBoard)),
                minus(z, build.gripInset),
                plus(footHeight!, times(0.5, build.sideBoard)),
                build.sideBoard,
                "z",
                times(2, build.gripInset),
              )
            : {}),
        },
      },
    },
    pairs: [
      ["leftSide", "rightSide"],
      ...(raised
        ? ([
            ["frontLeftGrip", "frontRightGrip"],
            ["rearLeftGrip", "rearRightGrip"],
          ] as const)
        : []),
    ],
    totalKg: mass ?? usual,
    drawings,
  });
}
