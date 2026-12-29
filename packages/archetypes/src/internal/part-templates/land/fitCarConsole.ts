import type { ICarBuild } from "../../road-vehicle-geometry/ICarBuild";
import { BY_VOLUME } from "../mechanism/BY_VOLUME";
import type { IPartMember } from "../mechanism/IPartMember";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
import { barSolid } from "../mechanism/barSolid";
import { boxSolid } from "../mechanism/boxSolid";
import { facing } from "../mechanism/facing";
import { gripContact } from "../mechanism/gripContact";
import { padContact } from "../mechanism/padContact";
import { plus } from "../mechanism/plus";
import { roundContact } from "../mechanism/roundContact";
import { times } from "../mechanism/times";
import { tubeSolid } from "../mechanism/tubeSolid";

/** Place the selector and the chosen parking brake on the console ahead of the seat. */
export function fitCarConsole(
  solids: Record<string, IPartSolid>,
  members: Record<string, IPartMember>,
  build: ICarBuild,
  paint: Readonly<Record<"trim" | "metal", string>>,
  size: Readonly<Record<"gearSwing" | "parkingSwing" | "buttonPress", PartMeasure>>,
  brake: "lever" | "button",
  floor: PartMeasure,
  seat: PartMeasure,
): void {
  const { console: stand, gear, parking } = build;
  const trim = { ...BY_VOLUME, color: paint.trim };
  const metal = { ...BY_VOLUME, color: paint.metal };
  const top = plus(floor, stand.height);
  const z = plus(seat, stand.ahead);
  solids.console = boxSolid("abs", [stand.width, stand.height, stand.length],
    [0, plus(floor, stand.height / 2), z], trim);

  const foot: PartPoint = [0, top, plus(z, gear.ahead)];
  const head: PartPoint = [0, plus(top, gear.height), foot[2]];
  members.gearSelector = {
    joint: {
      type: "hinge", at: foot, turn: facing("+x", "+y"),
      range: [times(-1, size.gearSwing), size.gearSwing], home: 0,
    },
    solids: {
      lever: tubeSolid("steel", [gear.radius, 0], gear.height, foot, metal),
      knob: tubeSolid("abs", [gear.knob, 0], gear.knobLength, head, trim),
    },
    sites: {
      gearKnob: roundContact(gear.knob, [0, plus(head[1], gear.knobLength / 2), head[2]], facing("+y")),
    },
  };

  const x = parking.beside;
  const pivot: PartPoint = [x, top, plus(z, -parking.behind)];
  if (brake === "button") {
    const [width, height, depth] = parking.button;
    const face: PartPoint = [x, plus(top, size.buttonPress, height), pivot[2]];
    members.parkingBrakeButton = {
      joint: { type: "slide", at: face, turn: facing("-y"), range: [0, size.buttonPress], home: 0 },
      solids: {
        cap: boxSolid("abs", [width, height, depth], [x, plus(face[1], -height / 2), pivot[2]], metal),
      },
      sites: { parkingBrakeButtonFace: padContact([width, depth], face, facing("+y")) },
    };
    return;
  }

  const run = parking.behind + parking.ahead;
  const along = (share: number): PartPoint =>
    [x, plus(top, share * parking.rise), plus(pivot[2], share * run)];
  const start = along(parking.sleeveStart);
  // Rotate local +X forward, then raise it to the lever's slope about -X.
  const half = Math.atan2(parking.rise, run) / 2;
  const a = Math.cos(half) * Math.SQRT1_2;
  const b = Math.sin(half) * Math.SQRT1_2;
  members.parkingBrake = {
    joint: { type: "hinge", at: pivot, turn: facing("-x", "+y"), range: [0, size.parkingSwing], home: 0 },
    solids: {
      lever: barSolid("steel", [parking.radius, 0], pivot, start, metal),
      sleeve: barSolid("rubber", [parking.sleeve, 0], start, along(1), trim),
    },
    sites: {
      parkingBrakeGrip: gripContact(parking.grip, parking.sleeve, along((1 + parking.sleeveStart) / 2),
        [-b, -a, b, a]),
    },
  };
}
