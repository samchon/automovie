import { test } from "vitest";

import { assertPartDetail } from "../../../internal/test/archetypes/assertPartDetail";
import { AutoMovieArchetypeAccessHardware as AccessHardware } from "./AutoMovieArchetypeAccessHardware";
import { AutoMovieArchetypeBathtub as Bathtub } from "./AutoMovieArchetypeBathtub";
import { AutoMovieArchetypeBeerTap as BeerTap } from "./AutoMovieArchetypeBeerTap";
import { AutoMovieArchetypeControl as Control } from "./AutoMovieArchetypeControl";
import { AutoMovieArchetypeKitchenSink as KitchenSink } from "./AutoMovieArchetypeKitchenSink";
import { AutoMovieArchetypeMicrowave as Microwave } from "./AutoMovieArchetypeMicrowave";
import { AutoMovieArchetypeMirror as Mirror } from "./AutoMovieArchetypeMirror";
import { AutoMovieArchetypeMixer as Mixer } from "./AutoMovieArchetypeMixer";
import { AutoMovieArchetypeOverheadBin as OverheadBin } from "./AutoMovieArchetypeOverheadBin";
import { AutoMovieArchetypeRange as Range } from "./AutoMovieArchetypeRange";
import { AutoMovieArchetypeRefrigerator as Refrigerator } from "./AutoMovieArchetypeRefrigerator";
import { AutoMovieArchetypeRobotArm as RobotArm } from "./AutoMovieArchetypeRobotArm";
import { AutoMovieArchetypeShower as Shower } from "./AutoMovieArchetypeShower";
import { AutoMovieArchetypeTap as Tap } from "./AutoMovieArchetypeTap";
import { AutoMovieArchetypeToilet as Toilet } from "./AutoMovieArchetypeToilet";
import { AutoMovieArchetypeTurnstile as Turnstile } from "./AutoMovieArchetypeTurnstile";
import { AutoMovieArchetypeVendingMachine as VendingMachine } from "./AutoMovieArchetypeVendingMachine";
import { AutoMovieArchetypeWashbasin as Washbasin } from "./AutoMovieArchetypeWashbasin";
import { AutoMovieArchetypeWashingMachine as WashingMachine } from "./AutoMovieArchetypeWashingMachine";
import { AutoMovieArchetypeWindowCovering as WindowCovering } from "./AutoMovieArchetypeWindowCovering";

test("preserves physical invariants and draws richer high detail across plumbing and tap fittings", (): void => {
  for (const [label, part] of [
    ["Bathtub", Bathtub.part()],
    ["BeerTap", BeerTap.part()],
    ["KitchenSink", KitchenSink.part()],
    ["Mixer.compose", Mixer.compose()],
    ["Mixer.deck", Mixer.deck()],
    ["Shower", Shower.part()],
    ["Tap", Tap.part()],
    ["Toilet", Toilet.part()],
    ["Washbasin", Washbasin.part()],
  ] as const) {
    assertPartDetail(part, { label });
  }
});

test("preserves physical invariants and draws richer high detail across appliances and hardware", (): void => {
  for (const [label, part] of [
    ["AccessHardware", AccessHardware.part({ kind: "key" })],
    ["Control", Control.part({ kind: "lever" })],
    ["Microwave", Microwave.part()],
    ["Mirror", Mirror.part({ kind: "cheval" })],
    ["OverheadBin", OverheadBin.part()],
    ["Range", Range.part()],
    ["Refrigerator", Refrigerator.part()],
    ["RobotArm", RobotArm.part()],
    ["Turnstile", Turnstile.part({ kind: "tripod" })],
    ["VendingMachine", VendingMachine.part()],
    ["WashingMachine", WashingMachine.part()],
    ["WindowCovering", WindowCovering.part({ kind: "curtain" })],
  ] as const) {
    assertPartDetail(part, { label });
  }
});
