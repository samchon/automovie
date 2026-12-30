import type { ICarBuild } from "../../road-vehicle-geometry/ICarBuild";
import { product } from "../mechanism/product";
import { minus } from "../mechanism/minus";
import { BY_VOLUME } from "../mechanism/BY_VOLUME";
import type { IPartMember } from "../mechanism/IPartMember";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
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
  size: Readonly<Record<
    "gearSwing" | "parkingSwing" | "buttonPress" | "brakeLength" | "brakeRise" | "brakeRun",
    PartMeasure
  >>,
  brake: "lever" | "button",
  floor: PartMeasure,
  seat: PartMeasure,
): void {
  const { console: stand, gear, parking } = build;
  const trim = { ...BY_VOLUME, color: paint.trim };
  const metal = { ...BY_VOLUME, color: paint.metal };
  const top: PartPoint = [0, plus(floor, stand.height), plus(seat, stand.ahead)];
  solids.console = {
    ...boxSolid("abs", [stand.width, stand.height, stand.length], top, trim),
    origin: [0, times(0.5, stand.height), 0],
  };
  members.consoleTop = { mount: { at: top } };

  const foot: PartPoint = [0, 0, gear.ahead];
  members.gearSelector = {
    on: "consoleTop",
    joint: {
      type: "hinge", at: foot, turn: facing("+x", "+y"),
      range: [times(-1, size.gearSwing), size.gearSwing], home: 0,
    },
    solids: {
      lever: tubeSolid("steel", [gear.radius, 0], gear.height, foot, metal),
      knob: {
        ...tubeSolid("abs", [gear.knob, 0], gear.knobLength, [0, gear.height, gear.ahead], trim),
        sites: { gearKnob: roundContact(gear.knob, [0, times(0.5, gear.knobLength), 0], facing("+y")) },
      },
    },
  };

  const pivot: PartPoint = [parking.beside, 0, times(-1, parking.behind)];
  if (brake === "button") {
    const [width, height, depth] = parking.button;
    const face: PartPoint = [pivot[0], plus(size.buttonPress, height), pivot[2]];
    members.parkingBrakeButton = {
      on: "consoleTop",
      joint: { type: "slide", at: face, turn: facing("-y"), range: [0, size.buttonPress], home: 0 },
      solids: {
        cap: {
          ...boxSolid("abs", [width, height, depth], face, metal),
          origin: [0, times(0.5, height), 0],
          sites: { parkingBrakeButtonFace: padContact([width, depth], [0, times(0.5, height), 0], facing("+y")) },
        },
      },
    };
    return;
  }

  members.brakeBase = {
    on: "consoleTop",
    mount: {
      at: pivot,
      turn: { along: [1, 0, 0], out: [0, size.brakeRise, size.brakeRun] },
    },
  };
  const shaft = times(parking.sleeveStart, size.brakeLength);
  const sleeve = product(minus(1, parking.sleeveStart), size.brakeLength);
  members.parkingBrake = {
    on: "brakeBase",
    joint: { type: "hinge", at: [0, 0, 0], turn: facing("-x", "+y"), range: [0, size.parkingSwing], home: 0 },
    solids: {
      lever: tubeSolid("steel", [parking.radius, 0], shaft, [0, 0, 0], metal),
      sleeve: {
        ...tubeSolid("rubber", [parking.sleeve, 0], sleeve, [0, shaft, 0], trim),
        sites: {
          parkingBrakeGrip: gripContact(
            parking.grip, parking.sleeve, [0, times(0.5, sleeve), 0], facing("-z", "+y"),
          ),
        },
      },
    },
  };
}
