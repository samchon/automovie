import type { AutoMovieCompilerModel } from "@automovie/compiler";

import { hatStyleCases } from "../../cases/hatStyleCases";
import { JACKET_INPUTS } from "../../cases/internal/JACKET_INPUTS";
import { AutoMovieArchetypeAccessoryWearable as Accessory } from "../../../models/props/equipment/AutoMovieArchetypeAccessoryWearable";
import { AutoMovieArchetypeDressGlove as DressGlove } from "../../../models/props/equipment/AutoMovieArchetypeDressGlove";
import { AutoMovieArchetypeFaceMask as FaceMask } from "../../../models/props/equipment/AutoMovieArchetypeFaceMask";
import { AutoMovieArchetypeFingerRing as FingerRing } from "../../../models/props/equipment/AutoMovieArchetypeFingerRing";
import { AutoMovieArchetypeHairClip as HairClip } from "../../../models/props/equipment/AutoMovieArchetypeHairClip";
import { AutoMovieArchetypeHairTie as HairTie } from "../../../models/props/equipment/AutoMovieArchetypeHairTie";
import { AutoMovieArchetypeHandFan as HandFan } from "../../../models/props/equipment/AutoMovieArchetypeHandFan";
import { AutoMovieArchetypeHat as Hat } from "../../../models/props/equipment/AutoMovieArchetypeHat";
import { AutoMovieArchetypeJewelrySmall as Jewelry } from "../../../models/props/equipment/AutoMovieArchetypeJewelrySmall";
import { AutoMovieArchetypeNecktie as Necktie } from "../../../models/props/equipment/AutoMovieArchetypeNecktie";
import { AutoMovieArchetypeScarf as Scarf } from "../../../models/props/equipment/AutoMovieArchetypeScarf";
import { AutoMovieArchetypeSpectacles } from "../../../models/props/equipment/AutoMovieArchetypeSpectacles";
import { AutoMovieArchetypeStageJacket as Jacket } from "../../../models/props/equipment/AutoMovieArchetypeStageJacket";
import { AutoMovieArchetypeEarbuds as Earbuds } from "../../../models/props/instrument/AutoMovieArchetypeEarbuds";
import { AutoMovieArchetypeHeadphones as Headphones } from "../../../models/props/instrument/AutoMovieArchetypeHeadphones";
import { AutoMovieArchetypeWatch as Watch } from "../../../models/props/instrument/AutoMovieArchetypeWatch";
import type { ArchetypeCaptureSubjectFactory } from "../capture-subjects/ArchetypeCaptureSubjectFactory";
import type { IArchetypeCaptureSubject } from "../capture-subjects/IArchetypeCaptureSubject";
import { createStillArchetypeCaptureSubject } from "../capture-subjects/createStillArchetypeCaptureSubject";

/** Garments and what a body wears or carries on it. */
export const wornTopicCaptures: Readonly<
  Record<string, ArchetypeCaptureSubjectFactory>
