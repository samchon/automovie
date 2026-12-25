import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieArchetypeDoor } from "../../models/architecture/building/AutoMovieArchetypeDoor";
import { AutoMovieArchetypeGate } from "../../models/architecture/building/AutoMovieArchetypeGate";
import { AutoMovieArchetypeHatch } from "../../models/architecture/building/AutoMovieArchetypeHatch";
import { AutoMovieArchetypeSaloonDoor } from "../../models/architecture/building/AutoMovieArchetypeSaloonDoor";
import { AutoMovieArchetypeSectionalDoor } from "../../models/architecture/building/AutoMovieArchetypeSectionalDoor";
import { AutoMovieArchetypeStairs } from "../../models/architecture/building/AutoMovieArchetypeStairs";
import { AutoMovieArchetypeWindow } from "../../models/architecture/building/AutoMovieArchetypeWindow";
import { AutoMovieArchetypeAccessHardware } from "../../models/architecture/interior/AutoMovieArchetypeAccessHardware";
import { AutoMovieArchetypeMicrowave } from "../../models/architecture/interior/AutoMovieArchetypeMicrowave";
import { AutoMovieArchetypeRange } from "../../models/architecture/interior/AutoMovieArchetypeRange";
import { AutoMovieArchetypeRefrigerator } from "../../models/architecture/interior/AutoMovieArchetypeRefrigerator";
import { AutoMovieArchetypeVendingMachine } from "../../models/architecture/interior/AutoMovieArchetypeVendingMachine";
import { AutoMovieArchetypeWashingMachine } from "../../models/architecture/interior/AutoMovieArchetypeWashingMachine";
import { AutoMovieArchetypeAtm } from "../../models/architecture/structure/AutoMovieArchetypeAtm";
import { AutoMovieArchetypeDrawbridge } from "../../models/architecture/structure/AutoMovieArchetypeDrawbridge";
import { AutoMovieArchetypeFloorHazardPatch } from "../../models/architecture/structure/AutoMovieArchetypeFloorHazardPatch";
import { AutoMovieArchetypeHandhold } from "../../models/architecture/structure/AutoMovieArchetypeHandhold";
import { AutoMovieArchetypeKerb } from "../../models/architecture/structure/AutoMovieArchetypeKerb";
import { AutoMovieArchetypePayStation } from "../../models/architecture/structure/AutoMovieArchetypePayStation";
import { AutoMovieArchetypeRamp } from "../../models/architecture/structure/AutoMovieArchetypeRamp";
import { BUILDING_INPUTS } from "./internal/BUILDING_INPUTS";
import { MACHINE_INPUTS } from "./internal/MACHINE_INPUTS";

const OWN = "#010203";

/** The author's one color for each name that has a color. */
const all = <Name extends string>(colors: Readonly<Record<Name, string>>): Record<Name, string> =>
  Object.fromEntries(Object.keys(colors).map((name) => [name, OWN])) as Record<Name, string>;

const painted = ({ parts }: IAutoMovieModelDeclaration<string, string>): (string | undefined)[] => [
  ...new Set(parts.map(({ color }) => color)),
];

