import { test } from "vitest";

import { assertPartDetail } from "../../../internal/test/archetypes/assertPartDetail";
import { AutoMovieArchetypeAccessHardware } from "./AutoMovieArchetypeAccessHardware";
import { AutoMovieArchetypeBathtub } from "./AutoMovieArchetypeBathtub";
import { AutoMovieArchetypeBeerTap } from "./AutoMovieArchetypeBeerTap";
import { AutoMovieArchetypeControl } from "./AutoMovieArchetypeControl";
import { AutoMovieArchetypeKitchenSink } from "./AutoMovieArchetypeKitchenSink";
import { AutoMovieArchetypeMicrowave } from "./AutoMovieArchetypeMicrowave";
import { AutoMovieArchetypeMirror } from "./AutoMovieArchetypeMirror";
import { AutoMovieArchetypeMixer } from "./AutoMovieArchetypeMixer";
import { AutoMovieArchetypeOverheadBin } from "./AutoMovieArchetypeOverheadBin";
import { AutoMovieArchetypeRange } from "./AutoMovieArchetypeRange";
import { AutoMovieArchetypeRefrigerator } from "./AutoMovieArchetypeRefrigerator";
import { AutoMovieArchetypeRobotArm } from "./AutoMovieArchetypeRobotArm";
import { AutoMovieArchetypeShower } from "./AutoMovieArchetypeShower";
import { AutoMovieArchetypeTap } from "./AutoMovieArchetypeTap";
import { AutoMovieArchetypeToilet } from "./AutoMovieArchetypeToilet";
import { AutoMovieArchetypeTurnstile } from "./AutoMovieArchetypeTurnstile";
import { AutoMovieArchetypeVendingMachine } from "./AutoMovieArchetypeVendingMachine";
import { AutoMovieArchetypeWashbasin } from "./AutoMovieArchetypeWashbasin";
import { AutoMovieArchetypeWashingMachine } from "./AutoMovieArchetypeWashingMachine";
import { AutoMovieArchetypeWindowCovering } from "./AutoMovieArchetypeWindowCovering";

test("preserves physical invariants and draws richer high detail across plumbing and tap fittings", (): void => {
  for (const [label, part] of [
    ["Bathtub", AutoMovieArchetypeBathtub.part()],
    ["BeerTap", AutoMovieArchetypeBeerTap.part()],
    ["KitchenSink", AutoMovieArchetypeKitchenSink.part()],
    ["Mixer.compose", AutoMovieArchetypeMixer.compose()],
    ["Mixer.deck", AutoMovieArchetypeMixer.deck()],
    ["Shower", AutoMovieArchetypeShower.part()],
    ["Tap", AutoMovieArchetypeTap.part()],
    ["Toilet", AutoMovieArchetypeToilet.part()],
    ["Washbasin", AutoMovieArchetypeWashbasin.part()],
  ] as const) {
    assertPartDetail(part, { label });
  }
});

test("preserves physical invariants and draws richer high detail across appliances and hardware", (): void => {
  for (const [label, part] of [
    ["AccessHardware", AutoMovieArchetypeAccessHardware.part({ kind: "key" })],
    ["Control", AutoMovieArchetypeControl.part({ kind: "lever" })],
    ["Microwave", AutoMovieArchetypeMicrowave.part()],
    ["Mirror", AutoMovieArchetypeMirror.part({ kind: "cheval" })],
    ["OverheadBin", AutoMovieArchetypeOverheadBin.part()],
    ["Range", AutoMovieArchetypeRange.part()],
    ["Refrigerator", AutoMovieArchetypeRefrigerator.part()],
    ["RobotArm", AutoMovieArchetypeRobotArm.part()],
    ["Turnstile", AutoMovieArchetypeTurnstile.part({ kind: "tripod" })],
    ["VendingMachine", AutoMovieArchetypeVendingMachine.part()],
    ["WashingMachine", AutoMovieArchetypeWashingMachine.part()],
    ["WindowCovering", AutoMovieArchetypeWindowCovering.part({ kind: "curtain" })],
  ] as const) {
    assertPartDetail(part, { label });
  }
});
