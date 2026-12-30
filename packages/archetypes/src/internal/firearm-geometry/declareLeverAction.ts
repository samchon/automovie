import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeLongGun } from "../../models/weapons/AutoMovieArchetypeLongGun";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { larger } from "../authored-measures/larger";
import { caughtUntil } from "../rig-ties/caughtUntil";
import { pushedBy } from "../rig-ties/pushedBy";
import type { ILongGunLockSizes } from "../stage-mechanisms/ILongGunLockSizes";
import type { IFirearmMechanism } from "./IFirearmMechanism";
import { declareBreechBlock } from "./declareBreechBlock";

/**
 * A lever action's lever under the grip, which swings down and forward, and the
 * hammer at the breech, which it lays back to full cock as the breech block
 * opens the port. The sear catches the hammer there until the gun's joint
 * `trigger` lets it go.
 */
export function declareLeverAction(
  { lever, breech: block }: ILongGunLockSizes,
  build: AutoMovieArchetypeLongGun.IBuild,
  colors: Readonly<Record<AutoMovieArchetypeLongGun.Colored, string>>,
): IFirearmMechanism<AutoMovieArchetypeLongGun.Affordance, Dimension> {
  const drawn = declareBreechBlock(block, colors.fittings, "lever");
  const color: string = colors.steel;
  const breech = { part: "receiver", align: { z: "max" } } as const;
  const pull: Quantity = { dimension: "lengthOfPull" };
  const front: Quantity = { operator: "+", left: pull, right: lever.ahead };
  const loop: Quantity = { operator: "-", left: front, right: lever.loop };
  return {
    parts: [
      {
        id: "lever",
        color,
        shape: {
          type: "strut",
          radius: lever.radius,
          from: {
            part: null,
            offset: { y: scaled<never>(-1, lever.drop), z: front },
          },
          to: {
            part: null,
            offset: { y: scaled<never>(-1, lever.depth), z: loop },
          },
        },
      },
      {
        id: "hammer",
        color,
        shape: {
          type: "strut",
          radius: lever.radius,
          from: { ...breech, offset: { y: lever.rise, z: scaled<never>(-1, lever.back) } },
          to: {
            ...breech,
            offset: {
              y: lever.spur,
              z: difference<Dimension>(lever.lean, lever.back),
            },
          },
        },
      },
      ...drawn.parts,
    ],
    fits: [
      { parts: ["receiver", "lever"], depth: lever.radius },
      {
        parts: ["receiver", "hammer"],
        depth: larger(lever.radius, difference(scaled<Dimension>(0.5, build.receiverHeight), lever.rise)),
      },
    ],
    connections: [],
    joints: [
      {
        id: "lever",
        kind: "hinge",
        at: {
          part: "lever",
          align: { y: "min" },
          axes: "model",
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: -1 } },
        },
        travel: lever.swing,
        carries: ["lever"],
        rides: null,
      },
      {
        id: "hammer",
        kind: "hinge",
        at: {
          part: "hammer",
          align: { y: "min" },
          axes: "model",
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        travel: lever.hammer,
        carries: ["hammer"],
        rides: null,
      },
      ...drawn.joints,
    ],
    sites: [],
    rig: {
      couplings: [
        ...drawn.couplings,
        pushedBy<Dimension>("hammer", "lever", lever.hammer, lever.swing),
        caughtUntil<Dimension>(
          "hammer",
          "trigger",
          scaled<Dimension>(build.release, build.triggerTravel),
          [lever.hammer],
        ),
      ],
    },
  };
}
type Dimension = AutoMovieArchetypeLongGun.Dimension;

type Quantity =
  | number
  | IAutoMovieModelDeclaration.IQuantity<Dimension>
  | IAutoMovieModelDeclaration.IArithmetic<Dimension>;
