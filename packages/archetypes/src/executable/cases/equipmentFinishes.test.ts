import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeAccessoryWearable } from "../../internal/models/props/equipment/AutoMovieArchetypeAccessoryWearable";
import { AutoMovieArchetypeCord } from "../../internal/models/props/equipment/AutoMovieArchetypeCord";
import { AutoMovieArchetypeCyclingHelmet } from "../../internal/models/props/equipment/AutoMovieArchetypeCyclingHelmet";
import { AutoMovieArchetypeDiveMask } from "../../internal/models/props/equipment/AutoMovieArchetypeDiveMask";
import { AutoMovieArchetypeDressGlove } from "../../internal/models/props/equipment/AutoMovieArchetypeDressGlove";
import { AutoMovieArchetypeFingerRing } from "../../internal/models/props/equipment/AutoMovieArchetypeFingerRing";
import { AutoMovieArchetypeFireTorch } from "../../internal/models/props/equipment/AutoMovieArchetypeFireTorch";
import { AutoMovieArchetypeHairClip } from "../../internal/models/props/equipment/AutoMovieArchetypeHairClip";
import { AutoMovieArchetypeHairTie } from "../../internal/models/props/equipment/AutoMovieArchetypeHairTie";
import { AutoMovieArchetypeHandFan } from "../../internal/models/props/equipment/AutoMovieArchetypeHandFan";
import { AutoMovieArchetypeHandcuffs } from "../../internal/models/props/equipment/AutoMovieArchetypeHandcuffs";
import { AutoMovieArchetypeHat } from "../../internal/models/props/equipment/AutoMovieArchetypeHat";
import { AutoMovieArchetypeJewelrySmall } from "../../internal/models/props/equipment/AutoMovieArchetypeJewelrySmall";
import { AutoMovieArchetypeKeyRing } from "../../internal/models/props/equipment/AutoMovieArchetypeKeyRing";
import { AutoMovieArchetypeLaceUpShoe } from "../../internal/models/props/equipment/AutoMovieArchetypeLaceUpShoe";
import { AutoMovieArchetypeLantern } from "../../internal/models/props/equipment/AutoMovieArchetypeLantern";
import { AutoMovieArchetypeMedal } from "../../internal/models/props/equipment/AutoMovieArchetypeMedal";
import { AutoMovieArchetypeNecktie } from "../../internal/models/props/equipment/AutoMovieArchetypeNecktie";
import { AutoMovieArchetypeScarf } from "../../internal/models/props/equipment/AutoMovieArchetypeScarf";
import { AutoMovieArchetypeSelfieStick } from "../../internal/models/props/equipment/AutoMovieArchetypeSelfieStick";
import { AutoMovieArchetypeSledgehammer } from "../../internal/models/props/equipment/AutoMovieArchetypeSledgehammer";
import { AutoMovieArchetypeSpectacles } from "../../internal/models/props/equipment/AutoMovieArchetypeSpectacles";
import { AutoMovieArchetypeStageBladeProp } from "../../internal/models/props/equipment/AutoMovieArchetypeStageBladeProp";
import { AutoMovieArchetypeStageFittedCarrier } from "../../internal/models/props/equipment/AutoMovieArchetypeStageFittedCarrier";
import { AutoMovieArchetypeStageFootwear } from "../../internal/models/props/equipment/AutoMovieArchetypeStageFootwear";
import { AutoMovieArchetypeStageJacket } from "../../internal/models/props/equipment/AutoMovieArchetypeStageJacket";
import { AutoMovieArchetypeStagePrimingWire } from "../../internal/models/props/equipment/AutoMovieArchetypeStagePrimingWire";
import { AutoMovieArchetypeStageWorm } from "../../internal/models/props/equipment/AutoMovieArchetypeStageWorm";
import { AutoMovieArchetypeSwimFin } from "../../internal/models/props/equipment/AutoMovieArchetypeSwimFin";
import { AutoMovieArchetypeTabletopSocialProps } from "../../internal/models/props/household/AutoMovieArchetypeTabletopSocialProps";
import { AutoMovieArchetypeTorch } from "../../internal/models/props/equipment/AutoMovieArchetypeTorch";
import { AutoMovieArchetypeWallet } from "../../internal/models/props/equipment/AutoMovieArchetypeWallet";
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
  ["AccessoryWearable", "strap", (color) => AutoMovieArchetypeAccessoryWearable.create({
    ...AutoMovieArchetypeAccessoryWearable.REFERENCE, colors: { leather: color },
  })],
  ["Cord", "line", (color) => AutoMovieArchetypeCord.create({
    ...TEXTILE_INPUTS.cord.rope, color,
  })],
  ["CyclingHelmet", "shell", (color) => AutoMovieArchetypeCyclingHelmet.create({
    ...WEARABLE_INPUTS.helmet, colors: { shell: color },
  }, 1)],
  ["DiveMask", "lens", (color) => AutoMovieArchetypeDiveMask.create({
    ...WEARABLE_INPUTS.diveMask, colors: { lens: color },
  })],
  ["DressGlove", "palm", (color) => AutoMovieArchetypeDressGlove.create({
    kind: "leather", side: "left", ...AutoMovieArchetypeDressGlove.REFERENCE.leather, color,
  })],
  ["FingerRing", "band", (color) => AutoMovieArchetypeFingerRing.create({
    ...AutoMovieArchetypeFingerRing.REFERENCE, circumference: 0.058, colors: { band: color },
  })],
  ["FireTorch", "shaft", (color) => AutoMovieArchetypeFireTorch.create({
    ...LIGHT_INPUTS.fireTorch, colors: { shaft: color },
  })],
  ["HairClip", "barrel", (color) => AutoMovieArchetypeHairClip.create({
    kind: "clawClip", ...AutoMovieArchetypeHairClip.REFERENCE.clawClip, colors: { barrel: color },
  })],
  ["HairTie", "bendLeft", (color) => AutoMovieArchetypeHairTie.create({
    kind: "elasticBand", ...AutoMovieArchetypeHairTie.REFERENCE.elasticBand, color,
  })],
  ["HandFan", "rib0", (color) => AutoMovieArchetypeHandFan.create({
    kind: "folding", ...AutoMovieArchetypeHandFan.REFERENCE.folding, colors: { guard: color },
  })],
  ["Handcuffs", "wornBox", (color) => AutoMovieArchetypeHandcuffs.create({
    ...WRIST_INPUTS["700C"], colors: { boxes: color },
  }, 1)],
  ["Hat", "brim", (color) => AutoMovieArchetypeHat.create({
    ...WEARABLE_INPUTS.hat, colors: { hat: color },
  }, 1)],
  ["JewelrySmall", "stone", (color) => AutoMovieArchetypeJewelrySmall.create({
    kind: "earring", side: "left", ...AutoMovieArchetypeJewelrySmall.REFERENCE.earring, colors: { stone: color },
  })],
  ["KeyRing", "key0Bow", (color) => AutoMovieArchetypeKeyRing.create({
    ...AutoMovieArchetypeKeyRing.REFERENCE, keyCount: 3, colors: { bow: color },
  })],
  ["LaceUpShoe", "sole", (color) => AutoMovieArchetypeLaceUpShoe.create({
    ...WEARABLE_INPUTS.laceUpShoe, colors: { sole: color },
  })],
  ["Lantern", "globe", (color) => AutoMovieArchetypeLantern.create({
    ...LIGHT_INPUTS.lantern, colors: { glass: color },
  })],
  ["Medal", "disc", (color) => AutoMovieArchetypeMedal.create({
    diameter: 0.05, ribbon: 0.38, mass: 0.09, ribbonWidth: 0.022,
    ribbonThickness: 0.0008, slack: 0.004, thickness: 0.003, holdHeight: 0.05, colors: { disc: color },
  })],
  ["Necktie", "wideBlade", (color) => AutoMovieArchetypeNecktie.create({
    kind: "necktie", ...AutoMovieArchetypeNecktie.REFERENCE.necktie, colors: { blade: color },
  }, 1)],
  ["Scarf", "panel", (color) => AutoMovieArchetypeScarf.create({
    ...AutoMovieArchetypeScarf.REFERENCE.flat, color,
  })],
  ["SelfieStick", "gripBody", (color) => AutoMovieArchetypeSelfieStick.create({
    ...AutoMovieArchetypeSelfieStick.REFERENCE, colors: { grip: color },
  })],
  ["Sledgehammer", "head", (color) => AutoMovieArchetypeSledgehammer.create({
    kind: "sledgehammer", length: 0.9, head: 0.19, headMass: 3.5, mass: 4.5, colors: { head: color },
  })],
  ["Spectacles", "bridge", (color) => AutoMovieArchetypeSpectacles.create({
    ...AutoMovieArchetypeSpectacles.REFERENCE, colors: { frame: color },
  })],
  ["StageBladeProp", "grip", (color) => AutoMovieArchetypeStageBladeProp.create({
    kind: "sabre", length: 1, mass: 0.3, gripLength: 0.15, gripDiameter: 0.03,
    bladeWidth: 0.04, bladeThickness: 0.02, shoulder: 0.8, shoulderWidth: 0.03,
    tipDiameter: 0.02, guardWidth: 0.12, guardThickness: 0.01, guardDepth: 0.04,
    edgeStart: 0.3, bowReach: 0.055, colors: { grip: color },
  })],
  ["StageFittedCarrier", "base", (color) => AutoMovieArchetypeStageFittedCarrier.create({
    display: 1.2, mass: 0.3, colors: { base: color },
  })],
  ["StageFootwear", "pull", (color) => AutoMovieArchetypeStageFootwear.create({
    kind: "shoe", ...WEARABLE_INPUTS.stageFootwear, colors: { pull: color },
  })],
  ["StageJacket", "back", (color) => AutoMovieArchetypeStageJacket.create({
    ...JACKET_INPUTS, colors: { cloth: color },
  })],
  ["StagePrimingWire", "ring", (color) => AutoMovieArchetypeStagePrimingWire.create({
    ...TOOL_INPUTS.primingWire, colors: { wire: color },
  }, 1)],
  ["StageWorm", "staff", (color) => AutoMovieArchetypeStageWorm.create({
    ...OWN_LONG_TOOL_INPUTS.worm, colors: { staff: color },
  })],
  ["SwimFin", "blade", (color) => AutoMovieArchetypeSwimFin.create({
    ...WEARABLE_INPUTS.swimFin, colors: { blade: color },
  })],
  ["TabletopSocialProps", "back0", (color) => AutoMovieArchetypeTabletopSocialProps.create({
    kind: "singleCard", ...AutoMovieArchetypeTabletopSocialProps.REFERENCE.singleCard, colors: { back: color },
  })],
  ["Torch", "button", (color) => AutoMovieArchetypeTorch.create({
    ...TORCH_INPUTS, model: "twoCellD", colors: { button: color },
  })],
  ["Wallet", "spineHide", (color) => AutoMovieArchetypeWallet.create({
    ...AutoMovieArchetypeWallet.REFERENCE, colors: { spine: color },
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
