import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IBarRow } from "../vehicle-structures/IBarRow";
import { boxBetween } from "../vehicle-structures/boxBetween";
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

/** The bonnet lid's thickness, metres. */
const LID: number = 0.03;

/** The floor, the bumper, the bonnet with its lid, and the roof on its pillars. */
export function declareCarShell(l: ICarLayout): ICarGroup {
  const x = [-l.half, l.half] as const;
  // The bonnet's leading edge lies as far below the belt as a sedan's does,
  // and the bonnet rises from it to the belt at the windscreen's foot.
  const lead: number =
    l.belt - (CAR_RECIPE_ROCKER + CAR_RECIPE_BELT - CAR_BODY_LEADING);
  const { parts, connections } = declareBoxes([
    boxBetween(
      "floor",
      x,
      [l.floor - 0.12, l.floor],
      [l.rear, l.front],
      CAR_LOOKS.body,
    ),
    boxBetween(
      "bumper",
      x,
      [l.floor, CAR_BODY_BUMPER],
      [l.front - 0.12, l.front],
      CAR_LOOKS.body,
    ),
    boxBetween(
      "roof",
      x,
      [l.top - 0.04, l.top],
      [l.back, l.firewall - 0.35],
      CAR_LOOKS.body,
    ),
  ]);
  return {
    parts: [
      ...parts,
      {
        id: "bonnet",
        shape: {
          type: "convex",
          points: across(l.half, [
            [l.floor, l.front - 0.12],
            [lead, l.front],
            [l.floor, l.firewall],
            [l.belt, l.firewall],
          ]),
        },
        ...CAR_LOOKS.body,
      },
      {
        id: "bonnet-lid",
        shape: {
          type: "convex",
          points: across(l.half - 0.02, [
            [lead, l.front],
            [lead + LID, l.front],
            [l.belt, l.firewall],
            [l.belt + LID, l.firewall],
          ]),
        },
        ...CAR_LOOKS.body,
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

/** A side profile of heights and stations, carried across the car. */
function across(
  half: number,
  profile: readonly (readonly [number, number])[],
): IAutoMovieVector3[] {
  return profile.flatMap(([y, z]) => [
    { x: -half, y, z },
    { x: half, y, z },
  ]);
}

/**
 * The windscreen's pillars, and the rear pair of a sedan and a hatchback. A
 * van's walls and a pickup's cab partition carry the roof behind.
 */
function pillars(l: ICarLayout): IBarRow[] {
  const ends = [
    ["front", l.firewall, l.firewall - 0.35],
    ["rear", l.back, l.back],
  ] as const;
  return ends
    .slice(0, l.kind === "van" || l.kind === "pickup" ? 1 : 2)
    .flatMap(([end, foot, head]) =>
      (
        [
          ["left", l.half - 0.03],
          ["right", 0.03 - l.half],
        ] as const
      ).map(([side, x]) => ({
        id: `pillar-${end}-${side}`,
        radius: 0.03,
        from: { part: null, offset: { x, y: l.belt, z: foot } },
        to: { part: null, offset: { x, y: l.top - 0.04, z: head } },
        ...CAR_LOOKS.body,
      })),
    );
}
