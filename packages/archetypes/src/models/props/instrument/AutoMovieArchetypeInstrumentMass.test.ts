import type { IAutoMoviePartAssembly } from "@automovie/interface";
import { test } from "vitest";

import { assertPartMassChange } from "../../../internal/test/parts/assertPartMassChange";
import { AutoMovieArchetypeCamera as Camera } from "./AutoMovieArchetypeCamera";
import { AutoMovieArchetypeDeskMonitor as DeskMonitor } from "./AutoMovieArchetypeDeskMonitor";
import { AutoMovieArchetypeDesktopKeyboard as DesktopKeyboard } from "./AutoMovieArchetypeDesktopKeyboard";
import { AutoMovieArchetypeEarbuds as Earbuds } from "./AutoMovieArchetypeEarbuds";
import { AutoMovieArchetypeGamepad as Gamepad } from "./AutoMovieArchetypeGamepad";
import { AutoMovieArchetypeLaptop as Laptop } from "./AutoMovieArchetypeLaptop";
import { AutoMovieArchetypePaymentHardware as PaymentHardware } from "./AutoMovieArchetypePaymentHardware";
import { AutoMovieArchetypePhone as Phone } from "./AutoMovieArchetypePhone";
import { AutoMovieArchetypePresentationTools as PresentationTools } from "./AutoMovieArchetypePresentationTools";
import { AutoMovieArchetypeProductionGear as ProductionGear } from "./AutoMovieArchetypeProductionGear";
import { AutoMovieArchetypeRadio as Radio } from "./AutoMovieArchetypeRadio";
import { AutoMovieArchetypeRemote as Remote } from "./AutoMovieArchetypeRemote";
import { AutoMovieArchetypeStylus as Stylus } from "./AutoMovieArchetypeStylus";
import { AutoMovieArchetypeTablet as Tablet } from "./AutoMovieArchetypeTablet";
import { AutoMovieArchetypeWatch as Watch } from "./AutoMovieArchetypeWatch";

const cases: readonly [string, number, (kg: number) => IAutoMoviePartAssembly][] = [
  ["Camera", 0.39, (kg) => Camera.part({ kg })],
  ["DeskMonitor", 6.4, (kg) => DeskMonitor.part({ kg })],
  ["DesktopKeyboard", 0.84, (kg) => DesktopKeyboard.part({ kg })],
  ["earbud", 0.006, (kg) => Earbuds.part({ kind: "earbud", kg })],
  ["chargingCase", 0.052, (kg) => Earbuds.part({ kind: "chargingCase", kg })],
  ["Gamepad", 0.32, (kg) => Gamepad.part({ kg })],
  ["Laptop", 1.79, (kg) => Laptop.part({ kg })],
  ["paymentCard", 0.006, (kg) => PaymentHardware.part({ kind: "paymentCard", kg })],
  ["cardTerminal", 0.43, (kg) => PaymentHardware.part({ kind: "cardTerminal", kg })],
  ["Phone", 0.21, (kg) => Phone.part({ kg })],
  ["whiteboardMarker", 0.021, (kg) => PresentationTools.part({ kind: "whiteboardMarker", kg })],
  ["whiteboardMarkerCap", 0.006, (kg) => PresentationTools.part({ kind: "whiteboardMarkerCap", kg })],
  ["boardEraser", 0.094, (kg) => PresentationTools.part({ kind: "boardEraser", kg })],
  ["laserPointer", 0.046, (kg) => PresentationTools.part({ kind: "laserPointer", kg })],
  ["clapperboard", 0.42, (kg) => ProductionGear.part({ kind: "clapperboard", kg })],
  ["boomPole", 1.37, (kg) => ProductionGear.part({ kind: "boomPole", kg })],
  ["tripodCameraRig", 8.7, (kg) => ProductionGear.part({ kind: "tripodCameraRig", kg })],
  ["Radio", 0.262, (kg) => Radio.part({ kg })],
  ["Remote", 0.086, (kg) => Remote.part({ kg })],
  ["Stylus", 0.024, (kg) => Stylus.part({ kg })],
  ["Tablet", 0.71, (kg) => Tablet.part({ kg })],
  ["Watch", 0.026, (kg) => Watch.part({ kg })],
];

test.each(cases)("%s carries a different mass without resizing the instrument", (_, kg, part) => {
  assertPartMassChange(part, kg);
});
