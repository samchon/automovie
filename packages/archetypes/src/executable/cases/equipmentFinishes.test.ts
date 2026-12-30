import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeAccessoryWearable as AccessoryWearable } from "../../models/props/equipment/AutoMovieArchetypeAccessoryWearable";
import { AutoMovieArchetypeCord as Cord } from "../../models/props/equipment/AutoMovieArchetypeCord";
import { AutoMovieArchetypeCyclingHelmet as CyclingHelmet } from "../../models/props/equipment/AutoMovieArchetypeCyclingHelmet";
import { AutoMovieArchetypeDiveMask as DiveMask } from "../../models/props/equipment/AutoMovieArchetypeDiveMask";
import { AutoMovieArchetypeDressGlove as DressGlove } from "../../models/props/equipment/AutoMovieArchetypeDressGlove";
import { AutoMovieArchetypeFingerRing as FingerRing } from "../../models/props/equipment/AutoMovieArchetypeFingerRing";
import { AutoMovieArchetypeFireTorch as FireTorch } from "../../models/props/equipment/AutoMovieArchetypeFireTorch";
import { AutoMovieArchetypeHairClip as HairClip } from "../../models/props/equipment/AutoMovieArchetypeHairClip";
import { AutoMovieArchetypeHairTie as HairTie } from "../../models/props/equipment/AutoMovieArchetypeHairTie";
import { AutoMovieArchetypeHandFan as HandFan } from "../../models/props/equipment/AutoMovieArchetypeHandFan";
import { AutoMovieArchetypeHandcuffs as Handcuffs } from "../../models/props/equipment/AutoMovieArchetypeHandcuffs";
import { AutoMovieArchetypeHat as Hat } from "../../models/props/equipment/AutoMovieArchetypeHat";
import { AutoMovieArchetypeJewelrySmall as JewelrySmall } from "../../models/props/equipment/AutoMovieArchetypeJewelrySmall";
import { AutoMovieArchetypeKeyRing as KeyRing } from "../../models/props/equipment/AutoMovieArchetypeKeyRing";
import { AutoMovieArchetypeLaceUpShoe as LaceUpShoe } from "../../models/props/equipment/AutoMovieArchetypeLaceUpShoe";
import { AutoMovieArchetypeLantern as Lantern } from "../../models/props/equipment/AutoMovieArchetypeLantern";
import { AutoMovieArchetypeMedal as Medal } from "../../models/props/equipment/AutoMovieArchetypeMedal";
import { AutoMovieArchetypeNecktie as Necktie } from "../../models/props/equipment/AutoMovieArchetypeNecktie";
import { AutoMovieArchetypeScarf as Scarf } from "../../models/props/equipment/AutoMovieArchetypeScarf";
import { AutoMovieArchetypeSelfieStick as SelfieStick } from "../../models/props/equipment/AutoMovieArchetypeSelfieStick";
import { AutoMovieArchetypeSledgehammer as Sledgehammer } from "../../models/props/equipment/AutoMovieArchetypeSledgehammer";
import { AutoMovieArchetypeSpectacles as Spectacles } from "../../models/props/equipment/AutoMovieArchetypeSpectacles";
import { AutoMovieArchetypeStageBladeProp as StageBladeProp } from "../../models/props/equipment/AutoMovieArchetypeStageBladeProp";
import { AutoMovieArchetypeStageFittedCarrier as StageFittedCarrier } from "../../models/props/equipment/AutoMovieArchetypeStageFittedCarrier";
import { AutoMovieArchetypeStageFootwear as StageFootwear } from "../../models/props/equipment/AutoMovieArchetypeStageFootwear";
import { AutoMovieArchetypeStageJacket as StageJacket } from "../../models/props/equipment/AutoMovieArchetypeStageJacket";
import { AutoMovieArchetypeStagePrimingWire as StagePrimingWire } from "../../models/props/equipment/AutoMovieArchetypeStagePrimingWire";
import { AutoMovieArchetypeStageWorm as StageWorm } from "../../models/props/equipment/AutoMovieArchetypeStageWorm";
import { AutoMovieArchetypeSwimFin as SwimFin } from "../../models/props/equipment/AutoMovieArchetypeSwimFin";
import { AutoMovieArchetypeTabletopSocialProps as TabletopSocialProps } from "../../models/props/household/AutoMovieArchetypeTabletopSocialProps";
import { AutoMovieArchetypeTorch as Torch } from "../../models/props/equipment/AutoMovieArchetypeTorch";
import { AutoMovieArchetypeWallet as Wallet } from "../../models/props/equipment/AutoMovieArchetypeWallet";
import { JACKET_INPUTS } from "./internal/JACKET_INPUTS";
import { LIGHT_INPUTS } from "./internal/LIGHT_INPUTS";
import { OWN_LONG_TOOL_INPUTS } from "./internal/OWN_LONG_TOOL_INPUTS";
import { TEXTILE_INPUTS } from "./internal/TEXTILE_INPUTS";
import { TOOL_INPUTS } from "./internal/TOOL_INPUTS";
import { TORCH_INPUTS } from "./internal/TORCH_INPUTS";
import { WEARABLE_INPUTS } from "./internal/WEARABLE_INPUTS";
import { WRIST_INPUTS } from "./internal/WRIST_INPUTS";
import { archetypeFamilyCompiler } from "./internal/archetypeFamilyCompiler";
import { publishedParts } from "./internal/publishedParts";

