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
      open: AutoMovieArchetypeSpectacles.create({ location: { file: "src/executable/internal/topics/wornTopicCaptures.ts", line: 30, column: 13 }, ...AutoMovieArchetypeSpectacles.REFERENCE }, 1),
      leftFolded: {
        declaration: AutoMovieArchetypeSpectacles.create({ location: { file: "src/executable/internal/topics/wornTopicCaptures.ts", line: 32, column: 22 }, ...AutoMovieArchetypeSpectacles.REFERENCE }, 1),
        state: { leftHinge: [90] },
      },
      rightFolded: {
        declaration: AutoMovieArchetypeSpectacles.create({ location: { file: "src/executable/internal/topics/wornTopicCaptures.ts", line: 36, column: 22 }, ...AutoMovieArchetypeSpectacles.REFERENCE }, 1),
        state: { rightHinge: [90] },
      },
      folded: {
        declaration: AutoMovieArchetypeSpectacles.create({ location: { file: "src/executable/internal/topics/wornTopicCaptures.ts", line: 40, column: 22 }, ...AutoMovieArchetypeSpectacles.REFERENCE }, 1),
        state: { leftHinge: [90], rightHinge: [90] },
      },
    }),
  hat: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      brimHat: Hat.create({ location: { file: "src/executable/internal/topics/wornTopicCaptures.ts", line: 46, column: 16 }, style: "brimHat", width: 0.32, height: 0.11, depth: 0.176, thickness: 0.003, mass: 0.14 }, 1),
      baseballCap: Hat.create({ location: { file: "src/executable/internal/topics/wornTopicCaptures.ts", line: 47, column: 20 }, style: "baseballCap", depth: 0.176, height: 0.11, thickness: 0.003, visorLength: 0.07, mass: 0.09 }, 1),
      beanie: Hat.create({ location: { file: "src/executable/internal/topics/wornTopicCaptures.ts", line: 48, column: 15 }, style: "beanie", depth: 0.176, height: 0.19, thickness: 0.005, cuffHeight: 0.05, mass: 0.08 }, 1),
      sunHat: hatStyleCases["hat-brimHat-of-an-own-size"]!.create(),
      childCap: hatStyleCases["hat-baseballCap-of-an-own-cut"]!.create(),
      lowBeanie: hatStyleCases["hat-beanie-of-an-own-size"]!.create(),
    }),
  watch: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      flat: Watch.create({ location: { file: "src/executable/internal/topics/wornTopicCaptures.ts", line: 52, column: 13 }, depth: 0.22, thickness: 0.002, strapWidth: 0.018 }, 1),
      worn: Watch.create({ location: { file: "src/executable/internal/topics/wornTopicCaptures.ts", line: 53, column: 13 }, wristDiameter: 0.055, thickness: 0.002, strapWidth: 0.018 }, 1),
      crownTurned: { declaration: Watch.create({ location: { file: "src/executable/internal/topics/wornTopicCaptures.ts", line: 54, column: 35 }, depth: 0.22, thickness: 0.002, strapWidth: 0.018, crownDiameter: 0.004, crownSide: "right" }, 1), state: { crown: [360] } },
    }),
  fingerRing: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      rest: FingerRing.create({ location: { file: "src/executable/internal/topics/wornTopicCaptures.ts", line: 58, column: 13 }, circumference: 0.058, wire: 0.002, mass: 0.005 }),
      spun: { declaration: FingerRing.create({ location: { file: "src/executable/internal/topics/wornTopicCaptures.ts", line: 59, column: 28 }, circumference: 0.058, wire: 0.002, mass: 0.005 }), state: { spin: [360] } },
    }),
  handFan: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      folding: HandFan.create({ location: { file: "src/executable/internal/topics/wornTopicCaptures.ts", line: 63, column: 16 }, kind: "folding", ...HandFan.REFERENCE.folding }, 1),
      spread: { declaration: HandFan.create({ location: { file: "src/executable/internal/topics/wornTopicCaptures.ts", line: 64, column: 30 }, kind: "folding", ...HandFan.REFERENCE.folding }, 1), state: { spread: [150] } },
      paddle: HandFan.create({ location: { file: "src/executable/internal/topics/wornTopicCaptures.ts", line: 65, column: 15 }, kind: "paddle", ...HandFan.REFERENCE.paddle }, 1),
    }),
  faceMask: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      pleatedSurgical: FaceMask.create({ location: { file: "src/executable/internal/topics/wornTopicCaptures.ts", line: 69, column: 24 }, kind: "pleatedSurgical", ...FaceMask.REFERENCE.pleatedSurgical }, 1),
      cloth: FaceMask.create({ location: { file: "src/executable/internal/topics/wornTopicCaptures.ts", line: 70, column: 14 }, kind: "cloth", ...FaceMask.REFERENCE.cloth }, 1),
      respirator: FaceMask.create({ location: { file: "src/executable/internal/topics/wornTopicCaptures.ts", line: 71, column: 19 }, kind: "respirator", ...FaceMask.REFERENCE.respirator }, 1),
    }),
  headphones: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      overEar: Headphones.create({ location: { file: "src/executable/internal/topics/wornTopicCaptures.ts", line: 75, column: 16 }, kind: "overEar", ...Headphones.REFERENCE.overEar }, 1),
      onEar: Headphones.create({ location: { file: "src/executable/internal/topics/wornTopicCaptures.ts", line: 76, column: 14 }, kind: "onEar", ...Headphones.REFERENCE.onEar }, 1),
      stretched: { declaration: Headphones.create({ location: { file: "src/executable/internal/topics/wornTopicCaptures.ts", line: 77, column: 33 }, kind: "overEar", ...Headphones.REFERENCE.overEar }, 1), state: { headbandStretch: [Headphones.REFERENCE.overEar.stretch] } },
      swivelled: { declaration: Headphones.create({ location: { file: "src/executable/internal/topics/wornTopicCaptures.ts", line: 78, column: 33 }, kind: "overEar", ...Headphones.REFERENCE.overEar }, 1), state: { cupSwivel: [90] } },
    }),
  earbuds: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      left: Earbuds.create({ location: { file: "src/executable/internal/topics/wornTopicCaptures.ts", line: 82, column: 13 }, kind: "earbud", side: "left", ...Earbuds.REFERENCE.earbud }, 1),
      right: Earbuds.create({ location: { file: "src/executable/internal/topics/wornTopicCaptures.ts", line: 83, column: 14 }, kind: "earbud", side: "right", ...Earbuds.REFERENCE.earbud }, 1),
      closed: Earbuds.create({ location: { file: "src/executable/internal/topics/wornTopicCaptures.ts", line: 84, column: 15 }, kind: "chargingCase", ...Earbuds.REFERENCE.chargingCase }, 1),
      open: { declaration: Earbuds.create({ location: { file: "src/executable/internal/topics/wornTopicCaptures.ts", line: 85, column: 28 }, kind: "chargingCase", ...Earbuds.REFERENCE.chargingCase }, 1), state: { lid: [105] } },
    }),
  hairTie: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      elasticBand: HairTie.create({ location: { file: "src/executable/internal/topics/wornTopicCaptures.ts", line: 89, column: 20 }, kind: "elasticBand", ...HairTie.REFERENCE.elasticBand }, 1),
      scrunchie: HairTie.create({ location: { file: "src/executable/internal/topics/wornTopicCaptures.ts", line: 90, column: 18 }, kind: "scrunchie", ...HairTie.REFERENCE.scrunchie }, 1),
      stretched: { declaration: HairTie.create({ location: { file: "src/executable/internal/topics/wornTopicCaptures.ts", line: 91, column: 33 }, kind: "elasticBand", ...HairTie.REFERENCE.elasticBand }, 1), state: { stretch: [HairTie.REFERENCE.elasticBand.stretch] } },
      scrunchieStretched: { declaration: HairTie.create({ location: { file: "src/executable/internal/topics/wornTopicCaptures.ts", line: 92, column: 42 }, kind: "scrunchie", ...HairTie.REFERENCE.scrunchie }, 1), state: { stretch: [HairTie.REFERENCE.scrunchie.stretch] } },
    }),
  hairClip: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      clawClip: HairClip.create({ location: { file: "src/executable/internal/topics/wornTopicCaptures.ts", line: 95, column: 17 }, kind: "clawClip", ...HairClip.REFERENCE.clawClip }, 1),
      clawClipOpen: { declaration: HairClip.create({ location: { file: "src/executable/internal/topics/wornTopicCaptures.ts", line: 96, column: 36 }, kind: "clawClip", ...HairClip.REFERENCE.clawClip }, 1), state: { jawAngle: [25] } },
      bobbyPin: HairClip.create({ location: { file: "src/executable/internal/topics/wornTopicCaptures.ts", line: 97, column: 17 }, kind: "bobbyPin", ...HairClip.REFERENCE.bobbyPin }, 1),
      headband: HairClip.create({ location: { file: "src/executable/internal/topics/wornTopicCaptures.ts", line: 98, column: 17 }, kind: "headband", ...HairClip.REFERENCE.headband }, 1),
    }),
  jewelrySmall: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      earring: Jewelry.create({ location: { file: "src/executable/internal/topics/wornTopicCaptures.ts", line: 102, column: 16 }, kind: "earring", side: "left", ...Jewelry.REFERENCE.earring }, 1),
      bracelet: Jewelry.create({ location: { file: "src/executable/internal/topics/wornTopicCaptures.ts", line: 103, column: 17 }, kind: "bracelet", ...Jewelry.REFERENCE.bracelet }, 1),
      decorativeHairpin: Jewelry.create({ location: { file: "src/executable/internal/topics/wornTopicCaptures.ts", line: 104, column: 26 }, kind: "decorativeHairpin", ...Jewelry.REFERENCE.decorativeHairpin }, 1),
    }),
  necktie: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      tied: Necktie.create({ location: { file: "src/executable/internal/topics/wornTopicCaptures.ts", line: 108, column: 13 }, kind: "necktie", ...Necktie.REFERENCE.necktie }, 1),
      loosened: { declaration: Necktie.create({ location: { file: "src/executable/internal/topics/wornTopicCaptures.ts", line: 109, column: 32 }, kind: "necktie", ...Necktie.REFERENCE.necktie }, 1), state: { knotDrop: [0.08] } },
      bowtie: Necktie.create({ location: { file: "src/executable/internal/topics/wornTopicCaptures.ts", line: 110, column: 15 }, kind: "bowtie", ...Necktie.REFERENCE.bowtie }, 1),
    }),
  dressGlove: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      leather: DressGlove.create({ location: { file: "src/executable/internal/topics/wornTopicCaptures.ts", line: 114, column: 16 }, kind: "leather", side: "left", ...DressGlove.REFERENCE.leather }, 1),
      knit: DressGlove.create({ location: { file: "src/executable/internal/topics/wornTopicCaptures.ts", line: 115, column: 13 }, kind: "knit", side: "right", ...DressGlove.REFERENCE.knit }, 1),
      medical: DressGlove.create({ location: { file: "src/executable/internal/topics/wornTopicCaptures.ts", line: 116, column: 16 }, kind: "medical", side: "left", ...DressGlove.REFERENCE.medical }, 1),
    }),
  accessoryWearable: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      belt: Accessory.create({ location: { file: "src/executable/internal/topics/wornTopicCaptures.ts", line: 120, column: 13 }, kind: "belt", ...Accessory.REFERENCE.belt }, 1),
      pinLifted: { declaration: Accessory.create({ location: { file: "src/executable/internal/topics/wornTopicCaptures.ts", line: 122, column: 33 }, kind: "belt", ...Accessory.REFERENCE.belt }, 1), state: { pinHinge: [Accessory.REFERENCE.belt.pinTravel] } },
      fastenedBelt: Accessory.create({ location: { file: "src/executable/internal/topics/wornTopicCaptures.ts", line: 121, column: 21 }, kind: "fastenedBelt", ...Accessory.REFERENCE.fastenedBelt }, 1),
    }),
  stageJacket: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      rest: Jacket.create({ ...JACKET_INPUTS, location: { file: "src/executable/internal/topics/wornTopicCaptures.ts", line: 125, column: 13 } }),
      zipped: { declaration: Jacket.create({ ...JACKET_INPUTS, location: { file: "src/executable/internal/topics/wornTopicCaptures.ts", line: 126, column: 32 } }), state: { zip: [0.15] } },
    }),
  scarf: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      flat: Scarf.create({ location: { file: "src/executable/internal/topics/wornTopicCaptures.ts", line: 130, column: 13 }, ...Scarf.REFERENCE.flat }, 1),
      drapedOpen: Scarf.create({ location: { file: "src/executable/internal/topics/wornTopicCaptures.ts", line: 130, column: 13 }, ...Scarf.REFERENCE.drapedOpen }, 1),
      singleLoop: Scarf.create({ location: { file: "src/executable/internal/topics/wornTopicCaptures.ts", line: 130, column: 13 }, ...Scarf.REFERENCE.singleLoop }, 1),
      parisKnot: Scarf.create({ location: { file: "src/executable/internal/topics/wornTopicCaptures.ts", line: 130, column: 13 }, ...Scarf.REFERENCE.parisKnot }, 1),
    }),
};
