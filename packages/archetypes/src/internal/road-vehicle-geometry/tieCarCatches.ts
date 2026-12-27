import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelRig,
} from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";
import { releaseChannel } from "../rig-ties/releaseChannel";
import { shutUntilAny } from "../rig-ties/shutUntilAny";
import type { CarDimension } from "./CarDimension";
import type { ICarCockpit } from "./ICarCockpit";
import type { ICarLayout } from "./ICarLayout";

/**
 * What a car's doors, lids and rear wheels are held by.
 *
 * Every door and lid stays shut until its own release is set, which stands for a pull
 * of its outside handle, and a side door also until its inside latch is pulled. The
 * parking brake holds the rear wheels where they stand.
 *
 * @param l The car's shared places.
 * @param cockpit What the car's cockpit has, if it has one.
 */
export function tieCarCatches(
  l: ICarLayout,
  cockpit: ICarCockpit | undefined,
): IAutoMovieModelDeclaration.INode<
  Pick<IAutoMovieModelRig, "channels" | "couplings">,
  CarDimension
> {
  const roles =
    l.body.rows === 1
      ? ["driver", "passenger"]
      : ["driver", "passenger", "rearLeft", "rearRight"];
  const lids = [
    "bonnet",
    ...(l.body.sliding ? ["slidingDoor"] : []),
    ...REAR[l.body.rear],
  ];
  const pulled = scaled(l.build.latch.release, l.d.latchPull);
  const brake =
    cockpit === undefined
      ? undefined
      : cockpit.parkingBrake === "lever"
        ? {
            by: "parkingBrake",
            free: scaled(l.build.parking.holds, l.d.parkingSwing),
          }
        : { by: "parkingBrakeSet", free: 0 };
  return {
    channels: [
      ...[...roles.map((role) => `${role}Door`), ...lids].map((shut) =>
        releaseChannel(`${shut}Release`),
      ),
      // A button is pressed and let go, so the brake keeps what it has set.
      ...(brake?.by === "parkingBrakeSet"
        ? [
            {
              id: brake.by,
              unit: "share" as const,
              range: { least: 0, most: 1 },
              rest: 0,
            },
          ]
        : []),
    ],
    couplings: [
      ...roles.map((role) =>
        shutUntilAny<CarDimension>(`${role}Door`, [
          { by: `${role}DoorRelease` },
          ...(cockpit === undefined
            ? []
            : [{ by: `${role}InteriorDoorLatch`, freed: pulled }]),
        ]),
      ),
      ...lids.map((lid) =>
        shutUntilAny<CarDimension>(lid, [{ by: `${lid}Release` }]),
      ),
      ...(brake === undefined
        ? []
        : ["rearLeftSpin", "rearRightSpin"].map((spin) => ({
            type: "latch" as const,
            id: `${spin}Brake`,
            locked: { of: spin },
            by: { of: brake.by },
            free: { least: 0, most: brake.free },
          }))),
    ],
  };
}

/** What opens behind each kind of cabin. */
const REAR: Readonly<Record<ICarLayout["body"]["rear"], readonly string[]>> = {
  lid: ["boot"],
  hatch: ["boot"],
  room: ["cargoLeftDoor", "cargoRightDoor"],
  bed: ["tailgate"],
};
