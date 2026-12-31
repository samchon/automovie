import { axleStations } from "../../road-vehicle-geometry/axleStations";
import type { AutoMovieArchetypeRailCarriage } from "../../../models/vehicles/rail/AutoMovieArchetypeRailCarriage";
import type { PartMeasure } from "../mechanism/PartMeasure";
import { minus } from "../mechanism/minus";
import { plus } from "../mechanism/plus";
import { times } from "../mechanism/times";
import { BY_VOLUME } from "../mechanism/BY_VOLUME";
import type { IPartMember } from "../mechanism/IPartMember";
import { boxSolid } from "../mechanism/boxSolid";
import { facing } from "../mechanism/facing";
import { tubeSolid } from "../mechanism/tubeSolid";

/**
 * A truck that turns about the vertical, with every wheelset that rolls under it as one piece.
 *
 * @param truck What it is made to.
 * @param place Its name and where it and its axles stand along the car.
 * @param under Height of the underside of the floor that it carries, metres.
 */
export function railTruck(
  truck: AutoMovieArchetypeRailCarriage.ITruck,
  place: AutoMovieArchetypeRailCarriage.ITruckPlace,
  under: PartMeasure,
): Readonly<Record<string, IPartMember>> {
  const { gauge, tread, wheel, foot, height, width, swing } = truck;
  const { id, station } = place;
  const top: PartMeasure = plus(foot, height);
  const members: Record<string, IPartMember> = {
    [id]: {
      joint: {
        type: "hinge",
        at: [0, top, station],
        turn: facing("+y", "+z"),
        range: [times(-1, swing), swing],
      },
      solids: {
        frame: boxSolid(
          "steel",
          [width, height, truck.length],
          [0, plus(foot, times(0.5, height)), station],
          BY_VOLUME,
        ),
        bolster: boxSolid(
          "steel",
          [width, minus(under, top), truck.bolster],
          [0, times(0.5, plus(under, top)), station],
          BY_VOLUME,
        ),
      },
    },
  };
  const axles = axleStations(truck.wheelbase, place.axles);
  axles.forEach((along, index) => {
    const name: string =
      index === axles.length - 1
        ? `${id}FrontAxle`
        : index === 0
          ? `${id}RearAxle`
          : `${id}MiddleAxle${index}`;
    const z: PartMeasure = plus(station, along);
    const across = facing("+x", "+z");
    const [left, right] = [times(0.5, minus(gauge, tread)), times(-0.5, plus(gauge, tread))];
    const road = (x: PartMeasure) =>
      ({ at: [x, wheel, z], turn: across, radius: wheel, width: tread, material: "steel" }) as const;
    members[name] = {
      on: id,
      joint: { type: "hinge", at: [0, wheel, z], turn: across, range: "endless" },
      solids: {
        axle: tubeSolid("steel", [truck.axle, 0], gauge, [times(-0.5, gauge), wheel, z], {
          turn: across,
        }),
        wheel: tubeSolid("steel", [wheel, 0], tread, [0, 0, 0], {
          turn: across,
          copies: { left: [left, wheel, z], right: [right, wheel, z] },
        }),
      },
      // The foremost point of the left tread at rest.
      ports: { [`${name}Mark`]: { at: [times(0.5, gauge), wheel, plus(z, wheel)] } },
      treads: { [`${name}LeftRoad`]: road(left), [`${name}RightRoad`]: road(right) },
    };
  });
  return members;
}
