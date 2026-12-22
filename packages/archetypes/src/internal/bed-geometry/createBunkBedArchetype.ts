import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeBed } from "../../models/furniture/AutoMovieArchetypeBed";
import type { AutoMovieArchetypeBunkBed } from "../../models/furniture/AutoMovieArchetypeBunkBed";
import { declareLiftSites } from "../furniture-geometry/declareLiftSites";
import { BED_BANDS } from "./BED_BANDS";
import { BED_CORNERS } from "./BED_CORNERS";
import { declareBedSites } from "./declareBedSites";
import { drawBed } from "./drawBed";

const PINE: string = "#c8a77a";

/**
 * Authored side of a corner post, diameter of a guardrail and depth of the
 * frame under a mattress, metres.
 */
const POST: number = 0.05;
const BAR: number = 0.03;
const BASE: number = 0.03;

/**
 * The least height of a guardrail above its mattress, metres: 16 CFR
 * 1513.3(a)(6), 5 in (130 mm).
 */
const GUARD: number = 0.13;

/**
 * The widest gap the shorter guardrail may leave to a bed end, metres: 16 CFR
 * 1513.3(a)(3), 15 in (380 mm).
 */
const GUARD_GAP: number = 0.38;

/** A lift grip in from a side and from an end of the lower frame, metres: authored. */
const LIFT = { side: 0.03, end: 0.15 } as const;

/**
 * A bunk bed with a guardrail along each long side of the upper bed. The `+X`
 * one stops short of the foot end, where the bed is climbed.
 */
export function createBunkBedArchetype(
  params: AutoMovieArchetypeBunkBed.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBunkBed.Affordance,
  AutoMovieArchetypeBed.Dimension
> {
  const width = { dimension: "width" } as const;
  const length = { dimension: "length" } as const;
  const height = { dimension: "height" } as const;
  const thickness = { dimension: "thickness" } as const;
  const overallWidth = { dimension: "overallWidth" } as const;
  const overallLength = { dimension: "overallLength" } as const;
  const gap = { dimension: "gap" } as const;
  const clearance = { dimension: "clearance" } as const;
  const mass = { dimension: "mass" } as const;
  // Guard height must clear the thickest mattress the frame admits.
  const guard = {
    operator: "+",
    left: { operator: "+", left: clearance, right: gap },
    right: BED_BANDS.bunk.thickness!.maximum + GUARD - BAR / 2,
  } as const;
  const rail = { operator: "-", left: overallLength, right: POST } as const;
  const guardrail = (
    part: string,
    head: string,
    foot: string,
    short: number,
  ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeBed.Dimension> => ({
    id: part,
    shape: {
      type: "strut",
      radius: BAR / 2,
      from: { part: head, align: { y: "min" }, offset: { y: guard } },
      to: {
        part: foot,
        align: { y: "min" },
        offset: { y: guard, z: -short },
      },
    },
    color: PINE,
    surface: "wood",
  });

  return {
    type: "model",
    location: params.location,
    id: params.id ?? "bed",
    name: "bunk bed",
    draw: drawBed("bunk", params, seed),
    parts: [
      ...BED_CORNERS.map(
        ([k]): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeBed.Dimension> => ({
          id: `post-${k}`,
          shape: { type: "box", width: POST, height, depth: POST },
          color: PINE,
          surface: "wood",
        }),
      ),
      ...["lower", "upper"].flatMap((level): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeBed.Dimension>[] => [
        {
          id: `base-${level}`,
          shape: { type: "box", width, height: BASE, depth: length },
          color: PINE,
          surface: "wood",
        },
        {
          id: `mattress-${level}`,
          shape: { type: "box", width, height: thickness, depth: length },
          color: "#e7e3da",
          // Authored, against the other parts: a mattress is mostly foam.
          density: 0.3,
        },
      ]),
      guardrail("guard-left", "post-4", "post-2", 0),
      guardrail("guard-right", "post-3", "post-1", GUARD_GAP),
    ],
    connections: [
      ...BED_CORNERS.map(
        ([k, sx, x, sz, z]): IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, AutoMovieArchetypeBed.Dimension> => ({
          parent: {
            part: null,
            offset: {
              x: { operator: "*", left: 0.5 * sx, right: overallWidth },
              z: { operator: "*", left: 0.5 * sz, right: overallLength },
            },
          },
          child: { part: `post-${k}`, align: { x, y: "min", z } },
        }),
      ),
      {
        parent: { part: null, offset: { y: clearance } },
        child: { part: "base-lower", align: { y: "max" } },
      },
      {
        parent: { part: "base-lower", offset: { y: gap } },
        child: { part: "base-upper" },
      },
      ...["lower", "upper"].map(
        (level): IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, AutoMovieArchetypeBed.Dimension> => ({
          parent: { part: `base-${level}`, align: { y: "max" } },
          child: { part: `mattress-${level}`, align: { y: "min" } },
        }),
      ),
    ],
    sites: [
      {
        id: "guard",
        kind: "bar",
        symmetry: "round",
        at: {
          part: "guard-left",
          axes: "model",
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "power",
        length: rail,
      },
      {
        id: "upper",
        kind: "surface",
        at: { part: "mattress-upper", align: { y: "max" } },
        width,
        depth: length,
      },
      ...declareBedSites("mattress-lower", width, length),
      ...declareLiftSites<AutoMovieArchetypeBed.Dimension>({
        parts: {
          frontLeftLift: "base-lower",
          frontRightLift: "base-lower",
          rearLeftLift: "base-lower",
          rearRightLift: "base-lower",
        },
        along: "z",
        x: LIFT.side,
        z: LIFT.end,
        aperture: BASE,
      }),
    ],
    physics: {
      mass,
      material: "composite",
      acoustic: "soft",
      rests: "wood",
    },
  };
}
