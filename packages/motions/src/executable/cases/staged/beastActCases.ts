import { AutoMovieMotionAnimal } from "../../../templates/locomotion/walking/AutoMovieMotionAnimal";
import { onPart } from "../../../internal/statement/onPart";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { animalActLasts } from "../../../internal/test/staging/animalActLasts";
import { AXES } from "./AXES";
import { GROUND_TOP } from "./GROUND_TOP";
import type { IStagedCase } from "./IStagedCase";
import { beastCase } from "./beastCase";
import { bodySeen as seen } from "./bodySeen";
import { levelOf } from "./levelOf";
import { placeBeast } from "./placeBeast";

/**
 * Animals on four legs go through every named act, each on the animals that do it: they rear, buck,
 * jump, bow, sit, lie, shake and paw.
 */
export function beastActCases(): readonly IStagedCase[] {
  return Object.entries(KINDS).flatMap(([name, kinds]) => kinds.map((kind) => acts(name as AutoMovieMotionAnimal.IActName, kind)));
}

function acts(what: AutoMovieMotionAnimal.IActName, kind: placeBeast.Kind): IStagedCase {
  return beastCase(`beast-${what}-${kind}`, {
    beasts: () => ({ actor: placeBeast(kind) }),
    does: ({ actor: { animal, size } }) => ({
      seconds: animalActLasts(what) + 0.4,
      statements: [
        AutoMovieMotionAnimal.does({ id: "acts", location: here(), from: STAGE_START, body: kind, trunk: levelOf(animal), ground: GROUND_TOP, size, feet: AutoMovieMotionAnimal.FEET, what }),
        ...(SEEN[what] ?? []).map(({ site, at: beat, least, most }) => seen.past(onPart(kind, site), GROUND_TOP, AXES.up, `acts/${beat}`, {
          ...(least === undefined ? {} : { least: least * size }), ...(most === undefined ? {} : { most: most * size }),
        })),
      ],
    }),
  });
}

const KINDS: Readonly<Record<AutoMovieMotionAnimal.IActName, readonly placeBeast.Kind[]>> = {
  rear: ["horse", "foal", "dog"],
  levade: ["horse"],
  pesade: ["horse"],
  buck: ["horse", "foal", "ox"],
  kick: ["horse"],
  leap: ["horse", "dog", "cat"],
  hop: ["foal"],
  courbette: ["horse"],
  capriole: ["horse"],
  startle: ["horse", "cat"],
  bow: ["horse", "dog"],
  sit: ["dog", "cat"],
  lie: ["dog", "ox", "horse"],
  fall: ["horse"],
  spin: ["horse"],
  baulk: ["horse", "ox"],
  "set-back": ["horse"],
  "camp-out": ["horse"],
  lean: ["horse"],
  "lift-fore": ["horse"],
  "lift-hind": ["horse"],
  "cow-kick": ["horse", "ox"],
  strike: ["horse", "cat"],
  stamp: ["horse"],
  paw: ["horse", "dog"],
  rest: ["horse"],
  graze: ["horse", "ox"],
  "look-up": ["horse", "dog", "cat"],
  "look-aside": ["horse", "dog", "cat"],
  "ears-back": ["horse"],
  "ears-ahead": ["horse", "dog"],
  flehmen: ["horse"],
  yawn: ["horse", "dog", "cat"],
  "tail-up": ["horse", "dog"],
  threaten: ["horse"],
  chew: ["horse", "ox", "camel"],
  shake: ["dog", "horse"],
  swish: ["horse", "ox"],
  wag: ["dog"],
};

/** Sites that are above or below the ground at a beat, in shares of the size. */
interface ISeen {
  readonly site: string;
  readonly at: string;
  readonly least?: number;
  readonly most?: number;
}

const RAISED: readonly ISeen[] = [{ site: "leftFore", at: "holds", least: 0.4 }];

/** Both ends of an animal that leaps so high. */
function flown(high: number): readonly ISeen[] {
  return ["leftHind", "leftFore"].map((site) => ({ site, at: "peaks", least: high * 0.8 }));
}

function lifted(site: string, least: number): readonly ISeen[] {
  return [{ site, at: "holds", least }];
}

const SEEN: Readonly<Partial<Record<AutoMovieMotionAnimal.IActName, readonly ISeen[]>>> = {
  rear: RAISED, levade: RAISED, pesade: RAISED,
  buck: [{ site: "leftHind", at: "strikes", least: 0.6 }], kick: [{ site: "leftHind", at: "strikes", least: 0.35 }],
  leap: flown(0.45), hop: flown(0.15), courbette: flown(0.2), capriole: flown(0.55), startle: flown(0.08),
  lie: [{ site: "haunches", at: "rests", most: 0.15 }], sit: [{ site: "haunches", at: "stays", most: 0.1 }],
  "lift-fore": lifted("leftFore", 0.3), "lift-hind": lifted("leftHind", 0.25), "cow-kick": lifted("leftHind", 0.25), strike: lifted("rightFore", 0.4),
  stamp: lifted("rightHind", 0.15), paw: lifted("leftFore", 0.07), rest: lifted("rightHind", -0.02),
};
