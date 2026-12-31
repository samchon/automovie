import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelLine,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieArchetypeDog } from "../../internal/models/animals/domestic/AutoMovieArchetypeDog";
import { AutoMovieArchetypeHorse } from "../../internal/models/animals/equid/AutoMovieArchetypeHorse";
import { AutoMovieArchetypeInstrumentAccessory } from "../../internal/models/music/AutoMovieArchetypeInstrumentAccessory";
import { AutoMovieArchetypeMicrophone } from "../../internal/models/music/AutoMovieArchetypeMicrophone";
import { AutoMovieArchetypeBag } from "../../internal/models/props/container/AutoMovieArchetypeBag";
import { AutoMovieArchetypeDiveMask } from "../../internal/models/props/equipment/AutoMovieArchetypeDiveMask";
import { AutoMovieArchetypeFaceMask } from "../../internal/models/props/equipment/AutoMovieArchetypeFaceMask";
import { AutoMovieArchetypeNecktie } from "../../internal/models/props/equipment/AutoMovieArchetypeNecktie";
import { AutoMovieArchetypeNecklace } from "../../internal/models/props/equipment/AutoMovieArchetypeNecklace";
import { EQUID_INPUTS } from "./internal/EQUID_INPUTS";
import { archetypeFamilyCompiler } from "./internal/archetypeFamilyCompiler";

const MATTER: IAutoMovieModelLine.IMatter = {
  stretch: null,
  bend: 0.002,
  twist: 0.001,
  damping: 0.9,
  source: "authored for this test",
};

/** Things whose cord is limp only when it is measured, and where it is then held. */
const CORDS: Readonly<
  Record<
    string,
    {
      create: (matter?: IAutoMovieModelLine.IMatter) => IAutoMovieModelDeclaration;
      held: Readonly<Record<string, readonly string[]>>;
    }
  >
> = {
  "chain necklace": {
    create: (matter) => AutoMovieArchetypeNecklace.create({ kind: "chain", matter }, 1),
    held: { loop: ["wear"] },
  },
  "lapel microphone": {
    create: (cable) =>
      AutoMovieArchetypeMicrophone.create({
        ...AutoMovieArchetypeMicrophone.REFERENCE.lavalier,
        kind: "lavalier",
        cable,
      }),
    held: { cable: ["cableRoot"] },
  },
  "face mask": {
    create: (elastic) =>
      AutoMovieArchetypeFaceMask.create({
        kind: "respirator",
        ...AutoMovieArchetypeFaceMask.REFERENCE.respirator,
        elastic,
      }),
    held: {
      loopLeft: ["leftLoopUpper", "leftLoopLower"],
      loopRight: ["rightLoopUpper", "rightLoopLower"],
    },
  },
  "tote": {
    create: (matter) =>
      AutoMovieArchetypeBag.create({
        kind: "tote",
        width: 0.38,
        height: 0.4,
        depth: 0.12,
        handleDrop: 0.12,
        strapDrop: 0.3,
        handleDiameter: 0.02,
        mass: 0.4,
        matter,
      }),
    held: {
      handle: ["leftHandleFoot", "rightHandleFoot"],
      strap: ["leftStrapFoot", "rightStrapFoot"],
    },
  },
  "guitar strap": {
    create: (matter) =>
      AutoMovieArchetypeInstrumentAccessory.create({
        kind: "guitarStrap",
        ...AutoMovieArchetypeInstrumentAccessory.REFERENCE.guitarStrap,
        matter,
      }),
    held: { band: ["tailEnd", "heelEnd"] },
  },
  "necktie": {
    create: (collar) =>
      AutoMovieArchetypeNecktie.create({
        kind: "necktie",
        ...AutoMovieArchetypeNecktie.REFERENCE.necktie,
        collar,
      }),
    held: { loop: ["knot"] },
  },
  "bow tie": {
    create: (collar) =>
      AutoMovieArchetypeNecktie.create({
        kind: "bowtie",
        ...AutoMovieArchetypeNecktie.REFERENCE.bowtie,
        collar,
      }),
    held: { band: ["knot"] },
  },
  "saddled horse": {
    create: (matter) => {
      const cord = matter && { matter, linearMass: 0.12 };
      const tack = EQUID_INPUTS.equipment.saddle;
      return AutoMovieArchetypeHorse.create({
        ...EQUID_INPUTS.horse,
        tack: { ...tack, reins: { ...tack.reins, cord }, lead: { ...tack.lead, cord } },
      }, 91);
    },
    held: { "rein-left": ["leftBit"], "rein-right": ["rightBit"], lead: ["leadRing"] },
  },
  "dog on a lead": {
    create: (matter) =>
      AutoMovieArchetypeDog.create({
        ...AutoMovieArchetypeDog.REFERENCE,
        cohort: "pet",
        collar: {
          width: 0.03, thickness: 0.005, leadLength: 1.2, leadRadius: 0.005,
          leadCord: matter && { matter, linearMass: 0.06 },
        },
      }),
    held: { lead: ["leadRing"] },
  },
  "diving mask": {
    create: (matter) =>
      AutoMovieArchetypeDiveMask.create({ width: 0.16, height: 0.09, mass: 0.2, matter }),
    held: { strap: ["leftStrapMount", "rightStrapMount"] },
  },
};

describe("limp cords", () => {
  for (const [name, { create, held }] of Object.entries(CORDS))
    test(`a ${name} hangs from where it is fast only when its cord is measured`, () => {
      const cords = (made: IAutoMovieModelDeclaration) =>
        Object.fromEntries(
          made.parts.flatMap(({ id, yields }) =>
            yields?.type === "cord" ? [[id, yields.held]] : [],
          ),
        );
      assert.deepEqual(cords(create()), {});
      const limp = create(MATTER);
      assert.deepEqual(cords(limp), held);
      assert.ok(archetypeFamilyCompiler.model.compile(limp).success);
      // Every place that holds a cord is one of the model's own.
      const sites = new Set(limp.sites?.map(({ id }) => id));
      for (const id of Object.values(held).flat()) assert.ok(sites.has(id), id);
    });
});
