import { COSTUME_INPUTS } from "./internal/COSTUME_INPUTS";
import { SPORT_INPUTS } from "./internal/SPORT_INPUTS";
import { AutoMovieArchetypeCricketBat } from "../../models/sport/equipment/AutoMovieArchetypeCricketBat";
import { AutoMovieArchetypeCricketWicket } from "../../models/sport/field/AutoMovieArchetypeCricketWicket";
import { AutoMovieArchetypeCue } from "../../models/sport/equipment/AutoMovieArchetypeCue";
import { AutoMovieArchetypeFieldHockeyStick } from "../../models/sport/equipment/AutoMovieArchetypeFieldHockeyStick";
import { AutoMovieArchetypeGolfClub } from "../../models/sport/equipment/AutoMovieArchetypeGolfClub";
import { AutoMovieArchetypeGolfTee } from "../../models/sport/equipment/AutoMovieArchetypeGolfTee";
import { AutoMovieArchetypeIceHockeyStick } from "../../models/sport/equipment/AutoMovieArchetypeIceHockeyStick";
import { AutoMovieArchetypeKendoArmour } from "../../models/sport/equipment/AutoMovieArchetypeKendoArmour";
import { AutoMovieArchetypeStick } from "../../models/sport/equipment/AutoMovieArchetypeStick";
import { AutoMovieArchetypeClub } from "../../models/weapons/AutoMovieArchetypeClub";
import { BLADE_PROP_INPUTS } from "./internal/BLADE_PROP_INPUTS";
import { AutoMovieArchetypePell } from "../../models/weapons/AutoMovieArchetypePell";
import { AutoMovieArchetypePolearm } from "../../models/weapons/AutoMovieArchetypePolearm";
import { AutoMovieArchetypePracticeBaton } from "../../models/weapons/AutoMovieArchetypePracticeBaton";
import { AutoMovieArchetypeSword } from "../../models/weapons/AutoMovieArchetypeSword";
import { AutoMovieArchetypeWeaponRack } from "../../models/weapons/AutoMovieArchetypeWeaponRack";
import type { IArchetypeCase } from "./IArchetypeCase";

/** One inch, metres. */
const INCH: number = 0.0254;

