import type { IAutoMoviePart } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieArchetypeDoor } from "../../templates/architecture/AutoMovieArchetypeDoor";
import { AutoMovieArchetypeGate } from "../../templates/architecture/AutoMovieArchetypeGate";
import { AutoMovieArchetypeHatch } from "../../templates/architecture/AutoMovieArchetypeHatch";
import { AutoMovieArchetypeSaloonDoor } from "../../templates/architecture/AutoMovieArchetypeSaloonDoor";
import { AutoMovieArchetypeSectionalDoor } from "../../templates/architecture/AutoMovieArchetypeSectionalDoor";
import { AutoMovieArchetypeStairs } from "../../templates/architecture/AutoMovieArchetypeStairs";
import { AutoMovieArchetypeWindow } from "../../templates/architecture/AutoMovieArchetypeWindow";
import { AutoMovieArchetypeAccessHardware } from "../../templates/architecture/AutoMovieArchetypeAccessHardware";
import { AutoMovieArchetypeMicrowave } from "../../templates/architecture/AutoMovieArchetypeMicrowave";
import { AutoMovieArchetypeRange } from "../../templates/architecture/AutoMovieArchetypeRange";
import { AutoMovieArchetypeRefrigerator } from "../../templates/architecture/AutoMovieArchetypeRefrigerator";
import { AutoMovieArchetypeVendingMachine } from "../../templates/architecture/AutoMovieArchetypeVendingMachine";
import { AutoMovieArchetypeWashingMachine } from "../../templates/architecture/AutoMovieArchetypeWashingMachine";
import { AutoMovieArchetypeAtm } from "../../templates/architecture/AutoMovieArchetypeAtm";
import { AutoMovieArchetypeDrawbridge } from "../../templates/architecture/AutoMovieArchetypeDrawbridge";
import { AutoMovieArchetypeFloorHazardPatch } from "../../templates/architecture/AutoMovieArchetypeFloorHazardPatch";
import { AutoMovieArchetypeHandhold } from "../../templates/architecture/AutoMovieArchetypeHandhold";
import { AutoMovieArchetypeKerb } from "../../templates/architecture/AutoMovieArchetypeKerb";
import { AutoMovieArchetypePayStation } from "../../templates/architecture/AutoMovieArchetypePayStation";
import { AutoMovieArchetypeRamp } from "../../templates/architecture/AutoMovieArchetypeRamp";
import { BUILDING_INPUTS } from "./internal/BUILDING_INPUTS";
import { MACHINE_INPUTS } from "./internal/MACHINE_INPUTS";
import { collectPartColors, findPartColor } from "./internal/collectPartColors";

const OWN = "#010203";

/** The author's one color for each name that has a color. */
const all = <Name extends string>(colors: Readonly<Record<Name, string>>): Record<Name, string> =>
  Object.fromEntries(Object.keys(colors).map((name) => [name, OWN])) as Record<Name, string>;

const painted = (part: IAutoMoviePart): (string | undefined)[] => [...new Set(collectPartColors(part))];

