import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeRunner } from "../../../templates/mechanisms/AutoMovieArchetypeRunner";
import { AutoMovieArchetypeGurney } from "../../../models/furniture/AutoMovieArchetypeGurney";
import { BED_BANDS } from "../../bed-geometry/BED_BANDS";
import type { PartMeasure } from "../mechanism/PartMeasure";
import { boxSolid } from "../mechanism/boxSolid";
import { catching } from "../mechanism/catching";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { heft } from "../mechanism/heft";
import { middling } from "../mechanism/middling";
import { minus } from "../mechanism/minus";
import { plus } from "../mechanism/plus";
import { releasing } from "../mechanism/releasing";
import { sized } from "../mechanism/sized";
import { times } from "../mechanism/times";
import { bedContacts } from "./bedContacts";
import { careRails } from "./careRails";
import { careUndercarriage } from "./careUndercarriage";

type Dimension = Exclude<AutoMovieArchetypeGurney.Dimension, "mass">;

/** Declare a stretcher whose litter lifts, with siderails where its build has them. */
export function declareGurneyPart(
  params: AutoMovieArchetypeGurney.IPartParams = {},
  runner?: typeof AutoMovieArchetypeRunner.part,
): IAutoMoviePartAssembly {
  const { build: own, mass, drawings, ...stated } = params;
  const build = { ...AutoMovieArchetypeGurney.BUILD, ...own };
  const listed: Record<string, PartMeasure> = {};
  for (const [name, figure] of Object.entries(BED_BANDS.gurney)) listed[name] = middling(figure);
  const size = sized<Dimension>(listed, stated);
  const { width, length, litter, thickness } = size;
  const under = careUndercarriage(
    build,
    size,
    // The plates over the casters end where the frame does.
    minus(times(0.5, size.overallWidth), plus(times(0.5, build.casterWidth), times(2, build.casterArm))),
    build.deck,
  );
  const { siderail } = build;
  const top: PartMeasure = plus(litter, thickness);
  return declareMechanismPart({
    members: {
      body: { solids: under.fixed },
      lift: {
        joint: under.lift,
        solids: {
          ...under.raised,
          base: boxSolid(
            "steel",
            [width, build.deck, size.overallLength],
            [0, minus(litter, times(0.5, build.deck)), 0],
            heft(35),
          ),
          mattress: boxSolid(
            "polyurethaneFoam",
            [width, thickness, length],
            [0, plus(litter, times(0.5, thickness)), 0],
            heft(8),
          ),
        },
        sites: bedContacts(width, length, top),
      },
      ...under.members,
      ...(siderail === null
        ? {}
        : careRails({
            width,
            length,
            thickness,
            litter,
            rise: siderail.rise,
            panel: siderail.thickness,
          })),
    },
    fixtures: under.fixtures,
    channels: [
      releasing("brake"),
      ...(siderail === null ? [] : [releasing("leftRailRelease"), releasing("rightRailRelease")]),
    ],
    couplings: [
      ...under.couplings,
      ...(siderail === null
        ? []
        : [
            catching("leftRailDrop", "leftRailRelease"),
            catching("rightRailDrop", "rightRailRelease"),
          ]),
    ],
    opposed: under.opposed,
    pairs: [
      ...under.pairs,
      ["leftSide", "rightSide"],
      ...(siderail === null
        ? []
        : ([
            ["leftRailGrip", "rightRailGrip"],
            ["leftRailDrop", "rightRailDrop"],
            ["leftRailRelease", "rightRailRelease"],
          ] as const)),
    ],
    totalKg: mass ?? AutoMovieArchetypeGurney.REFERENCE.mass,
    drawings,
  }, runner);
}