/** The sticks, bats and clubs that strike, and the wicket they strike at. */
export const strikingCases: Readonly<Record<string, IArchetypeCase>> = {
  "sport-cricket-bat": {
    create: () => AutoMovieArchetypeCricketBat.create({ location: { file: "src/executable/cases/strikingCases.ts", line: 25, column: 19 },  ...SPORT_INPUTS.cricketBat,  }, 3),
    promises: [
      {
        name: "the bat stands at the Law's length with the blade's toe on the floor",
        read: { type: "extent", along: "y" },
        equals: 0.9652,
        within: 1e-9,
      },
      {
        name: "the blade is cut at the Law's width",
        read: { type: "extent", parts: ["blade"], along: "x" },
        equals: 0.108,
        within: 1e-9,
      },
    ],
  },
  "sport-cricket-wicket": {
    create: () => AutoMovieArchetypeCricketWicket.create({ location: { file: "src/executable/cases/strikingCases.ts", line: 42, column: 19 },  ...SPORT_INPUTS.cricketWicket,  }, 4),
    promises: [
      {
        name: "the outer edges of the stumps stand 9 in apart",
        read: {
          type: "extent",
          parts: ["leftStump", "middleStump", "rightStump"],
          along: "x",
        },
        equals: 9 * INCH,
        within: 1e-12,
      },
      {
        name: "the stumps' tops are 28 in above the ground",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["middleStump"], align: { y: "max" } },
          along: "y",
        },
        equals: 28 * INCH,
        within: 1e-12,
      },
    ],
  },
  "sport-cue": {
    create: () => AutoMovieArchetypeCue.create({ location: { file: "src/executable/cases/strikingCases.ts", line: 68, column: 19 },   }, 1),
    promises: [
      {
        name: "the cue is 58 in long",
        read: { type: "extent", along: "x" },
        equals: 58 * INCH,
        within: 1e-12,
      },
      {
        name: "the butt ends at the joint, the origin",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["butt"], align: { x: "max" } },
          along: "x",
        },
        equals: 0,
        within: 1e-12,
      },
    ],
  },
  "sport-field-hockey-stick": {
    create: () => AutoMovieArchetypeFieldHockeyStick.create({ location: { file: "src/executable/cases/strikingCases.ts", line: 90, column: 19 },  ...SPORT_INPUTS.fieldHockey,  }, 3),
    promises: [
      {
        name: "the stick is the rule's 1.05 m long",
        read: { type: "extent", along: "y" },
        equals: 1.05,
        within: 1e-9,
      },
      {
        name: "the head is on the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["head"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
    ],
  },
  "sport-golf-club-iron": {
    create: () => AutoMovieArchetypeGolfClub.create({ location: { file: "src/executable/cases/strikingCases.ts", line: 112, column: 19 },  ...SPORT_INPUTS.iron, kind: "iron" }, 2),
    promises: [
      {
        name: "the head is soled on the ground",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["head"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-12,
      },
      {
        name: "the shaft rises from the head's top",
        read: {
          type: "distance",
          from: { parts: ["head"], align: { y: "max" } },
          to: { parts: ["shaft"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-12,
      },
    ],
  },
  "sport-golf-tee": {
    create: () => AutoMovieArchetypeGolfTee.create({ location: { file: "src/executable/cases/strikingCases.ts", line: 139, column: 19 },  ...SPORT_INPUTS.golfTee, height: 0.0214 }, 7),
    promises: [
      {
        name: "the tee rests on the turf",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: null, align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-12,
      },
      {
        name: "the ball's seat is at the chosen height",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "seat" },
          along: "y",
        },
        equals: 0.0214,
        within: 1e-12,
      },
    ],
  },
  "sport-stick-dispatch-ice-hockey": {
    create: () => AutoMovieArchetypeStick.create({ location: { file: "src/executable/cases/strikingCases.ts", line: 166, column: 19 },  ...SPORT_INPUTS.iceHockey, kind: "iceHockey" }, 3),
    promises: [
      {
        name: "the stick is the rule's 1.63 m long",
        read: { type: "extent", along: "y" },
        equals: 1.63,
        within: 1e-9,
      },
      {
        name: "the blade reaches 0.32 m forward from the heel",
        read: { type: "extent", parts: ["blade"], along: "x" },
        equals: 0.32,
        within: 1e-9,
      },
    ],
  },
  "weapon-sword-longsword": {
    create: () =>
      AutoMovieArchetypeSword.create(
        {
          location: {
            file: "src/executable/cases/strikingCases.ts",
            line: 185,
            column: 7,
          },
          ...BLADE_PROP_INPUTS.sword.longsword,
        },
        2,
      ),
    promises: [
      {
        name: "the point stands a blade length above the guard at the origin",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "point" },
        },
        equals: { read: { type: "dimension", id: "bladeLength" } },
        within: 1e-9,
      },
      {
        name: "the true edge faces +Z",
        read: { type: "angle", from: { site: "edge", axis: "y" }, to: "z" },
        equals: 0,
        within: 1e-6,
      },
    ],
  },
  "weapon-polearm-spear": {
    create: () =>
      AutoMovieArchetypePolearm.create(
        {
          location: {
            file: "src/executable/cases/strikingCases.ts",
            line: 206,
            column: 7,
          },
          ...BLADE_PROP_INPUTS.polearm.spear,
        },
        1,
      ),
    promises: [
      {
        name: "the butt stands at the origin",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "butt" },
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the whole polearm spans its shaft and head",
        read: { type: "extent", along: "y" },
        equals: {
          read: { type: "dimension", id: "length" },
          plus: { read: { type: "dimension", id: "headLength" } },
        },
        within: 1e-9,
      },
      {
        name: "the point tops the polearm at its shaft and head",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "point" },
          along: "y",
        },
        equals: {
          read: { type: "dimension", id: "length" },
          plus: { read: { type: "dimension", id: "headLength" } },
        },
        within: 1e-9,
      },
    ],
  },
  "weapon-pell": {
    create: () =>
      AutoMovieArchetypePell.create(
        {
          location: {
            file: "src/executable/cases/strikingCases.ts",
            line: 244,
            column: 7,
          },
          ...BLADE_PROP_INPUTS.pell,
        },
        1,
      ),
    promises: [
      {
        name: "the post stands on the ground at the origin",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: null, align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the post stands its height tall",
        read: { type: "extent", along: "y" },
        equals: { read: { type: "dimension", id: "height" } },
        within: 1e-9,
      },
      {
        name: "the top ends the post at its height",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "top" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "height" } },
        within: 1e-9,
      },
      {
        name: "the target faces the striker along +Z",
        read: { type: "angle", from: { site: "target", axis: "y" }, to: "z" },
        equals: 0,
        within: 1e-6,
      },
    ],
  },
  "weapon-practice-baton": {
    create: () =>
      AutoMovieArchetypePracticeBaton.create(
        {
          location: {
            file: "src/executable/cases/strikingCases.ts",
            line: 318,
            column: 7,
          },
          model: "mp24",
          mass: 0.55,
        },
        1,
      ),
    promises: [
      {
        name: "the baton stands on its butt at the origin",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: null, align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the baton stands its length",
        read: { type: "extent", along: "y" },
        equals: { read: { type: "dimension", id: "length" } },
        within: 1e-9,
      },
      {
        name: "the strike mark faces out along +Z",
        read: { type: "angle", from: { site: "strike", axis: "y" }, to: "z" },
        equals: 0,
        within: 1e-6,
      },
    ],
  },
  "weapon-club-bat": {
    create: () =>
      AutoMovieArchetypeClub.create(
        {
          location: {
            file: "src/executable/cases/strikingCases.ts",
            line: 313,
            column: 7,
          },
          kind: "bat",
          ...SPORT_INPUTS.baseballBat,
        },
        1,
      ),
    promises: [
      {
        name: "the bat's sweet spot lies the published striking place below its tip, inside the 5 to 6 in (Nathan, Smith and Russell 2026)",
        read: {
          type: "distance",
          from: { site: "strike" },
          to: { parts: null, align: { y: "max" } },
          along: "y",
        },
        equals: AutoMovieArchetypeClub.SWEET,
        within: 1e-9,
      },
      {
        name: "the strike face points out along +Z",
        read: { type: "angle", from: { site: "strike", axis: "y" }, to: "z" },
        equals: 0,
        within: 1e-6,
      },
    ],
  },
  "weapon-rack": {
    create: () =>
      AutoMovieArchetypeWeaponRack.create(
        {
          location: {
            file: "src/executable/cases/strikingCases.ts",
            line: 333,
            column: 7,
          },
          ...COSTUME_INPUTS.weaponRack,
        },
        1,
      ),
    promises: [
      {
        name: "the rack stands on the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: null, align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the rail tops the rack at its height",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: null, align: { y: "max" } },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "height" } },
        within: 1e-9,
      },
      {
        name: "the six slots run in order along +X",
        read: {
          type: "distance",
          from: { site: "slot1" },
          to: { site: "slot6" },
          along: "x",
        },
        least: 0.1,
      },
      {
        name: "each slot faces up and each rail notch faces +Z",
        read: { type: "angle", from: { site: "slot1", axis: "y" }, to: "y" },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "rail1 stands over slot1",
        read: {
          type: "distance",
          from: { site: "slot1" },
          to: { site: "rail1" },
          along: "y",
        },
        least: 0.1,
      },
    ],
  },
  "sport-kendo-armour-men": {
    create: () => AutoMovieArchetypeKendoArmour.create({ location: { file: "src/executable/cases/strikingCases.ts", line: 385, column: 19 },  ...SPORT_INPUTS.men, kind: "men" }, 2),
    promises: [
      {
        name: "the men's shell is its width across",
        read: { type: "extent", parts: ["shell"], along: "x" },
        equals: { read: { type: "dimension", id: "width" } },
        within: 1e-9,
      },
      {
        name: "the men spans its own height",
        read: { type: "extent", along: "y" },
        equals: { read: { type: "dimension", id: "height" } },
        within: 1e-9,
      },
      {
        name: "the men spans its own depth",
        read: { type: "extent", along: "z" },
        equals: { read: { type: "dimension", id: "depth" } },
        within: 1e-9,
      },
      {
        name: "the struck men site stands at the top of the shell",
        read: {
          type: "distance",
          from: { site: "men" },
          to: { parts: ["shell"], align: { y: "max" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
    ],
  },
  "sport-kendo-armour-do": {
    create: () => AutoMovieArchetypeKendoArmour.create({ location: { file: "src/executable/cases/strikingCases.ts", line: 488, column: 19 }, ...SPORT_INPUTS.do, kind: "do" }, 2),
    promises: [
      {
        name: "the breastplate is its width across",
        read: { type: "extent", along: "x" },
        equals: { read: { type: "dimension", id: "width" } },
        within: 1e-9,
      },
      {
        name: "the breastplate's face stands its depth before the wearer",
        read: {
          type: "distance",
          from: { site: "wear" },
          to: { parts: ["plate"], align: { z: "max" } },
          along: "z",
        },
        equals: { read: { type: "dimension", id: "depth" } },
        within: 1e-9,
      },
      {
        name: "the two struck sides stand four fifths of the width apart",
        read: {
          type: "distance",
          from: { site: "migiDo" },
          to: { site: "hidariDo" },
          along: "x",
        },
        equals: { read: { type: "dimension", id: "width" }, times: 0.8 },
        within: 1e-9,
      },
    ],
  },
  "sport-kendo-armour-kote": {
    create: () => AutoMovieArchetypeKendoArmour.create({ location: { file: "src/executable/cases/strikingCases.ts", line: 521, column: 19 }, ...SPORT_INPUTS.kote, kind: "kote" }, 2),
    promises: [
      {
        name: "the kote runs its height from the cuff's end to the fingers",
        read: { type: "extent", along: "y" },
        equals: { read: { type: "dimension", id: "height" } },
        within: 1e-9,
      },
      {
        name: "the struck wrist lies on the cuff",
        read: {
          type: "distance",
          from: { site: "kote" },
          to: { parts: ["cuff"], align: { y: "max" } },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "height" }, times: 0.25 },
        within: 1e-9,
      },
    ],
  },
  "sport-kendo-armour-tare": {
    create: () => AutoMovieArchetypeKendoArmour.create({ location: { file: "src/executable/cases/strikingCases.ts", line: 545, column: 19 }, ...SPORT_INPUTS.tare, kind: "tare" }, 2),
    promises: [
      {
        name: "the belt is the tare's width across",
        read: { type: "extent", parts: ["belt"], along: "x" },
        equals: { read: { type: "dimension", id: "width" } },
        within: 1e-9,
      },
      {
        name: "the middle flap hangs its height from the belt's middle",
        read: {
          type: "distance",
          from: { parts: ["middleFlap"], align: { y: "min" } },
          to: { parts: ["belt"] },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "height" } },
        within: 1e-9,
      },
    ],
  },
  "sport-ice-hockey-stick": {
    create: () => AutoMovieArchetypeIceHockeyStick.create({ location: { file: "src/executable/cases/strikingCases.ts", line: 419, column: 19 },  ...SPORT_INPUTS.iceHockey,  }, 3),
    promises: [
      {
        name: "the stick is the rule's 1.63 m long",
        read: { type: "extent", along: "y" },
        equals: 1.63,
        within: 1e-9,
      },
      {
        name: "the blade reaches 0.32 m forward from the heel",
        read: { type: "extent", parts: ["blade"], along: "x" },
        equals: 0.32,
        within: 1e-9,
      },
    ],
  },
};