describe("colors of openings, stairs and fixed machines", () => {
  const made: Readonly<Record<string, IAutoMoviePart>> = {
    leverDoor: AutoMovieArchetypeDoor.part({ kind: "hinged", hinge: "right", hardware: "lever", colors: all(AutoMovieArchetypeDoor.COLORS) }),
    plateDoor: AutoMovieArchetypeDoor.part({ kind: "hinged", hinge: "right", hardware: "plate", backset: 0.09, colors: all(AutoMovieArchetypeDoor.COLORS) }),
    slidingDoor: AutoMovieArchetypeDoor.part({ kind: "sliding", hinge: "right", colors: all(AutoMovieArchetypeDoor.COLORS) }),
    turnstile: AutoMovieArchetypeGate.part({ ...BUILDING_INPUTS.turnstile, colors: all(AutoMovieArchetypeGate.COLORS) }),
    speedGate: AutoMovieArchetypeGate.part({ ...BUILDING_INPUTS.speedGate, colors: all(AutoMovieArchetypeGate.COLORS) }),
    hatch: AutoMovieArchetypeHatch.part({ ...BUILDING_INPUTS.hatch, color: OWN }),
    kerb: AutoMovieArchetypeKerb.part({ kind: "kerb", height: 0.12, color: OWN }),
    saloonDoor: AutoMovieArchetypeSaloonDoor.part({ ...BUILDING_INPUTS.saloonDoor, color: OWN }),
    sectionalDoor: AutoMovieArchetypeSectionalDoor.part({ ...BUILDING_INPUTS.sectionalDoor, colors: all(AutoMovieArchetypeSectionalDoor.COLORS) }),
    casement: AutoMovieArchetypeWindow.part({ ...BUILDING_INPUTS.casement, colors: all(AutoMovieArchetypeWindow.COLORS) }),
    hungWindow: AutoMovieArchetypeWindow.part({ ...BUILDING_INPUTS.hung, colors: all(AutoMovieArchetypeWindow.COLORS) }),
    slidingWindow: AutoMovieArchetypeWindow.part({ ...BUILDING_INPUTS.sliding, colors: all(AutoMovieArchetypeWindow.COLORS) }),
    stairs: AutoMovieArchetypeStairs.part({ ...BUILDING_INPUTS.stairs, steps: 4, colors: all(AutoMovieArchetypeStairs.COLORS) }),
    ramp: AutoMovieArchetypeRamp.part({ ...BUILDING_INPUTS.ramp, slope: 1 / 12, colors: all(AutoMovieArchetypeRamp.COLORS) }),
    drawbridge: AutoMovieArchetypeDrawbridge.part({ colors: all(AutoMovieArchetypeDrawbridge.COLORS) }),
    pole: AutoMovieArchetypeHandhold.part({ ...BUILDING_INPUTS.pole, colors: all(AutoMovieArchetypeHandhold.COLORS) }),
    strap: AutoMovieArchetypeHandhold.part({ ...BUILDING_INPUTS.strap, colors: all(AutoMovieArchetypeHandhold.COLORS) }),
    key: AutoMovieArchetypeAccessHardware.part({ kind: "key", ...AutoMovieArchetypeAccessHardware.REFERENCE.key, colors: all(AutoMovieArchetypeAccessHardware.COLORS) }),
    keycard: AutoMovieArchetypeAccessHardware.part({ kind: "keycard", ...AutoMovieArchetypeAccessHardware.REFERENCE.keycard, colors: all(AutoMovieArchetypeAccessHardware.COLORS) }),
    accessKeypad: AutoMovieArchetypeAccessHardware.part({ kind: "accessKeypad", ...AutoMovieArchetypeAccessHardware.REFERENCE.accessKeypad, colors: all(AutoMovieArchetypeAccessHardware.COLORS) }),
    doorbell: AutoMovieArchetypeAccessHardware.part({ kind: "doorbell", ...AutoMovieArchetypeAccessHardware.REFERENCE.doorbell, colors: all(AutoMovieArchetypeAccessHardware.COLORS) }),
    microwave: AutoMovieArchetypeMicrowave.part({ colors: all(AutoMovieArchetypeMicrowave.COLORS) }),
    range: AutoMovieArchetypeRange.part({ colors: all(AutoMovieArchetypeRange.COLORS) }),
    refrigerator: AutoMovieArchetypeRefrigerator.part({ colors: all(AutoMovieArchetypeRefrigerator.COLORS) }),
    washingMachine: AutoMovieArchetypeWashingMachine.part({ colors: all(AutoMovieArchetypeWashingMachine.COLORS) }),
    vendingMachine: AutoMovieArchetypeVendingMachine.part({ model: "Merchant 4", mass: MACHINE_INPUTS.vendingMachine.mass, packetColors: [OWN], colors: all(AutoMovieArchetypeVendingMachine.COLORS) }),
    atm: AutoMovieArchetypeAtm.part({ mass: MACHINE_INPUTS.atm.mass, colors: all(AutoMovieArchetypeAtm.COLORS) }),
    payStation: AutoMovieArchetypePayStation.part({ mass: MACHINE_INPUTS.payStation.mass, colors: all(AutoMovieArchetypePayStation.COLORS) }),
    wetFloorSign: AutoMovieArchetypeFloorHazardPatch.part({ kind: "wetFloorSign", ...AutoMovieArchetypeFloorHazardPatch.REFERENCE.wetFloorSign, colors: all(AutoMovieArchetypeFloorHazardPatch.SIGN_COLORS) }),
  };
  for (const [name, declaration] of Object.entries(made))
    test(`${name} leaves no part in a color that its author replaced`, () => {
      assert.deepEqual(painted(declaration), [OWN]);
    });

  test("a cash machine's three keys beside the figures have colors of their own", () => {
    const { COLORS } = AutoMovieArchetypeAtm;
    const atm = AutoMovieArchetypeAtm.part({ mass: MACHINE_INPUTS.atm.mass, colors: { enter: OWN } });
    const color = (id: string) => {
      const key = atm.uses[id]?.part;
      assert.ok(key && "type" in key && key.type === "assembly", id);
      return findPartColor(key, "cap");
    };
    assert.equal(color("keyCancel"), COLORS.cancel);
    assert.equal(color("keyClear"), COLORS.clear);
    assert.equal(color("keyEnter"), OWN);
  });
});