> = {
  spectacles: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      open: AutoMovieArchetypeSpectacles.create({ ...AutoMovieArchetypeSpectacles.REFERENCE }, 1),
      leftFolded: {
        declaration: AutoMovieArchetypeSpectacles.create({ ...AutoMovieArchetypeSpectacles.REFERENCE }, 1),
        state: { leftTemple: [90] },
      },
      rightFolded: {
        declaration: AutoMovieArchetypeSpectacles.create({ ...AutoMovieArchetypeSpectacles.REFERENCE }, 1),
        state: { rightTemple: [90] },
      },
      folded: {
        declaration: AutoMovieArchetypeSpectacles.create({ ...AutoMovieArchetypeSpectacles.REFERENCE }, 1),
        state: { leftTemple: [90], rightTemple: [90] },
      },
    }),
  hat: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      brimHat: Hat.create({ style: "brimHat", width: 0.32, height: 0.11, depth: 0.176, thickness: 0.003, mass: 0.14 }, 1),
      baseballCap: Hat.create({ style: "baseballCap", depth: 0.176, height: 0.11, thickness: 0.003, visorLength: 0.07, mass: 0.09 }, 1),
      beanie: Hat.create({ style: "beanie", depth: 0.176, height: 0.19, thickness: 0.005, cuffHeight: 0.05, mass: 0.08 }, 1),
      sunHat: hatStyleCases["hat-brimHat-of-an-own-size"]!.create(),
      childCap: hatStyleCases["hat-baseballCap-of-an-own-cut"]!.create(),
      lowBeanie: hatStyleCases["hat-beanie-of-an-own-size"]!.create(),
    }),
  watch: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      flat: Watch.create({ depth: 0.22, thickness: 0.002, strapWidth: 0.018 }, 1),
      worn: Watch.create({ wristDiameter: 0.055, thickness: 0.002, strapWidth: 0.018 }, 1),
      crownTurned: { declaration: Watch.create({ depth: 0.22, thickness: 0.002, strapWidth: 0.018, crownDiameter: 0.004, crownSide: "right" }, 1), state: { crown: [360] } },
    }),
  fingerRing: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      rest: FingerRing.create({ circumference: 0.058, wire: 0.002, mass: 0.005 }),
      spun: { declaration: FingerRing.create({ circumference: 0.058, wire: 0.002, mass: 0.005 }), state: { spin: [360] } },
    }),
  handFan: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      folding: HandFan.create({ kind: "folding", ...HandFan.REFERENCE.folding }, 1),
      spread: { declaration: HandFan.create({ kind: "folding", ...HandFan.REFERENCE.folding }, 1), state: { spread: [150] } },
      paddle: HandFan.create({ kind: "paddle", ...HandFan.REFERENCE.paddle }, 1),
    }),
  faceMask: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      pleatedSurgical: FaceMask.create({ kind: "pleatedSurgical", ...FaceMask.REFERENCE.pleatedSurgical }, 1),
      cloth: FaceMask.create({ kind: "cloth", ...FaceMask.REFERENCE.cloth }, 1),
      respirator: FaceMask.create({ kind: "respirator", ...FaceMask.REFERENCE.respirator }, 1),
    }),
  headphones: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      overEar: Headphones.create({ kind: "overEar", ...Headphones.REFERENCE.overEar }, 1),
      onEar: Headphones.create({ kind: "onEar", ...Headphones.REFERENCE.onEar }, 1),
      stretched: { declaration: Headphones.create({ kind: "overEar", ...Headphones.REFERENCE.overEar }, 1), state: { headbandStretch: [Headphones.REFERENCE.overEar.stretch] } },
      swivelled: { declaration: Headphones.create({ kind: "overEar", ...Headphones.REFERENCE.overEar }, 1), state: { cupSwivel: [90] } },
    }),
  earbuds: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      left: Earbuds.create({ kind: "earbud", side: "left", ...Earbuds.REFERENCE.earbud }, 1),
      right: Earbuds.create({ kind: "earbud", side: "right", ...Earbuds.REFERENCE.earbud }, 1),
      closed: Earbuds.create({ kind: "chargingCase", ...Earbuds.REFERENCE.chargingCase }, 1),
      open: { declaration: Earbuds.create({ kind: "chargingCase", ...Earbuds.REFERENCE.chargingCase }, 1), state: { lid: [105] } },
    }),
  hairTie: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      elasticBand: HairTie.create({ kind: "elasticBand", ...HairTie.REFERENCE.elasticBand }, 1),
      scrunchie: HairTie.create({ kind: "scrunchie", ...HairTie.REFERENCE.scrunchie }, 1),
      stretched: { declaration: HairTie.create({ kind: "elasticBand", ...HairTie.REFERENCE.elasticBand }, 1), state: { stretch: [HairTie.REFERENCE.elasticBand.stretch] } },
      scrunchieStretched: { declaration: HairTie.create({ kind: "scrunchie", ...HairTie.REFERENCE.scrunchie }, 1), state: { stretch: [HairTie.REFERENCE.scrunchie.stretch] } },
    }),
  hairClip: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      clawClip: HairClip.create({ kind: "clawClip", ...HairClip.REFERENCE.clawClip }, 1),
      clawClipOpen: { declaration: HairClip.create({ kind: "clawClip", ...HairClip.REFERENCE.clawClip }, 1), state: { jawAngle: [25] } },
      bobbyPin: HairClip.create({ kind: "bobbyPin", ...HairClip.REFERENCE.bobbyPin }, 1),
      headband: HairClip.create({ kind: "headband", ...HairClip.REFERENCE.headband }, 1),
    }),
  jewelrySmall: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      earring: Jewelry.create({ kind: "earring", side: "left", ...Jewelry.REFERENCE.earring }, 1),
      bracelet: Jewelry.create({ kind: "bracelet", ...Jewelry.REFERENCE.bracelet }, 1),
      decorativeHairpin: Jewelry.create({ kind: "decorativeHairpin", ...Jewelry.REFERENCE.decorativeHairpin }, 1),
    }),
  necktie: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      tied: Necktie.create({ kind: "necktie", ...Necktie.REFERENCE.necktie }, 1),
      loosened: { declaration: Necktie.create({ kind: "necktie", ...Necktie.REFERENCE.necktie }, 1), state: { knotDrop: [0.08] } },
      bowtie: Necktie.create({ kind: "bowtie", ...Necktie.REFERENCE.bowtie }, 1),
    }),
  dressGlove: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      leather: DressGlove.create({ kind: "leather", side: "left", ...DressGlove.REFERENCE.leather }, 1),
      knit: DressGlove.create({ kind: "knit", side: "right", ...DressGlove.REFERENCE.knit }, 1),
      medical: DressGlove.create({ kind: "medical", side: "left", ...DressGlove.REFERENCE.medical }, 1),
    }),
  accessoryWearable: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      belt: Accessory.create({ kind: "belt", ...Accessory.REFERENCE.belt }, 1),
      pinLifted: { declaration: Accessory.create({ kind: "belt", ...Accessory.REFERENCE.belt }, 1), state: { pinHinge: [Accessory.REFERENCE.belt.pinTravel] } },
      fastenedBelt: Accessory.create({ kind: "fastenedBelt", ...Accessory.REFERENCE.fastenedBelt }, 1),
    }),
  stageJacket: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      rest: Jacket.create({ ...JACKET_INPUTS }),
      zipped: { declaration: Jacket.create({ ...JACKET_INPUTS }), state: { zip: [0.15] } },
    }),
  scarf: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      flat: Scarf.create({ ...Scarf.REFERENCE.flat }, 1),
      drapedOpen: Scarf.create({ ...Scarf.REFERENCE.drapedOpen }, 1),
      singleLoop: Scarf.create({ ...Scarf.REFERENCE.singleLoop }, 1),
      parisKnot: Scarf.create({ ...Scarf.REFERENCE.parisKnot }, 1),
    }),
};
