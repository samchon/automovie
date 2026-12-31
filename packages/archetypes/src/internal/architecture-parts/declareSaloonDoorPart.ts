import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { sidesAlike } from "../contact-surfaces/sidesAlike";
import type { AutoMovieArchetypeSaloonDoor } from "../../models/architecture/building/AutoMovieArchetypeSaloonDoor";
import { MEASURE } from "../authored-measures/MEASURE";
import { SALOON_DOOR_BANDS } from "../building-openings/SALOON_DOOR_BANDS";
import { SALOON_DOOR_BUILD } from "../building-openings/SALOON_DOOR_BUILD";
import { SALOON_DOOR_COLOR } from "../building-openings/SALOON_DOOR_COLOR";
import { SALOON_DOOR_OPENINGS } from "../building-openings/SALOON_DOOR_OPENINGS";
import { SALOON_DOOR_UNITS } from "../building-openings/SALOON_DOOR_UNITS";
import { FIXTURE_DETAILS } from "../fixture-detail/FIXTURE_DETAILS";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { facing } from "../part-templates/mechanism/facing";
import { declareDrawnPart } from "../part-templates/mechanism/declareDrawnPart";
import { dressOf } from "../sport-parts/dressOf";
import type { IDeclareSaloonDoorPartParams } from "./IDeclareSaloonDoorPartParams";
import { apertureSite } from "./apertureSite";
import { padSite } from "./padSite";

type Dimension = AutoMovieArchetypeSaloonDoor.Dimension | "clearances";

/**
 * Declare paired double-acting saloon door leaves across an installation opening.
 *
 * Uses an empty installation frame exposing `mount` and `passage`, with opposite-signed
 * `leftLeaf` and `rightLeaf` hinges, riding `leftPush` / `rightPush` contact sites,
 * and self-returning spring hinges.
 */
export function declareSaloonDoorPart(
  params: IDeclareSaloonDoorPartParams = {},
): IAutoMoviePartAssembly {
  const build: AutoMovieArchetypeSaloonDoor.IBuild = {
    ...SALOON_DOOR_BUILD,
    ...params.build,
    spring: {
      ...SALOON_DOOR_BUILD.spring,
      ...params.build?.spring,
    },
  };
  const color: string = params.color ?? SALOON_DOOR_COLOR;
  const openingDefault: number =
    SALOON_DOOR_OPENINGS[params.size ?? "32in"].figures.opening!;

  return declareDrawnPart<Dimension>(
    {
      family: "saloonDoor",
      units: { ...SALOON_DOOR_UNITS, clearances: "m" },
      laws: {
        clearances: {
          operator: "+", left: { operator: "*", left: 2, right: build.jamb }, right: build.meeting,
        },
      },
      bands: SALOON_DOOR_BANDS,
      limits: {
        opening: {
          minimum: "clearances",
          maximum: null,
          open: "minimum",
          unit: "m",
          source: "The saloon opening must exceed the jamb and meeting clearances.",
        },
        gap: {
          minimum: 0,
          maximum: null,
          unit: "m",
          source: "A nonnegative clearance from floor to saloon leaves.",
        },
        mass: {
          minimum: 0,
          maximum: null,
          open: "minimum",
          unit: "kg",
          source: "A positive mass of the paired saloon door leaves.",
        },
      },
    },
    {
      opening: params.opening ?? openingDefault,
      height: params.height,
      thickness: params.thickness,
      gap: params.gap ?? 0.4572,
      mass: params.mass ?? 8,
    },
    ({ opening, height, thickness, gap, mass }) => {
      const halfOpening = MEASURE.times(0.5, opening);
      const halfLeaf = MEASURE.less(halfOpening, MEASURE.plus(build.jamb, MEASURE.times(0.5, build.meeting)));
      const halfHeight = MEASURE.times(0.5, height);
      const halfThick = MEASURE.times(0.5, thickness);
      const leafY = MEASURE.plus(gap, halfHeight);
      const leafCenterX = MEASURE.less(MEASURE.less(halfOpening, build.jamb), MEASURE.times(0.5, halfLeaf));
      const hingeX = MEASURE.less(MEASURE.less(halfOpening, build.jamb), halfThick);
      const leftDrawing = dressOf(FIXTURE_DETAILS.saloonDoor, "leaf-left");
      const rightDrawing = dressOf(FIXTURE_DETAILS.saloonDoor, "leaf-right");

      return declareStandingBodies({
        base: "install",
        totalKg: mass,
        bodies: {
          install: {
            ports: {
              mount: { at: [0, 0, 0], accepts: "base" },
            },
            sites: {
              passage: apertureSite(
                [opening, MEASURE.plus(gap, height), thickness],
                [0, 0, 0],
              ),
            },
          },
          leftLeaf: {
            solids: {
              leaf: {
                shape: {
                  type: "box",
                  width: halfLeaf,
                  height,
                  depth: thickness,
                },
                at: [leafCenterX, leafY, 0],
                material: "wood",
                color,
                share: 1,
                drawing: leftDrawing,
              },
            },
            sites: {
              leftPush: padSite(
                [halfLeaf, height],
                [leafCenterX, leafY, halfThick],
                facing("+z", "+x"),
              ),
            },
          },
          rightLeaf: {
            solids: {
              leaf: {
                shape: {
                  type: "box",
                  width: halfLeaf,
                  height,
                  depth: thickness,
                },
                at: [MEASURE.times(-1, leafCenterX), leafY, 0],
                material: "wood",
                color,
                share: 1,
                drawing: rightDrawing,
              },
            },
            sites: {
              rightPush: padSite(
                [halfLeaf, height],
                [MEASURE.times(-1, leafCenterX), leafY, halfThick],
                facing("+z", "+x"),
              ),
            },
          },
        },
        joints: {
          leftLeaf: {
            type: "hinge",
            parent: "install",
            child: "leftLeaf",
            at: [hingeX, leafY, 0],
            turn: facing("+y", "-x"),
            range: [MEASURE.times(-1, build.swing), build.swing],
          },
          rightLeaf: {
            type: "hinge",
            parent: "install",
            child: "rightLeaf",
            at: [MEASURE.times(-1, hingeX), leafY, 0],
            turn: facing("-y", "+x"),
            range: [MEASURE.times(-1, build.swing), build.swing],
          },
        },
        rig: {
          symmetries: sidesAlike([["leftLeaf", "rightLeaf"], ["leftPush", "rightPush"]]),
          coordinates: [
            { coordinate: { of: "leftLeaf" }, ...build.spring },
            { coordinate: { of: "rightLeaf" }, ...build.spring },
          ],
          loose: [
            {
              type: "joints",
              id: "leaves",
              joints: ["leftLeaf", "rightLeaf"],
            },
          ],
        },
      }, { leaves: ["leftLeaf", "rightLeaf"] });
    },
  );
}