const cases: readonly [
  family: string,
  piece: string,
  make: (color: string) => IAutoMovieModelDeclaration<string, string>,
][] = [
  ["AccessoryWearable", "strap", (color) => AccessoryWearable.create({
    ...AccessoryWearable.REFERENCE, colors: { leather: color },
  })],
  ["Cord", "line", (color) => Cord.create({
    ...TEXTILE_INPUTS.cord.rope, color,
  })],
  ["CyclingHelmet", "shell", (color) => CyclingHelmet.create({
    ...WEARABLE_INPUTS.helmet, colors: { shell: color },
  }, 1)],
  ["DiveMask", "lens", (color) => DiveMask.create({
    ...WEARABLE_INPUTS.diveMask, colors: { lens: color },
  })],
  ["DressGlove", "palm", (color) => DressGlove.create({
    kind: "leather", side: "left", ...DressGlove.REFERENCE.leather, color,
  })],
  ["FingerRing", "band", (color) => FingerRing.create({
    ...FingerRing.REFERENCE, circumference: 0.058, colors: { band: color },
  })],
  ["FireTorch", "shaft", (color) => FireTorch.create({
    ...LIGHT_INPUTS.fireTorch, colors: { shaft: color },
  })],
  ["HairClip", "barrel", (color) => HairClip.create({
    kind: "clawClip", ...HairClip.REFERENCE.clawClip, colors: { barrel: color },
  })],
  ["HairTie", "bendLeft", (color) => HairTie.create({
    kind: "elasticBand", ...HairTie.REFERENCE.elasticBand, color,
  })],
  ["HandFan", "rib0", (color) => HandFan.create({
    kind: "folding", ...HandFan.REFERENCE.folding, colors: { guard: color },
  })],
  ["Handcuffs", "wornBox", (color) => Handcuffs.create({
    ...WRIST_INPUTS["700C"], colors: { boxes: color },
  }, 1)],
  ["Hat", "brim", (color) => Hat.create({
    ...WEARABLE_INPUTS.hat, colors: { hat: color },
  }, 1)],
  ["JewelrySmall", "stone", (color) => JewelrySmall.create({
    kind: "earring", side: "left", ...JewelrySmall.REFERENCE.earring, colors: { stone: color },
  })],
  ["KeyRing", "key0Bow", (color) => KeyRing.create({
    ...KeyRing.REFERENCE, keyCount: 3, colors: { bow: color },
  })],
  ["LaceUpShoe", "sole", (color) => LaceUpShoe.create({
    ...WEARABLE_INPUTS.laceUpShoe, colors: { sole: color },
  })],
  ["Lantern", "globe", (color) => Lantern.create({
    ...LIGHT_INPUTS.lantern, colors: { glass: color },
  })],
  ["Medal", "disc", (color) => Medal.create({
    diameter: 0.05, ribbon: 0.38, mass: 0.09, ribbonWidth: 0.022,
    ribbonThickness: 0.0008, slack: 0.004, thickness: 0.003, holdHeight: 0.05, colors: { disc: color },
  })],
  ["Necktie", "wideBlade", (color) => Necktie.create({
    kind: "necktie", ...Necktie.REFERENCE.necktie, colors: { blade: color },
  }, 1)],
  ["Scarf", "panel", (color) => Scarf.create({
    ...Scarf.REFERENCE.flat, color,
  })],
  ["SelfieStick", "gripBody", (color) => SelfieStick.create({
    ...SelfieStick.REFERENCE, colors: { grip: color },
  })],
  ["Sledgehammer", "head", (color) => Sledgehammer.create({
    kind: "sledgehammer", length: 0.9, head: 0.19, headMass: 3.5, mass: 4.5, colors: { head: color },
  })],
  ["Spectacles", "bridge", (color) => Spectacles.create({
    ...Spectacles.REFERENCE, colors: { frame: color },
  })],
  ["StageBladeProp", "grip", (color) => StageBladeProp.create({
    kind: "sabre", length: 1, mass: 0.3, gripLength: 0.15, gripDiameter: 0.03,
    bladeWidth: 0.04, bladeThickness: 0.02, shoulder: 0.8, shoulderWidth: 0.03,
    tipDiameter: 0.02, guardWidth: 0.12, guardThickness: 0.01, guardDepth: 0.04,
    edgeStart: 0.3, bowReach: 0.055, colors: { grip: color },
  })],
  ["StageFittedCarrier", "base", (color) => StageFittedCarrier.create({
    display: 1.2, mass: 0.3, colors: { base: color },
  })],
  ["StageFootwear", "pull", (color) => StageFootwear.create({
    kind: "shoe", ...WEARABLE_INPUTS.stageFootwear, colors: { pull: color },
  })],
  ["StageJacket", "back", (color) => StageJacket.create({
    ...JACKET_INPUTS, colors: { cloth: color },
  })],
  ["StagePrimingWire", "ring", (color) => StagePrimingWire.create({
    ...TOOL_INPUTS.primingWire, colors: { wire: color },
  }, 1)],
  ["StageWorm", "staff", (color) => StageWorm.create({
    ...OWN_LONG_TOOL_INPUTS.worm, colors: { staff: color },
  })],
  ["SwimFin", "blade", (color) => SwimFin.create({
    ...WEARABLE_INPUTS.swimFin, colors: { blade: color },
  })],
  ["TabletopSocialProps", "back0", (color) => TabletopSocialProps.create({
    kind: "singleCard", ...TabletopSocialProps.REFERENCE.singleCard, colors: { back: color },
  })],
  ["Torch", "button", (color) => Torch.create({
    ...TORCH_INPUTS, model: "twoCellD", colors: { button: color },
  })],
  ["Wallet", "spineHide", (color) => Wallet.create({
    ...Wallet.REFERENCE, colors: { spine: color },
  })],
];

test.each(cases)("%s.create publishes the selected color on %s", (_, piece, make) => {
  const compiler = archetypeFamilyCompiler;
  for (const color of ["#164278", "#c5832e"]) {
    const publication = requireArchetypeFixture(compiler.model.compile(make(color)));
    const { parts, materials } = publication.model;
    for (const id of publishedParts({ compiler, publication }, piece)) {
      const cell = parts.find((part) => part.id === id);
      assert.ok(cell, id);
      const material = materials.find((entry) => entry.id === cell.material);
      assert.equal(material?.baseColor.hex, color, id);
    }
  }
});
