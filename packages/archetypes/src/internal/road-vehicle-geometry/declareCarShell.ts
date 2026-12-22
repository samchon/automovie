import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelPoint,
} from "@automovie/interface";
import type { CarDimension } from "./CarDimension";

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

type Bind<T> = IAutoMovieModelDeclaration.IBind<T, CarDimension>;

/** The bonnet lid's thickness, metres. */
const LID = 0.03;

/** The floor's thickness, metres. */
const FLOOR = 0.12;

/** The roof's thickness, metres. */
const ROOF = 0.04;

/** The bumper's size along the car, metres. */
const BUMPER = 0.12;

/** The windscreen pillars' lean: the roof's front edge stands this far back. */
const SCREEN = 0.35;

/** The floor, the bumper, the bonnet with its lid, and the roof on its pillars. */
export function declareCarShell(l: ICarLayout): ICarGroup {
  const { half, floor, belt, top, at } = l;
  const body = CAR_LOOKS.body;
  // The bonnet's leading edge lies as far below the belt as a sedan's does,
  // and the bonnet rises from it to the belt at the windscreen's foot.
  const lead: Bind<number> = { operator: "+", left: { operator: "-", left: { operator: "-", left: belt, right: CAR_RECIPE_ROCKER }, right: CAR_RECIPE_BELT }, right: CAR_BODY_LEADING };
  const bonnetFoot: Bind<number> = { operator: "-", left: lead, right: floor };
  const bonnetHead: Bind<number> = { operator: "-", left: belt, right: floor };
  const lidFoot: Bind<number> = { operator: "+", left: bonnetFoot, right: LID };
  const lidHead: Bind<number> = { operator: "+", left: bonnetHead, right: LID };
  const roofHeight: Bind<number> = { operator: "-", left: { operator: "-", left: top, right: ROOF }, right: floor };
  const nose: Bind<IAutoMovieModelAnchor> = {
    part: "floor",
    align: { y: "max", z: "max" },
  };
  const { parts, connections } = declareBoxes<CarDimension>([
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
        { operator: "-", left: CAR_BODY_BUMPER, right: floor },
        BUMPER,
      ],
      on: nose,
      by: { y: "min", z: "max" },
      ...body,
    },
  ]);
  const roofLine = (anchor: Bind<IAutoMovieModelAnchor>, z: Bind<number>) =>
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
          points: across({ operator: "-", left: half, right: 0.02 }, [
            shiftCarAnchor(nose, { y: bonnetFoot }),
            shiftCarAnchor(nose, { y: lidFoot }),
            shiftCarAnchor(at.firewall, { y: bonnetHead }),
            shiftCarAnchor(at.firewall, { y: lidHead }),
          ]),
        },
        ...body,
      },
      ...declareBars<CarDimension>(pillars(l)),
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
        // A sitter perches on the lid's leading edge, facing ahead.
        id: "bonnetPerch",
        kind: "seat",
        at: shiftCarAnchor(nose, { y: lidFoot }),
        rides: "bonnet",
        width: {
          operator: "-",
          left: { operator: "*", left: 2, right: half },
          right: 0.04,
        },
        depth: 0.25,
      },
      {
        // The opener stands ahead of the car and hooks the lid's leading edge.
        id: "bonnetGrip",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "bonnet-lid",
          align: { x: "center", y: "min", z: "max" },
          offset: { y: { operator: "*", left: 0.5, right: LID } },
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
  half: Bind<number>,
  profile: readonly Bind<IAutoMovieModelAnchor>[],
): Bind<IAutoMovieModelPoint>[] {
  const left: Bind<number> = { operator: "*", left: -1, right: half } as const;
  return profile.flatMap((corner) => [
    shiftCarAnchor(corner, { x: left }),
    shiftCarAnchor(corner, { x: half }),
  ]);
}

/**
 * The windscreen's pillars, and the rear pair of a sedan and a hatchback. A
 * van's walls and a pickup's cab partition carry the roof behind.
 */
function pillars(l: ICarLayout): Bind<IBarRow>[] {
  const ends = [
    ["front", l.at.firewall, -SCREEN],
    ["rear", l.at.back, 0],
  ] as const;
  const inside: Bind<number> = { operator: "-", left: l.half, right: 0.03 };
  const foot: Bind<number> = { operator: "-", left: l.belt, right: l.floor };
  const head: Bind<number> = { operator: "-", left: { operator: "-", left: l.top, right: ROOF }, right: l.floor };
  return ends
    .slice(0, l.kind === "van" || l.kind === "pickup" ? 1 : 2)
    .flatMap(([end, base, lean]) =>
      (
        [
          ["left", inside],
          ["right", { operator: "*", left: -1, right: inside } as const],
        ] as const
      ).map(([side, x]) => ({
        id: `pillar-${end}-${side}`,
        radius: 0.03,
        from: shiftCarAnchor(base, {
          x,
          y: foot,
        }),
        to: shiftCarAnchor(base, {
          x,
          y: head,
          z: lean,
        }),
        ...CAR_LOOKS.body,
      })),
    );
}
