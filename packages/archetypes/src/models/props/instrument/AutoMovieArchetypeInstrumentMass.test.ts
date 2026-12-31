import type { IAutoMoviePartAssembly } from "@automovie/interface";
import { test } from "vitest";

import { assertPartMassChange } from "../../../internal/test/parts/assertPartMassChange";
import { AutoMovieArchetypeCamera } from "./AutoMovieArchetypeCamera";
import { AutoMovieArchetypeDeskMonitor } from "./AutoMovieArchetypeDeskMonitor";
import { AutoMovieArchetypeDesktopKeyboard } from "./AutoMovieArchetypeDesktopKeyboard";
import { AutoMovieArchetypeEarbuds } from "./AutoMovieArchetypeEarbuds";
import { AutoMovieArchetypeGamepad } from "./AutoMovieArchetypeGamepad";
import { AutoMovieArchetypeLaptop } from "./AutoMovieArchetypeLaptop";
import { AutoMovieArchetypePaymentHardware } from "./AutoMovieArchetypePaymentHardware";
import { AutoMovieArchetypePhone } from "./AutoMovieArchetypePhone";
import { AutoMovieArchetypePresentationTools } from "./AutoMovieArchetypePresentationTools";
import { AutoMovieArchetypeProductionGear } from "./AutoMovieArchetypeProductionGear";
import { AutoMovieArchetypeRadio } from "./AutoMovieArchetypeRadio";
import { AutoMovieArchetypeRemote } from "./AutoMovieArchetypeRemote";
import { AutoMovieArchetypeStylus } from "./AutoMovieArchetypeStylus";
import { AutoMovieArchetypeTablet } from "./AutoMovieArchetypeTablet";
import { AutoMovieArchetypeWatch } from "./AutoMovieArchetypeWatch";

const cases: readonly [string, number, (kg: number) => IAutoMoviePartAssembly][] = [
  ["Camera", 0.39, (kg) => AutoMovieArchetypeCamera.part({ kg })],
  ["DeskMonitor", 6.4, (kg) => AutoMovieArchetypeDeskMonitor.part({ kg })],
  ["DesktopKeyboard", 0.84, (kg) => AutoMovieArchetypeDesktopKeyboard.part({ kg })],
  ["earbud", 0.006, (kg) => AutoMovieArchetypeEarbuds.part({ kind: "earbud", kg })],
  ["chargingCase", 0.052, (kg) => AutoMovieArchetypeEarbuds.part({ kind: "chargingCase", kg })],
  ["Gamepad", 0.32, (kg) => AutoMovieArchetypeGamepad.part({ kg })],
  ["Laptop", 1.79, (kg) => AutoMovieArchetypeLaptop.part({ kg })],
  ["paymentCard", 0.006, (kg) => AutoMovieArchetypePaymentHardware.part({ kind: "paymentCard", kg })],
  ["cardTerminal", 0.43, (kg) => AutoMovieArchetypePaymentHardware.part({ kind: "cardTerminal", kg })],
  ["Phone", 0.21, (kg) => AutoMovieArchetypePhone.part({ kg })],
  ["whiteboardMarker", 0.021, (kg) => AutoMovieArchetypePresentationTools.part({ kind: "whiteboardMarker", kg })],
  ["whiteboardMarkerCap", 0.006, (kg) => AutoMovieArchetypePresentationTools.part({ kind: "whiteboardMarkerCap", kg })],
  ["boardEraser", 0.094, (kg) => AutoMovieArchetypePresentationTools.part({ kind: "boardEraser", kg })],
  ["laserPointer", 0.046, (kg) => AutoMovieArchetypePresentationTools.part({ kind: "laserPointer", kg })],
  ["clapperboard", 0.42, (kg) => AutoMovieArchetypeProductionGear.part({ kind: "clapperboard", kg })],
  ["boomPole", 1.37, (kg) => AutoMovieArchetypeProductionGear.part({ kind: "boomPole", kg })],
  ["tripodCameraRig", 8.7, (kg) => AutoMovieArchetypeProductionGear.part({ kind: "tripodCameraRig", kg })],
  ["Radio", 0.262, (kg) => AutoMovieArchetypeRadio.part({ kg })],
  ["Remote", 0.086, (kg) => AutoMovieArchetypeRemote.part({ kg })],
  ["Stylus", 0.024, (kg) => AutoMovieArchetypeStylus.part({ kg })],
  ["Tablet", 0.71, (kg) => AutoMovieArchetypeTablet.part({ kg })],
  ["Watch", 0.026, (kg) => AutoMovieArchetypeWatch.part({ kg })],
];

test.each(cases)("%s carries a different mass without resizing the instrument", (_, kg, part) => {
  assertPartMassChange(part, kg);
});
