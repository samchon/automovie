import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeHospitalBed } from "../../../models/furniture/AutoMovieArchetypeHospitalBed";
import { BED_BANDS } from "../../bed-geometry/BED_BANDS";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import { blockSolid } from "../mechanism/blockSolid";
import { catching } from "../mechanism/catching";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { facing } from "../mechanism/facing";
import { heft } from "../mechanism/heft";
import { middling } from "../mechanism/middling";
import { minus } from "../mechanism/minus";
import { padContact } from "../mechanism/padContact";
import { plus } from "../mechanism/plus";
import { releasing } from "../mechanism/releasing";
import { sized } from "../mechanism/sized";
import { times } from "../mechanism/times";
import { bedContacts } from "./bedContacts";
import { careRails } from "./careRails";
import { careUndercarriage } from "./careUndercarriage";

type Dimension = Exclude<AutoMovieArchetypeHospitalBed.Dimension, "mass">;

/** Declare a hospital bed whose litter lifts, whose backrest turns up and whose rails drop. */
export function declareHospitalBedPart(
  params: AutoMovieArchetypeHospitalBed.IPartParams = {},
): IAutoMoviePartAssembly {
  const { build: own, mass, drawings, ...stated } = params;
  const build = { ...AutoMovieArchetypeHospitalBed.BUILD, ...own };
  const { mass: usual, thickness: foam } = AutoMovieArchetypeHospitalBed.REFERENCE;
  const listed: Record<string, PartMeasure> = { thickness: foam };
  for (const [name, figure] of Object.entries(BED_BANDS.hospital)) listed[name] = middling(figure);
  const size = sized<Dimension>(listed, stated);
  const { width, length, litter, thickness } = size;
  const x: PartMeasure = times(0.5, width);
  const z: PartMeasure = times(0.5, length);
  const end: PartMeasure = times(0.5, size.overallLength);
  const crease: PartMeasure = times(minus(build.backrest, 0.5), length);
  const frame: PartMeasure = minus(litter, build.panel);
  const top: PartMeasure = plus(litter, thickness);
  const under = careUndercarriage(
    build,
    size,
    times(build.casterSpread, width),
    plus(build.panel, build.deck),
  );
  /** A panel and the mattress on it, from one place along the bed to another. */
  const section = (
    from: PartMeasure,
    to: PartMeasure,
    kg: number,
  ): Readonly<Record<"panel" | "mattress", IPartSolid>> => ({
    panel: blockSolid("steel", [times(-1, x), frame, from], [x, litter, to], heft(times(2, kg))),
    mattress: blockSolid(
      "polyurethaneFoam",
      [times(-1, x), litter, from],
      [x, top, to],
      heft(kg),
    ),
  });
  return declareMechanismPart({
    members: {
      body: { solids: under.fixed },
      lift: {
        joint: under.lift,
        solids: {
          ...under.raised,
          frame: blockSolid(
            "steel",
            [times(-1, x), minus(frame, build.deck), times(-1, end)],
            [x, frame, end],
            heft(50),
          ),
          ...section(crease, z, 9),
        },
        sites: bedContacts(width, length, top),
      },
      ...under.members,
      backrestTurn: {
        on: "lift",
        // About the upper crease of the mattress, so that the two sections part below it.
        joint: {
          type: "hinge",
          at: [0, top, crease],
          turn: facing("+x", "-z"),
          range: [0, build.backrestTurn],
        },
        solids: section(times(-1, z), crease, 6),
        sites: {
          backrest: padContact(
            [width, times(build.backrest, length)],
            [0, top, times(0.5, minus(crease, z))],
            facing("+y"),
          ),
        },
      },
      ...careRails({
        width,
        length,
        thickness,
        litter,
        rise: size.rail,
        panel: times(0.5, minus(size.overallWidth, width)),
      }),
    },
    fixtures: under.fixtures,
    channels: [releasing("brake"), releasing("leftRailRelease"), releasing("rightRailRelease")],
    couplings: [
      ...under.couplings,
      catching("leftRailDrop", "leftRailRelease"),
      catching("rightRailDrop", "rightRailRelease"),
    ],
    opposed: under.opposed,
    pairs: [
      ...under.pairs,
      ["leftSide", "rightSide"],
      ["leftRailGrip", "rightRailGrip"],
      ["leftRailDrop", "rightRailDrop"],
      ["leftRailRelease", "rightRailRelease"],
    ],
    totalKg: mass ?? usual,
    drawings,
  });
}
