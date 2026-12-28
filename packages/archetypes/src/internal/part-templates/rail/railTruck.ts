import type { AutoMovieArchetypeRailCarriage as RailCarriage } from "../../../models/vehicles/rail/AutoMovieArchetypeRailCarriage";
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
  truck: RailCarriage.ITruck,
  place: RailCarriage.ITruckPlace,
  under: number,
): Readonly<Record<string, IPartMember>> {
  const { gauge, tread, wheel, foot, height, width, swing } = truck;
  const { id, station } = place;
  const top: number = foot + height;
  const members: Record<string, IPartMember> = {
    [id]: {
      joint: {
        type: "hinge",
        at: [0, top, station],
        turn: facing("+y", "+z"),
        range: [-swing, swing],
      },
      solids: {
        frame: boxSolid(
          "steel",
          [width, height, truck.length],
          [0, foot + 0.5 * height, station],
          BY_VOLUME,
        ),
        bolster: boxSolid(
          "steel",
          [width, under - top, truck.bolster],
          [0, 0.5 * (under + top), station],
          BY_VOLUME,
        ),
      },
    },
  };
  const axles: readonly number[] = [
    ...(place.axles ?? [-0.5 * truck.wheelbase, 0.5 * truck.wheelbase]),
  ].sort((a, b) => a - b);
  axles.forEach((along, index) => {
    const name: string =
      index === axles.length - 1
        ? `${id}FrontAxle`
        : index === 0
          ? `${id}RearAxle`
          : `${id}MiddleAxle${index}`;
    const z: number = station + along;
    const across = facing("+x", "+z");
    const [left, right] = [0.5 * (gauge - tread), -0.5 * (gauge + tread)];
    const road = (x: number) =>
      ({ at: [x, wheel, z], turn: across, radius: wheel, width: tread, material: "steel" }) as const;
    members[name] = {
      on: id,
      joint: { type: "hinge", at: [0, wheel, z], turn: across, range: "endless" },
      solids: {
        axle: tubeSolid("steel", [truck.axle, 0], gauge, [-0.5 * gauge, wheel, z], {
          turn: across,
        }),
        wheel: tubeSolid("steel", [wheel, 0], tread, [0, 0, 0], {
          turn: across,
          copies: { left: [left, wheel, z], right: [right, wheel, z] },
        }),
      },
      // The foremost point of the left tread at rest.
      ports: { [`${name}Mark`]: { at: [0.5 * gauge, wheel, z + wheel] } },
      treads: { [`${name}LeftRoad`]: road(left), [`${name}RightRoad`]: road(right) },
    };
  });
  return members;
}