describe("colors of openings, stairs and fixed machines", () => {
  const made: Readonly<Record<string, IAutoMovieModelDeclaration<string, string>>> = {
    leverDoor: AutoMovieArchetypeDoor.create({ kind: "hinged", hinge: "right", hardware: "lever", colors: all(AutoMovieArchetypeDoor.COLORS) }, 1),
    plateDoor: AutoMovieArchetypeDoor.create({ kind: "hinged", hinge: "right", hardware: "plate", backset: 0.09, colors: all(AutoMovieArchetypeDoor.COLORS) }, 1),
    slidingDoor: AutoMovieArchetypeDoor.create({ kind: "sliding", hinge: "right", colors: all(AutoMovieArchetypeDoor.COLORS) }, 1),
    turnstile: AutoMovieArchetypeGate.create({ ...BUILDING_INPUTS.turnstile, colors: all(AutoMovieArchetypeGate.COLORS) }, 1),
    speedGate: AutoMovieArchetypeGate.create({ ...BUILDING_INPUTS.speedGate, colors: all(AutoMovieArchetypeGate.COLORS) }, 1),
    hatch: AutoMovieArchetypeHatch.create({ ...BUILDING_INPUTS.hatch, color: OWN }, 1),
    kerb: AutoMovieArchetypeKerb.create({ kind: "kerb", height: 0.12, color: OWN }, 1),
    saloonDoor: AutoMovieArchetypeSaloonDoor.create({ ...BUILDING_INPUTS.saloonDoor, color: OWN }, 1),
    sectionalDoor: AutoMovieArchetypeSectionalDoor.create({ ...BUILDING_INPUTS.sectionalDoor, colors: all(AutoMovieArchetypeSectionalDoor.COLORS) }, 1),
    casement: AutoMovieArchetypeWindow.create({ ...BUILDING_INPUTS.casement, colors: all(AutoMovieArchetypeWindow.COLORS) }, 1),
    hungWindow: AutoMovieArchetypeWindow.create({ ...BUILDING_INPUTS.hung, colors: all(AutoMovieArchetypeWindow.COLORS) }, 1),
    slidingWindow: AutoMovieArchetypeWindow.create({ ...BUILDING_INPUTS.sliding, colors: all(AutoMovieArchetypeWindow.COLORS) }, 1),
    stairs: AutoMovieArchetypeStairs.create({ ...BUILDING_INPUTS.stairs, steps: 4, colors: all(AutoMovieArchetypeStairs.COLORS) }, 1),
    ramp: AutoMovieArchetypeRamp.create({ ...BUILDING_INPUTS.ramp, slope: 1 / 12, colors: all(AutoMovieArchetypeRamp.COLORS) }, 1),
    drawbridge: AutoMovieArchetypeDrawbridge.create({ colors: all(AutoMovieArchetypeDrawbridge.COLORS) }),
    pole: AutoMovieArchetypeHandhold.create({ ...BUILDING_INPUTS.pole, colors: all(AutoMovieArchetypeHandhold.COLORS) }, 1),
    strap: AutoMovieArchetypeHandhold.create({ ...BUILDING_INPUTS.strap, colors: all(AutoMovieArchetypeHandhold.COLORS) }, 1),
    key: AutoMovieArchetypeAccessHardware.create({ kind: "key", ...AutoMovieArchetypeAccessHardware.REFERENCE.key, colors: all(AutoMovieArchetypeAccessHardware.COLORS) }, 1),
    keycard: AutoMovieArchetypeAccessHardware.create({ kind: "keycard", ...AutoMovieArchetypeAccessHardware.REFERENCE.keycard, colors: all(AutoMovieArchetypeAccessHardware.COLORS) }, 1),
    accessKeypad: AutoMovieArchetypeAccessHardware.create({ kind: "accessKeypad", ...AutoMovieArchetypeAccessHardware.REFERENCE.accessKeypad, colors: all(AutoMovieArchetypeAccessHardware.COLORS) }, 1),
    doorbell: AutoMovieArchetypeAccessHardware.create({ kind: "doorbell", ...AutoMovieArchetypeAccessHardware.REFERENCE.doorbell, colors: all(AutoMovieArchetypeAccessHardware.COLORS) }, 1),
    microwave: AutoMovieArchetypeMicrowave.create({ colors: all(AutoMovieArchetypeMicrowave.COLORS) }, 1),
    range: AutoMovieArchetypeRange.create({ colors: all(AutoMovieArchetypeRange.COLORS) }, 1),
    refrigerator: AutoMovieArchetypeRefrigerator.create({ colors: all(AutoMovieArchetypeRefrigerator.COLORS) }, 1),
    washingMachine: AutoMovieArchetypeWashingMachine.create({ colors: all(AutoMovieArchetypeWashingMachine.COLORS) }, 1),
    vendingMachine: AutoMovieArchetypeVendingMachine.create({ model: "Merchant 4", mass: MACHINE_INPUTS.vendingMachine.mass, packetColors: [OWN], colors: all(AutoMovieArchetypeVendingMachine.COLORS) }, 1),
    atm: AutoMovieArchetypeAtm.create({ mass: MACHINE_INPUTS.atm.mass, colors: all(AutoMovieArchetypeAtm.COLORS) }, 1),
    payStation: AutoMovieArchetypePayStation.create({ mass: MACHINE_INPUTS.payStation.mass, colors: all(AutoMovieArchetypePayStation.COLORS) }, 1),
    wetFloorSign: AutoMovieArchetypeFloorHazardPatch.create({ kind: "wetFloorSign", ...AutoMovieArchetypeFloorHazardPatch.REFERENCE.wetFloorSign, colors: all(AutoMovieArchetypeFloorHazardPatch.SIGN_COLORS) }, 1),
  };
  for (const [name, declaration] of Object.entries(made))
    test(`${name} leaves no part in a color that its author replaced`, () => {
      assert.deepEqual(painted(declaration), [OWN]);
    });

  test("a cash machine's three keys beside the figures have colors of their own", () => {
    const { COLORS } = AutoMovieArchetypeAtm;
    const atm = AutoMovieArchetypeAtm.create({ mass: MACHINE_INPUTS.atm.mass, colors: { enter: OWN } }, 1);
    const color = (id: string) => atm.parts.find((part) => part.id === `${id}-cap`)!.color;
    assert.equal(color("keyCancel"), COLORS.cancel);
    assert.equal(color("keyClear"), COLORS.clear);
    assert.equal(color("keyEnter"), OWN);
  });
});
