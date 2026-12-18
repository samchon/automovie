import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelPoint,
} from "@automovie/interface";

import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
import type { IBarRow } from "../vehicle-structures/IBarRow";
import { declareBars } from "../vehicle-structures/declareBars";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { CAR_BODY_BUMPER } from "./CAR_BODY_BUMPER";
import { CAR_BODY_LEADING } from "./CAR_BODY_LEADING";
import { CAR_LOOKS } from "./CAR_LOOKS";
import { CAR_RECIPE_BELT } from "./CAR_RECIPE_BELT";
import { CAR_RECIPE_HANDLE } from "./CAR_RECIPE_HANDLE";
import { CAR_RECIPE_ROCKER } from "./CAR_RECIPE_ROCKER";
import type { ICarGroup } from "./ICarGroup";
import type { ICarLayout } from "./ICarLayout";
import { shiftCarAnchor } from "./shiftCarAnchor";

/** The bonnet lid's thickness, metres. */
const LID: number = 0.03;

/** The floor's thickness, metres. */
const FLOOR: number = 0.12;

/** The roof's thickness, metres. */
const ROOF: number = 0.04;

/** The bumper's size along the car, metres. */
const BUMPER: number = 0.12;

/** The windscreen pillars' lean: the roof's front edge stands this far back. */
const SCREEN: number = 0.35;

/** The floor, the bumper, the bonnet with its lid, and the roof on its pillars. */
export function declareCarShell(l: ICarLayout): ICarGroup {
  const { half, floor, belt, top, at } = l;
  const body = CAR_LOOKS.body;
  // The bonnet's leading edge lies as far below the belt as a sedan's does,
  // and the bonnet rises from it to the belt at the windscreen's foot.
  const lead: number = sumArchetypeTerms(
    [1, belt],
    [-(CAR_RECIPE_ROCKER + CAR_RECIPE_BELT - CAR_BODY_LEADING)],
  );
  const bonnetFoot: number = sumArchetypeTerms([1, lead], [-1, floor]);
  const bonnetHead: number = sumArchetypeTerms([1, belt], [-1, floor]);
  const lidFoot: number = sumArchetypeTerms([1, bonnetFoot], [LID]);
  const lidHead: number = sumArchetypeTerms([1, bonnetHead], [LID]);
  const roofHeight: number = sumArchetypeTerms(
    [1, top],
    [-ROOF],
    [-1, floor],
  );
  const nose: IAutoMovieModelAnchor = {
    part: "floor",
    align: { y: "max", z: "max" },
  };
  const { parts, connections } = declareBoxes([
    {
      id: "floor",
      size: [l.d.width, FLOOR, l.d.length],
      on: { part: null, offset: { y: floor, z: l.front } },
      by: { y: "max", z: "max" },
      ...body,
    },
    {
      id: "bumper",
      size: [
        l.d.width,
        sumArchetypeTerms([CAR_BODY_BUMPER], [-1, floor]),
        BUMPER,
      ],
      on: nose,
      by: { y: "min", z: "max" },
      ...body,
    },
  ]);
  const roofLine = (anchor: IAutoMovieModelAnchor, z: number) =>
    shiftCarAnchor(anchor, { y: roofHeight, z });
  return {
    parts: [
      ...parts,
      {
        // From the rear of the cabin to the windscreen's head.
        id: "roof",
        shape: {
          type: "plate",
          width: l.d.width,
          thickness: ROOF,
          from: roofLine(at.back, 0),
          to: roofLine(at.firewall, -SCREEN),
          lies: "above",
        },
        ...body,
      },
      {
        id: "bonnet",
        shape: {
          type: "convex",
          points: across(half, [
            shiftCarAnchor(nose, { z: -BUMPER }),
            shiftCarAnchor(nose, { y: bonnetFoot }),
            at.firewall,
            shiftCarAnchor(at.firewall, { y: bonnetHead }),
          ]),
        },
        ...body,
      },
      {
        id: "bonnet-lid",
        shape: {
          type: "convex",
          points: across(sumArchetypeTerms([1, half], [-0.02]), [
            shiftCarAnchor(nose, { y: bonnetFoot }),
            shiftCarAnchor(nose, { y: lidFoot }),
            shiftCarAnchor(at.firewall, { y: bonnetHead }),
            shiftCarAnchor(at.firewall, { y: lidHead }),
          ]),
        },
        ...body,
      },
      ...declareBars(pillars(l)),
    ],
    connections,
    joints: [
      {
        id: "bonnet",
        kind: "hinge",
        at: {
          part: "bonnet-lid",
          align: { x: "center", y: "max", z: "min" },
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        carries: ["bonnet-lid"],
        rides: null,
        travel: l.d.bonnetSwing,
      },
    ],
    sites: [
      {
        // The opener stands ahead of the car and hooks the lid's leading edge.
        id: "bonnetGrip",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "bonnet-lid",
          align: { x: "center", y: "min", z: "max" },
          offset: { y: LID / 2 },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        grip: "hook",
        aperture: LID,
        length: CAR_RECIPE_HANDLE.length,
      },
    ],
  };
}

/** A side profile of corners on the centre line, carried across the car. */
function across(
  half: number,
  profile: readonly IAutoMovieModelAnchor[],
): IAutoMovieModelPoint[] {
  const left: number = sumArchetypeTerms([-1, half]);
  return profile.flatMap((corner) => [
    shiftCarAnchor(corner, { x: left }),
    shiftCarAnchor(corner, { x: half }),
  ]);
}

/**
 * The windscreen's pillars, and the rear pair of a sedan and a hatchback. A
 * van's walls and a pickup's cab partition carry the roof behind.
 */
function pillars(l: ICarLayout): IBarRow[] {
  const ends = [
    ["front", l.at.firewall, -SCREEN],
    ["rear", l.at.back, 0],
  ] as const;
  return ends
    .slice(0, l.kind === "van" || l.kind === "pickup" ? 1 : 2)
    .flatMap(([end, foot, lean]) =>
      (
        [
          ["left", sumArchetypeTerms([1, l.half], [-0.03])],
          ["right", sumArchetypeTerms([0.03], [-1, l.half])],
        ] as const
      ).map(([side, x]) => ({
        id: `pillar-${end}-${side}`,
        radius: 0.03,
        from: shiftCarAnchor(foot, {
          x,
          y: sumArchetypeTerms([1, l.belt], [-1, l.floor]),
        }),
        to: shiftCarAnchor(foot, {
          x,
          y: sumArchetypeTerms([1, l.top], [-ROOF], [-1, l.floor]),
          z: lean,
        }),
        ...CAR_LOOKS.body,
      })),
    );
}
